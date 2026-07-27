@php($business = \App\Models\BusinessSetting::current())
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice {{ $invoice->invoice_number }}</title>
</head>
<body style="margin:0;padding:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <div style="max-width:600px;margin:0 auto;padding:24px;">
        <div style="background:#ffffff;border-radius:12px;padding:32px;">
            <h2 style="margin:0 0 4px;color:#059669;">{{ $business->business_name ?? 'Invoice' }}</h2>
            <p style="margin:0 0 24px;color:#6b7280;font-size:13px;">Invoice {{ $invoice->invoice_number }}</p>

            <p style="font-size:14px;line-height:1.6;">
                Hello {{ $invoice->client?->name ?: $invoice->client_name ?: 'there' }},<br><br>
                Please find attached your invoice
                <strong>{{ $invoice->invoice_number }}</strong>
                dated {{ optional($invoice->invoice_date)->format('M d, Y') }}.
            </p>

            <table style="width:100%;margin:16px 0;font-size:14px;border-collapse:collapse;">
                <tr>
                    <td style="padding:6px 0;color:#6b7280;">Amount Due</td>
                    <td style="padding:6px 0;text-align:right;font-weight:bold;">
                        ${{ number_format((float) $invoice->total, 2) }}
                    </td>
                </tr>
                @if($invoice->due_date)
                    <tr>
                        <td style="padding:6px 0;color:#6b7280;">Due Date</td>
                        <td style="padding:6px 0;text-align:right;">{{ optional($invoice->due_date)->format('M d, Y') }}</td>
                    </tr>
                @endif
            </table>

            <p style="font-size:14px;line-height:1.6;color:#374151;">
                Thank you for your business.<br>
                {{ $business->business_name ?? '' }}
                @if($business->contact_number)
                    &middot; {{ $business->contact_number }}
                @endif
            </p>
        </div>
    </div>
</body>
</html>
