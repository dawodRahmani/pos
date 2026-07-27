<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\InventoryItem;
use App\Models\Invoice;
use App\Models\Payment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $range = in_array($request->query('range'), ['all-time', 'this-month', 'custom'], true)
            ? $request->query('range')
            : 'all-time';

        $now = Carbon::now();
        $month = (int) $request->query('month', $now->month);
        $year = (int) $request->query('year', $now->year);

        [$start, $end] = $this->resolveRange($range, $month, $year);

        // Invoices in range (by invoice_date).
        $invoiceQuery = Invoice::query()
            ->when($start, fn ($q) => $q->whereDate('invoice_date', '>=', $start))
            ->when($end, fn ($q) => $q->whereDate('invoice_date', '<=', $end));

        $totalInvoices = (clone $invoiceQuery)->count();
        $totalRevenue = (float) (clone $invoiceQuery)->sum('total');

        // Paid revenue = sum of payments (by paid_at) in range.
        $paidRevenue = (float) Payment::query()
            ->when($start, fn ($q) => $q->whereDate('paid_at', '>=', $start))
            ->when($end, fn ($q) => $q->whereDate('paid_at', '<=', $end))
            ->sum('amount');

        // Pending Payments = Total Revenue − Paid Revenue (chosen convention).
        $pendingPayments = round($totalRevenue - $paidRevenue, 2);

        // Overdue = unpaid invoices in range whose due_date has passed.
        $overdueInvoices = (clone $invoiceQuery)
            ->where('status', '!=', 'paid')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<', $now->toDateString())
            ->count();

        // Revenue breakdown: each major account vs. all other clients.
        $majorAccounts = Client::query()
            ->where('is_major_account', true)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(function (Client $client) use ($start, $end) {
                $revenue = (float) Invoice::query()
                    ->where('client_id', $client->id)
                    ->when($start, fn ($q) => $q->whereDate('invoice_date', '>=', $start))
                    ->when($end, fn ($q) => $q->whereDate('invoice_date', '<=', $end))
                    ->sum('total');

                return [
                    'id' => $client->id,
                    'name' => $client->name,
                    'revenue' => $revenue,
                ];
            })
            ->values();

        $majorRevenue = (float) $majorAccounts->sum('revenue');
        $otherRevenue = round($totalRevenue - $majorRevenue, 2);

        return Inertia::render('dashboard', [
            'filters' => [
                'range' => $range,
                'month' => $month,
                'year' => $year,
            ],
            'stats' => [
                'totalInvoices' => $totalInvoices,
                'totalRevenue' => $totalRevenue,
                'paidRevenue' => $paidRevenue,
                'pendingPayments' => $pendingPayments,
                'overdueInvoices' => $overdueInvoices,
                'totalClients' => Client::count(),
                'inventoryItems' => InventoryItem::count(),
            ],
            'breakdown' => [
                'majorAccounts' => $majorAccounts,
                'otherRevenue' => $otherRevenue,
            ],
            'yearOptions' => $this->yearOptions(),
        ]);
    }

    /**
     * @return array{0: ?string, 1: ?string}
     */
    private function resolveRange(string $range, int $month, int $year): array
    {
        return match ($range) {
            'this-month' => [
                Carbon::now()->startOfMonth()->toDateString(),
                Carbon::now()->endOfMonth()->toDateString(),
            ],
            'custom' => [
                Carbon::create($year, $month, 1)->startOfMonth()->toDateString(),
                Carbon::create($year, $month, 1)->endOfMonth()->toDateString(),
            ],
            default => [null, null],
        };
    }

    /**
     * @return list<int>
     */
    private function yearOptions(): array
    {
        $current = (int) Carbon::now()->year;
        $earliest = (int) (Invoice::min('invoice_date') ? Carbon::parse(Invoice::min('invoice_date'))->year : $current);
        $earliest = min($earliest, $current - 2);

        return range($current + 1, $earliest);
    }
}
