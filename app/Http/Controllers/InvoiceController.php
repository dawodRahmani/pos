<?php

namespace App\Http\Controllers;

use App\Mail\InvoiceMail;
use App\Models\BusinessSetting;
use App\Models\Client;
use App\Models\Invoice;
use App\Services\MailConfigurator;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class InvoiceController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        $today = Carbon::today()->toDateString();

        $invoices = Invoice::query()
            ->with('client')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('invoice_number', 'like', "%{$search}%")
                        ->orWhere('client_name', 'like', "%{$search}%")
                        ->orWhereHas('client', fn ($c) => $c->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($status === 'paid', fn ($q) => $q->where('status', 'paid'))
            ->when($status === 'overdue', fn ($q) => $q->where('status', '!=', 'paid')
                ->whereNotNull('due_date')->whereDate('due_date', '<', $today))
            ->when($status === 'pending', fn ($q) => $q->where('status', '!=', 'paid')
                ->where(fn ($w) => $w->whereNull('due_date')->orWhereDate('due_date', '>=', $today)))
            ->latest()
            ->get()
            ->map(fn (Invoice $invoice) => $this->summarize($invoice));

        return Inertia::render('invoices/index', [
            'invoices' => $invoices,
            'filters' => [
                'search' => $search,
                'status' => $status ?: 'all',
            ],
        ]);
    }

    public function create(): Response
    {
        $settings = BusinessSetting::current();

        return Inertia::render('invoices/create', [
            'clients' => $this->clientOptions(),
            'businessName' => $settings->business_name,
            'defaults' => [
                'invoice_number' => $this->nextInvoiceNumber($settings),
                'invoice_date' => Carbon::today()->toDateString(),
                'due_date' => null,
                'tax_rate' => (float) $settings->default_tax_rate,
                'notes' => (string) ($settings->default_invoice_notes ?? ''),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateInvoice($request);
        $totals = $this->computeTotals($data['items'], (float) $data['tax_rate']);

        $invoice = Invoice::create([
            'invoice_number' => $data['invoice_number'],
            'client_id' => $data['client_id'] ?? null,
            'client_name' => $data['client_name'] ?? null,
            'invoice_date' => $data['invoice_date'],
            'due_date' => $data['due_date'] ?? null,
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

        $this->syncItems($invoice, $data['items']);

        return redirect()->route('invoices.index')->with('success', 'Invoice created.');
    }

    public function show(Invoice $invoice): Response
    {
        $invoice->load('items', 'payments', 'client');

        return Inertia::render('invoices/show', [
            'invoice' => $this->fullInvoice($invoice),
            'business' => $this->businessInfo(),
        ]);
    }

    public function edit(Invoice $invoice): Response
    {
        $invoice->load('items', 'payments', 'client');

        return Inertia::render('invoices/edit', [
            'invoice' => $this->fullInvoice($invoice),
            'clients' => $this->clientOptions(),
            'businessName' => BusinessSetting::current()->business_name,
        ]);
    }

    public function update(Request $request, Invoice $invoice): RedirectResponse
    {
        $data = $this->validateInvoice($request, $invoice);
        $totals = $this->computeTotals($data['items'], (float) $data['tax_rate']);

        $invoice->update([
            'invoice_number' => $data['invoice_number'],
            'client_id' => $data['client_id'] ?? null,
            'client_name' => $data['client_name'] ?? null,
            'invoice_date' => $data['invoice_date'],
            'due_date' => $data['due_date'] ?? null,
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

        $invoice->items()->delete();
        $this->syncItems($invoice, $data['items']);

        return redirect()->route('invoices.index')->with('success', 'Invoice updated.');
    }

    public function destroy(Invoice $invoice): RedirectResponse
    {
        $invoice->delete();

        return redirect()->route('invoices.index')->with('success', 'Invoice deleted.');
    }

    public function updateStatus(Request $request, Invoice $invoice): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:paid,pending,overdue'],
        ]);

        $invoice->update(['status' => $data['status']]);

        return back()->with('success', 'Status updated.');
    }

    public function storePayment(Request $request, Invoice $invoice): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'paid_at' => ['required', 'date'],
            'method' => ['nullable', 'string', 'max:50'],
        ]);

        $invoice->payments()->create([
            'amount' => $data['amount'],
            'paid_at' => $data['paid_at'],
            'method' => $data['method'] ?? null,
        ]);

        // Auto-mark paid once the balance is cleared.
        if ((float) $invoice->payments()->sum('amount') >= (float) $invoice->total && $invoice->status !== 'paid') {
            $invoice->update(['status' => 'paid']);
        }

        return back()->with('success', 'Payment recorded.');
    }

    public function pdf(Request $request, Invoice $invoice)
    {
        $invoice->load('items', 'payments', 'client');

        $pdf = Pdf::loadView('invoices.pdf', [
            'invoice' => $invoice,
            'business' => BusinessSetting::current(),
            'paid' => (float) $invoice->payments->sum('amount'),
        ]);

        // Inline stream (for in-browser print), otherwise force download.
        if ($request->boolean('inline')) {
            return $pdf->stream("{$invoice->invoice_number}.pdf");
        }

        return $pdf->download("{$invoice->invoice_number}.pdf");
    }

    public function email(Request $request, Invoice $invoice): RedirectResponse
    {
        if (! MailConfigurator::apply()) {
            return back()->withErrors(['email' => 'Configure SMTP in Settings first.']);
        }

        $invoice->load('items', 'payments', 'client');
        $recipient = $invoice->client?->email ?: $request->input('email');

        if (blank($recipient)) {
            return back()->withErrors(['email' => 'No client email on file for this invoice.']);
        }

        $pdf = Pdf::loadView('invoices.pdf', [
            'invoice' => $invoice,
            'business' => BusinessSetting::current(),
            'paid' => (float) $invoice->payments->sum('amount'),
        ])->output();

        Mail::to($recipient)->send(new InvoiceMail($invoice, $pdf));

        return back()->with('success', "Invoice emailed to {$recipient}.");
    }

    // ────────────────────────── helpers ──────────────────────────

    /**
     * @return array<string, mixed>
     */
    private function summarize(Invoice $invoice): array
    {
        return [
            'id' => $invoice->id,
            'invoice_number' => $invoice->invoice_number,
            'client_name' => $invoice->client?->name ?: $invoice->client_name,
            'invoice_date' => optional($invoice->invoice_date)->toDateString(),
            'due_date' => optional($invoice->due_date)->toDateString(),
            'total' => (float) $invoice->total,
            'status' => $invoice->status,
            'effective_status' => $this->effectiveStatus($invoice),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function fullInvoice(Invoice $invoice): array
    {
        $paid = (float) $invoice->payments->sum('amount');

        return [
            'id' => $invoice->id,
            'invoice_number' => $invoice->invoice_number,
            'client_id' => $invoice->client_id,
            'client_name' => $invoice->client?->name ?: $invoice->client_name,
            'client_email' => $invoice->client?->email,
            'invoice_date' => optional($invoice->invoice_date)->toDateString(),
            'due_date' => optional($invoice->due_date)->toDateString(),
            'model_name' => $invoice->model_name,
            'vin' => $invoice->vin,
            'plate' => $invoice->plate,
            'stock_number' => $invoice->stock_number,
            'subtotal' => (float) $invoice->subtotal,
            'tax_rate' => (float) $invoice->tax_rate,
            'tax_amount' => (float) $invoice->tax_amount,
            'total' => (float) $invoice->total,
            'notes' => $invoice->notes,
            'status' => $invoice->status,
            'effective_status' => $this->effectiveStatus($invoice),
            'amount_paid' => $paid,
            'balance' => round((float) $invoice->total - $paid, 2),
            'items' => $invoice->items->map(fn ($item) => [
                'id' => $item->id,
                'description' => $item->description,
                'qty' => (float) $item->qty,
                'rate' => (float) $item->rate,
                'amount' => (float) $item->amount,
            ])->values(),
            'payments' => $invoice->payments->map(fn ($payment) => [
                'id' => $payment->id,
                'amount' => (float) $payment->amount,
                'paid_at' => optional($payment->paid_at)->toDateString(),
                'method' => $payment->method,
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

    private function effectiveStatus(Invoice $invoice): string
    {
        if ($invoice->status === 'paid') {
            return 'paid';
        }

        if ($invoice->due_date && $invoice->due_date->isBefore(Carbon::today())) {
            return 'overdue';
        }

        return $invoice->status;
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

    private function nextInvoiceNumber(BusinessSetting $settings): string
    {
        $prefix = $settings->invoice_prefix ?: 'INV-';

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
    private function syncItems(Invoice $invoice, array $items): void
    {
        foreach ($items as $item) {
            $invoice->items()->create([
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
    private function validateInvoice(Request $request, ?Invoice $invoice = null): array
    {
        return $request->validate([
            'invoice_number' => [
                'required', 'string', 'max:255',
                'unique:invoices,invoice_number'.($invoice ? ','.$invoice->id : ''),
            ],
            'client_id' => ['nullable', 'exists:clients,id'],
            'client_name' => ['nullable', 'string', 'max:255'],
            'invoice_date' => ['required', 'date'],
            'due_date' => ['nullable', 'date'],
            'model_name' => ['nullable', 'string', 'max:255'],
            'vin' => ['nullable', 'string', 'max:255'],
            'plate' => ['nullable', 'string', 'max:255'],
            'stock_number' => ['nullable', 'string', 'max:255'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'notes' => ['nullable', 'string'],
            'status' => ['required', 'in:paid,pending,overdue'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.description' => ['required', 'string', 'max:255'],
            'items.*.qty' => ['required', 'numeric', 'min:0'],
            'items.*.rate' => ['required', 'numeric', 'min:0'],
        ]);
    }
}
