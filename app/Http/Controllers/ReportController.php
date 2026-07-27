<?php

namespace App\Http\Controllers;

use App\Models\BusinessSetting;
use App\Models\Client;
use App\Models\Invoice;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class ReportController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('reports/index', [
            'clients' => Client::orderBy('name')->get(['id', 'name']),
            'report' => null,
            'filters' => [
                'client_id' => null,
                'status' => null,
                'start_date' => null,
                'end_date' => null,
            ],
        ]);
    }

    public function generate(Request $request): Response
    {
        $filters = $this->validated($request);
        $report = $this->buildStatement($filters);

        return Inertia::render('reports/index', [
            'clients' => Client::orderBy('name')->get(['id', 'name']),
            'report' => $report,
            'filters' => $filters,
        ]);
    }

    public function pdf(Request $request): HttpResponse
    {
        $filters = $this->validated($request);
        $report = $this->buildStatement($filters);

        $pdf = Pdf::loadView('pdf.statement', [
            'report' => $report,
            'business' => BusinessSetting::current(),
        ])->setPaper('a4');

        $filename = 'statement-'.Carbon::now()->format('Ymd-His').'.pdf';

        return $pdf->download($filename);
    }

    /**
     * @return array{client_id: ?int, status: ?string, start_date: ?string, end_date: ?string}
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'status' => ['nullable', 'in:paid,pending,overdue'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date'],
        ]);

        return [
            'client_id' => isset($data['client_id']) ? (int) $data['client_id'] : null,
            'status' => $data['status'] ?? null,
            'start_date' => $data['start_date'] ?? null,
            'end_date' => $data['end_date'] ?? null,
        ];
    }

    /**
     * Build a client statement (invoices matching the filters + running totals).
     *
     * @param  array{client_id: ?int, status: ?string, start_date: ?string, end_date: ?string}  $filters
     */
    private function buildStatement(array $filters): array
    {
        $invoices = Invoice::query()
            ->withSum('payments as paid_amount', 'amount')
            ->when($filters['client_id'], fn ($q, $id) => $q->where('client_id', $id))
            ->when($filters['status'], fn ($q, $status) => $q->where('status', $status))
            ->when($filters['start_date'], fn ($q, $date) => $q->whereDate('invoice_date', '>=', $date))
            ->when($filters['end_date'], fn ($q, $date) => $q->whereDate('invoice_date', '<=', $date))
            ->orderBy('invoice_date')
            ->orderBy('id')
            ->get();

        $running = 0.0;
        $rows = $invoices->map(function (Invoice $invoice) use (&$running) {
            $total = (float) $invoice->total;
            $paid = (float) ($invoice->paid_amount ?? 0);
            $balance = round($total - $paid, 2);
            $running = round($running + $balance, 2);

            return [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'client_name' => $invoice->client_name,
                'invoice_date' => optional($invoice->invoice_date)->toDateString(),
                'due_date' => optional($invoice->due_date)->toDateString(),
                'status' => $invoice->status,
                'total' => $total,
                'paid' => $paid,
                'balance' => $balance,
                'running_balance' => $running,
            ];
        });

        $client = $filters['client_id'] ? Client::find($filters['client_id']) : null;

        return [
            'clientName' => $client?->name ?? 'All Clients',
            'generatedAt' => Carbon::now()->toDateTimeString(),
            'filters' => $filters,
            'rows' => $rows,
            'summary' => [
                'count' => $rows->count(),
                'totalInvoiced' => round((float) $rows->sum('total'), 2),
                'totalPaid' => round((float) $rows->sum('paid'), 2),
                'totalOutstanding' => round((float) $rows->sum('balance'), 2),
            ],
        ];
    }
}
