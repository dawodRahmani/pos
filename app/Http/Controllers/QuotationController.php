<?php

namespace App\Http\Controllers;

use App\Mail\QuotationMail;
use App\Models\BusinessSetting;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\Quotation;
use App\Services\MailConfigurator;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class QuotationController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $today = Carbon::today()->toDateString();

        $quotations = Quotation::query()
            ->with('client')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('quotation_number', 'like', "%{$search}%")
                        ->orWhere('client_name', 'like', "%{$search}%")
                        ->orWhereHas('client', fn ($c) => $c->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($status === 'accepted', fn ($q) => $q->where('status', 'accepted'))
            ->when($status === 'rejected', fn ($q) => $q->where('status', 'rejected'))
            ->when($status === 'draft', fn ($q) => $q->where('status', 'draft'))
            ->when($status === 'sent', fn ($q) => $q->where('status', 'sent'))
            ->when($status === 'expired', fn ($q) => $q->whereNotIn('status', ['accepted', 'rejected'])
                ->whereNotNull('valid_until')->whereDate('valid_until', '<', $today))
            ->latest()
            ->get()
            ->map(fn (Quotation $quotation) => $this->summarize($quotation));

        return Inertia::render('quotations/index', [
            'quotations' => $quotations,
            'filters' => [
                'search' => $search,
                'status' => $status ?: 'all',
            ],
        ]);
    }

    public function create(): Response
    {
        $settings = BusinessSetting::current();

        return Inertia::render('quotations/create', [
            'clients' => $this->clientOptions(),
            'businessName' => $settings->business_name,
            'defaults' => [
                'quotation_number' => $this->nextQuotationNumber(),
                'quotation_date' => Carbon::today()->toDateString(),
                'valid_until' => Carbon::today()->addDays(14)->toDateString(),
                'tax_rate' => (float) $settings->default_tax_rate,
                'notes' => (string) ($settings->default_invoice_notes ?? ''),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateQuotation($request);
        $totals = $this->computeTotals($data['items'], (float) $data['tax_rate']);

        $quotation = Quotation::create([
            'quotation_number' => $data['quotation_number'],
            'client_id' => $data['client_id'] ?? null,
            'client_name' => $data['client_name'] ?? null,
            'quotation_date' => $data['quotation_date'],
            'valid_until' => $data['valid_until'] ?? null,
            'model_name' => $data['model_name'] ?? null,
            'vin' => $data['vin'] ?? null,
            'plate' => $data['plate'] ?? null,
            'stock_number' => $data['stock_number'] ?? null,
            'subtotal' => $totals['subtotal'],
            'tax_rate' => $data['tax_rate'],
            'tax_amount' => $totals['tax_amount'],
            'total' => $totals['total'],
            'notes' => $data['notes'] ?? null,
            'status' => $data['status'],
        ]);

        $this->syncItems($quotation, $data['items']);

        return redirect()->route('quotations.index')->with('success', 'Quotation created.');
    }

    public function show(Quotation $quotation): Response
    {
        $quotation->load('items', 'client');

        return Inertia::render('quotations/show', [
            'quotation' => $this->fullQuotation($quotation),
            'business' => $this->businessInfo(),
        ]);
    }

    public function edit(Quotation $quotation): Response
    {
        $quotation->load('items', 'client');

        return Inertia::render('quotations/edit', [
            'quotation' => $this->fullQuotation($quotation),
            'clients' => $this->clientOptions(),
            'businessName' => BusinessSetting::current()->business_name,
        ]);
    }

    public function update(Request $request, Quotation $quotation): RedirectResponse
    {
        $data = $this->validateQuotation($request, $quotation);
        $totals = $this->computeTotals($data['items'], (float) $data['tax_rate']);

        $quotation->update([
            'quotation_number' => $data['quotation_number'],
            'client_id' => $data['client_id'] ?? null,
            'client_name' => $data['client_name'] ?? null,
            'quotation_date' => $data['quotation_date'],
            'valid_until' => $data['valid_until'] ?? null,
            'model_name' => $data['model_name'] ?? null,
            'vin' => $data['vin'] ?? null,
            'plate' => $data['plate'] ?? null,
            'stock_number' => $data['stock_number'] ?? null,
            'subtotal' => $totals['subtotal'],
            'tax_rate' => $data['tax_rate'],
            'tax_amount' => $totals['tax_amount'],
            'total' => $totals['total'],
            'notes' => $data['notes'] ?? null,
            'status' => $data['status'],
        ]);

        $quotation->items()->delete();
        $this->syncItems($quotation, $data['items']);

        return redirect()->route('quotations.index')->with('success', 'Quotation updated.');
    }

    public function destroy(Quotation $quotation): RedirectResponse
    {
        $quotation->delete();

        return redirect()->route('quotations.index')->with('success', 'Quotation deleted.');
    }

    public function updateStatus(Request $request, Quotation $quotation): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,sent,accepted,rejected,expired'],
        ]);

        $quotation->update(['status' => $data['status']]);

        return back()->with('success', 'Status updated.');
    }

    public function pdf(Request $request, Quotation $quotation)
    {
        $quotation->load('items', 'client');

        $pdf = Pdf::loadView('quotations.pdf', [
            'quotation' => $quotation,
            'business' => BusinessSetting::current(),
        ]);

        // Inline stream (for in-browser print), otherwise force download.
        if ($request->boolean('inline')) {
            return $pdf->stream("{$quotation->quotation_number}.pdf");
        }

        return $pdf->download("{$quotation->quotation_number}.pdf");
    }

    public function email(Request $request, Quotation $quotation): RedirectResponse
    {
        if (! MailConfigurator::apply()) {
            return back()->withErrors(['email' => 'Configure SMTP in Settings first.']);
        }

        $quotation->load('items', 'client');
        $recipient = $quotation->client?->email ?: $request->input('email');

        if (blank($recipient)) {
            return back()->withErrors(['email' => 'No client email on file for this quotation.']);
        }

        $pdf = Pdf::loadView('quotations.pdf', [
            'quotation' => $quotation,
            'business' => BusinessSetting::current(),
        ])->output();

        Mail::to($recipient)->send(new QuotationMail($quotation, $pdf));

        return back()->with('success', "Quotation emailed to {$recipient}.");
    }

    /**
     * Copy an accepted (or any) quotation into a brand-new invoice.
     */
    public function convert(Quotation $quotation): RedirectResponse
    {
        $quotation->load('items');

        $invoice = Invoice::create([
            'invoice_number' => $this->nextInvoiceNumber(),
            'client_id' => $quotation->client_id,
            'client_name' => $quotation->client_name,
            'invoice_date' => Carbon::today()->toDateString(),
            'due_date' => null,
            'model_name' => $quotation->model_name,
            'vin' => $quotation->vin,
            'plate' => $quotation->plate,
            'stock_number' => $quotation->stock_number,
            'subtotal' => $quotation->subtotal,
            'tax_rate' => $quotation->tax_rate,
            'tax_amount' => $quotation->tax_amount,
            'total' => $quotation->total,
            'notes' => $quotation->notes,
            'status' => 'pending',
        ]);

        foreach ($quotation->items as $item) {
            $invoice->items()->create([
                'description' => $item->description,
                'qty' => (float) $item->qty,
                'rate' => (float) $item->rate,
                'amount' => (float) $item->amount,
            ]);
        }

        if ($quotation->status !== 'accepted') {
            $quotation->update(['status' => 'accepted']);
        }

        return redirect()->route('invoices.edit', $invoice)
            ->with('success', "Invoice {$invoice->invoice_number} created from {$quotation->quotation_number}.");
    }

    // ────────────────────────── helpers ──────────────────────────

    /**
     * @return array<string, mixed>
     */
    private function summarize(Quotation $quotation): array
    {
        return [
            'id' => $quotation->id,
            'quotation_number' => $quotation->quotation_number,
            'client_name' => $quotation->client?->name ?: $quotation->client_name,
            'quotation_date' => optional($quotation->quotation_date)->toDateString(),
            'valid_until' => optional($quotation->valid_until)->toDateString(),
            'total' => (float) $quotation->total,
            'status' => $quotation->status,
            'effective_status' => $this->effectiveStatus($quotation),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function fullQuotation(Quotation $quotation): array
    {
        return [
            'id' => $quotation->id,
            'quotation_number' => $quotation->quotation_number,
            'client_id' => $quotation->client_id,
            'client_name' => $quotation->client?->name ?: $quotation->client_name,
            'client_email' => $quotation->client?->email,
            'quotation_date' => optional($quotation->quotation_date)->toDateString(),
            'valid_until' => optional($quotation->valid_until)->toDateString(),
            'model_name' => $quotation->model_name,
            'vin' => $quotation->vin,
            'plate' => $quotation->plate,
            'stock_number' => $quotation->stock_number,
            'subtotal' => (float) $quotation->subtotal,
            'tax_rate' => (float) $quotation->tax_rate,
            'tax_amount' => (float) $quotation->tax_amount,
            'total' => (float) $quotation->total,
            'notes' => $quotation->notes,
            'status' => $quotation->status,
            'effective_status' => $this->effectiveStatus($quotation),
            'items' => $quotation->items->map(fn ($item) => [
                'id' => $item->id,
                'description' => $item->description,
                'qty' => (float) $item->qty,
                'rate' => (float) $item->rate,
                'amount' => (float) $item->amount,
            ])->values(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function businessInfo(): array
    {
        $settings = BusinessSetting::current();

        return [
            'business_name' => $settings->business_name,
            'contact_number' => $settings->contact_number,
            'address' => $settings->address,
        ];
    }

    private function effectiveStatus(Quotation $quotation): string
    {
        if (in_array($quotation->status, ['accepted', 'rejected'], true)) {
            return $quotation->status;
        }

        if ($quotation->valid_until && $quotation->valid_until->isBefore(Carbon::today())) {
            return 'expired';
        }

        return $quotation->status;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function clientOptions(): array
    {
        return Client::query()
            ->orderBy('name')
            ->get(['id', 'name', 'email'])
            ->map(fn (Client $client) => [
                'id' => $client->id,
                'name' => $client->name,
                'email' => $client->email,
            ])->all();
    }

    private function nextQuotationNumber(): string
    {
        $prefix = 'QUO-';

        $max = Quotation::query()
            ->where('quotation_number', 'like', $prefix.'%')
            ->pluck('quotation_number')
            ->map(fn ($number) => (int) preg_replace('/\D/', '', substr($number, strlen($prefix))))
            ->max();

        $next = ($max && $max >= 1000) ? $max + 1 : 1001;

        return $prefix.$next;
    }

    private function nextInvoiceNumber(): string
    {
        $prefix = BusinessSetting::current()->invoice_prefix ?: 'INV-';

        $max = Invoice::query()
            ->where('invoice_number', 'like', $prefix.'%')
            ->pluck('invoice_number')
            ->map(fn ($number) => (int) preg_replace('/\D/', '', substr($number, strlen($prefix))))
            ->max();

        $next = ($max && $max >= 1000) ? $max + 1 : 1001;

        return $prefix.$next;
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     * @return array{subtotal: float, tax_amount: float, total: float}
     */
    private function computeTotals(array $items, float $taxRate): array
    {
        $subtotal = 0.0;
        foreach ($items as $item) {
            $subtotal += round((float) $item['qty'] * (float) $item['rate'], 2);
        }
        $taxAmount = round($subtotal * ($taxRate / 100), 2);

        return [
            'subtotal' => round($subtotal, 2),
            'tax_amount' => $taxAmount,
            'total' => round($subtotal + $taxAmount, 2),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     */
    private function syncItems(Quotation $quotation, array $items): void
    {
        foreach ($items as $item) {
            $quotation->items()->create([
                'description' => $item['description'],
                'qty' => (float) $item['qty'],
                'rate' => (float) $item['rate'],
                'amount' => round((float) $item['qty'] * (float) $item['rate'], 2),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function validateQuotation(Request $request, ?Quotation $quotation = null): array
    {
        return $request->validate([
            'quotation_number' => [
                'required', 'string', 'max:255',
                'unique:quotations,quotation_number'.($quotation ? ','.$quotation->id : ''),
            ],
            'client_id' => ['nullable', 'exists:clients,id'],
            'client_name' => ['nullable', 'string', 'max:255'],
            'quotation_date' => ['required', 'date'],
            'valid_until' => ['nullable', 'date'],
            'model_name' => ['nullable', 'string', 'max:255'],
            'vin' => ['nullable', 'string', 'max:255'],
            'plate' => ['nullable', 'string', 'max:255'],
            'stock_number' => ['nullable', 'string', 'max:255'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string'],
            'status' => ['required', 'in:draft,sent,accepted,rejected,expired'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.description' => ['required', 'string', 'max:255'],
            'items.*.qty' => ['required', 'numeric', 'min:0'],
            'items.*.rate' => ['required', 'numeric', 'min:0'],
        ]);
    }
}
