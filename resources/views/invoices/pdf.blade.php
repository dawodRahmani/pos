<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $invoice->invoice_number }}</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: DejaVu Sans, sans-serif; color: #1f2937; font-size: 12px; margin: 0; padding: 32px; }
        h1 { margin: 0; font-size: 24px; color: #059669; }
        .muted { color: #6b7280; }
        .header { width: 100%; margin-bottom: 24px; }
        .header td { vertical-align: top; }
        .title-block { text-align: right; }
        .title-block .inv-no { font-size: 16px; font-weight: bold; }
        .section { margin-bottom: 20px; }
        .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: .5px; color: #6b7280; margin-bottom: 6px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
        .grid { width: 100%; }
        .grid td { vertical-align: top; padding-right: 16px; width: 50%; }
        .field { margin-bottom: 4px; }
        .field .label { color: #6b7280; display: inline-block; min-width: 90px; }
        table.items { width: 100%; border-collapse: collapse; margin-top: 4px; }
        table.items th { background: #f3f4f6; text-align: left; padding: 8px; font-size: 11px; color: #374151; border-bottom: 1px solid #e5e7eb; }
        table.items td { padding: 8px; border-bottom: 1px solid #f0f1f3; }
        table.items .num { text-align: right; }
        .totals { width: 260px; margin-left: auto; margin-top: 12px; }
        .totals td { padding: 4px 8px; }
        .totals .num { text-align: right; }
        .totals .grand td { font-weight: bold; font-size: 14px; border-top: 2px solid #059669; color: #059669; }
        .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 10px; font-weight: bold; text-transform: uppercase; }
        .badge-paid { background: #dcfce7; color: #166534; }
        .badge-pending { background: #fef9c3; color: #854d0e; }
        .badge-overdue { background: #fee2e2; color: #991b1b; }
        .notes { margin-top: 24px; padding: 12px; background: #f9fafb; border-radius: 6px; }
    </style>
</head>
<body>
    @php
        $effective = $invoice->status;
        if ($invoice->status !== 'paid' && $invoice->due_date && $invoice->due_date->isPast()) {
            $effective = 'overdue';
        }
        $clientName = $invoice->client?->name ?: $invoice->client_name;
    @endphp

    <table class="header">
        <tr>
            <td>
                @if($business->logoAbsolutePath())
                    <img src="{{ $business->logoAbsolutePath() }}" alt="logo" style="max-height:56px; max-width:180px; margin-bottom:8px;">
                @endif
                <h1>{{ $business->business_name ?? 'Invoice' }}</h1>
                @if($business->address)<div class="muted">{{ $business->address }}</div>@endif
                @if($business->contact_number)<div class="muted">{{ $business->contact_number }}</div>@endif
            </td>
            <td class="title-block">
                <div class="inv-no">INVOICE</div>
                <div class="muted">{{ $invoice->invoice_number }}</div>
                <div style="margin-top:8px;">
                    <span class="badge badge-{{ $effective }}">{{ $effective }}</span>
                </div>
            </td>
        </tr>
    </table>

    <div class="section">
        <table class="grid">
            <tr>
                <td>
                    <div class="section-title">Bill To</div>
                    <div class="field"><strong>{{ $clientName ?: '—' }}</strong></div>
                    @if($invoice->client?->company)<div class="field">{{ $invoice->client->company }}</div>@endif
                    @if($invoice->client?->email)<div class="field muted">{{ $invoice->client->email }}</div>@endif
                    @if($invoice->client?->phone)<div class="field muted">{{ $invoice->client->phone }}</div>@endif
                    @if($invoice->client?->address)<div class="field muted">{{ $invoice->client->address }}</div>@endif
                </td>
                <td>
                    <div class="section-title">Invoice Details</div>
                    <div class="field"><span class="label">Invoice Date:</span> {{ optional($invoice->invoice_date)->format('M d, Y') }}</div>
                    <div class="field"><span class="label">Due Date:</span> {{ $invoice->due_date ? $invoice->due_date->format('M d, Y') : '—' }}</div>
                </td>
            </tr>
        </table>
    </div>

    @if($invoice->model_name || $invoice->vin || $invoice->plate || $invoice->stock_number)
        <div class="section">
            <div class="section-title">Vehicle</div>
            <table class="grid">
                <tr>
                    <td>
                        <div class="field"><span class="label">Model:</span> {{ $invoice->model_name ?: '—' }}</div>
                        <div class="field"><span class="label">VIN #:</span> {{ $invoice->vin ?: '—' }}</div>
                    </td>
                    <td>
                        <div class="field"><span class="label">Plate #:</span> {{ $invoice->plate ?: '—' }}</div>
                        <div class="field"><span class="label">Stock #:</span> {{ $invoice->stock_number ?: '—' }}</div>
                    </td>
                </tr>
            </table>
        </div>
    @endif

    <div class="section">
        <div class="section-title">Items</div>
        <table class="items">
            <thead>
                <tr>
                    <th style="width:55%;">Description</th>
                    <th class="num" style="width:10%;">Qty</th>
                    <th class="num" style="width:17%;">Rate</th>
                    <th class="num" style="width:18%;">Amount</th>
                </tr>
            </thead>
            <tbody>
                @forelse($invoice->items as $item)
                    <tr>
                        <td>{{ $item->description }}</td>
                        <td class="num">{{ rtrim(rtrim(number_format((float) $item->qty, 2), '0'), '.') }}</td>
                        <td class="num">${{ number_format((float) $item->rate, 2) }}</td>
                        <td class="num">${{ number_format((float) $item->amount, 2) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="muted">No items.</td></tr>
                @endforelse
            </tbody>
        </table>

        <table class="totals">
            <tr>
                <td>Subtotal</td>
                <td class="num">${{ number_format((float) $invoice->subtotal, 2) }}</td>
            </tr>
            <tr>
                <td>Tax ({{ rtrim(rtrim(number_format((float) $invoice->tax_rate, 2), '0'), '.') }}%)</td>
                <td class="num">${{ number_format((float) $invoice->tax_amount, 2) }}</td>
            </tr>
            <tr class="grand">
                <td>Total</td>
                <td class="num">${{ number_format((float) $invoice->total, 2) }}</td>
            </tr>
            @if($paid > 0)
                <tr>
                    <td>Paid</td>
                    <td class="num">-${{ number_format((float) $paid, 2) }}</td>
                </tr>
                <tr>
                    <td><strong>Balance Due</strong></td>
                    <td class="num"><strong>${{ number_format((float) $invoice->total - (float) $paid, 2) }}</strong></td>
                </tr>
            @endif
        </table>
    </div>

    @if($invoice->notes)
        <div class="notes">
            <div class="section-title">Notes</div>
            {{ $invoice->notes }}
        </div>
    @endif
</body>
</html>
