<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Client Statement</title>
    <style>
        * { font-family: DejaVu Sans, sans-serif; }
        body { color: #1a1a1a; font-size: 12px; margin: 0; }
        .header { border-bottom: 2px solid #16a34a; padding-bottom: 12px; margin-bottom: 16px; }
        .biz-name { font-size: 20px; font-weight: bold; color: #16a34a; }
        .biz-meta { font-size: 11px; color: #555; margin-top: 2px; }
        h1 { font-size: 16px; margin: 0 0 4px; }
        .meta { color: #555; font-size: 11px; margin-bottom: 14px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th { background: #f1f5f9; text-align: left; padding: 6px 8px; font-size: 11px; border-bottom: 1px solid #cbd5e1; }
        td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; font-size: 11px; }
        .num { text-align: right; }
        .status { text-transform: capitalize; }
        .totals { margin-top: 16px; width: 40%; float: right; }
        .totals td { border: none; padding: 4px 8px; }
        .totals .label { color: #555; }
        .totals .grand { font-weight: bold; font-size: 13px; border-top: 1px solid #cbd5e1; }
        .empty { color: #777; padding: 16px 0; }
    </style>
</head>
<body>
    <div class="header">
        @if($business->logoAbsolutePath())
            <img src="{{ $business->logoAbsolutePath() }}" alt="logo" style="max-height:48px; margin-bottom:6px;">
        @endif
        <div class="biz-name">{{ $business->business_name ?: 'Repair Shop' }}</div>
        <div class="biz-meta">
            @if($business->address){{ $business->address }}@endif
            @if($business->contact_number) &middot; {{ $business->contact_number }}@endif
        </div>
    </div>

    <h1>Client Statement</h1>
    <div class="meta">
        Client: <strong>{{ $report['clientName'] }}</strong><br>
        @if($report['filters']['start_date'] || $report['filters']['end_date'])
            Period: {{ $report['filters']['start_date'] ?? '—' }} to {{ $report['filters']['end_date'] ?? '—' }}<br>
        @endif
        @if($report['filters']['status'])
            Status filter: <span class="status">{{ $report['filters']['status'] }}</span><br>
        @endif
        Generated: {{ $report['generatedAt'] }}
    </div>

    @if(count($report['rows']) === 0)
        <div class="empty">No invoices match the selected filters.</div>
    @else
        <table>
            <thead>
                <tr>
                    <th>Invoice #</th>
                    <th>Client</th>
                    <th>Date</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th class="num">Total</th>
                    <th class="num">Paid</th>
                    <th class="num">Balance</th>
                </tr>
            </thead>
            <tbody>
                @foreach($report['rows'] as $row)
                    <tr>
                        <td>{{ $row['invoice_number'] }}</td>
                        <td>{{ $row['client_name'] }}</td>
                        <td>{{ $row['invoice_date'] }}</td>
                        <td>{{ $row['due_date'] }}</td>
                        <td class="status">{{ $row['status'] }}</td>
                        <td class="num">${{ number_format($row['total'], 2) }}</td>
                        <td class="num">${{ number_format($row['paid'], 2) }}</td>
                        <td class="num">${{ number_format($row['balance'], 2) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <table class="totals">
            <tr><td class="label">Invoices</td><td class="num">{{ $report['summary']['count'] }}</td></tr>
            <tr><td class="label">Total Invoiced</td><td class="num">${{ number_format($report['summary']['totalInvoiced'], 2) }}</td></tr>
            <tr><td class="label">Total Paid</td><td class="num">${{ number_format($report['summary']['totalPaid'], 2) }}</td></tr>
            <tr class="grand"><td>Outstanding</td><td class="num">${{ number_format($report['summary']['totalOutstanding'], 2) }}</td></tr>
        </table>
    @endif
</body>
</html>
