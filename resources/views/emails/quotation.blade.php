@php($business = \App\Models\BusinessSetting::current())
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Quotation {{ $quotation->quotation_number }}</title>
</head>
<body style="margin:0;padding:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <div style="max-width:600px;margin:0 auto;padding:24px;">
        <div style="background:#ffffff;border-radius:12px;padding:32px;">
            <h2 style="margin:0 0 4px;color:#059669;">{{ $business->business_name ?? 'Quotation' }}</h2>
            <p style="margin:0 0 24px;color:#6b7280;font-size:13px;">Quotation {{ $quotation->quotation_number }}</p>

            <p style="font-size:14px;line-height:1.6;">
                Hello {{ $quotation->client?->name ?: $quotation->client_name ?: 'there' }},<br><br>
                Please find attached your quotation
                <strong>{{ $quotation->quotation_number }}</strong>
                dated {{ optional($quotation->quotation_date)->format('M d, Y') }}.
            </p>

            <table style="width:100%;margin:16px 0;font-size:14px;border-collapse:collapse;">
                <tr>
                    <td style="padding:6px 0;color:#6b7280;">Estimated Total</td>
                    <td style="padding:6px 0;text-align:right;font-weight:bold;">
                        ${{ number_format((float) $quotation->total, 2) }}
                    </td>
                </tr>
                @if($quotation->valid_until)
                    <tr>
                        <td style="padding:6px 0;color:#6b7280;">Valid Until</td>
                        <td style="padding:6px 0;text-align:right;">{{ optional($quotation->valid_until)->format('M d, Y') }}</td>
                    </tr>
                @endif
            </table>

            <p style="font-size:14px;line-height:1.6;color:#374151;">
                We look forward to working with you.<br>
                {{ $business->business_name ?? '' }}
                @if($business->contact_number)
                    &middot; {{ $business->contact_number }}
                @endif
            </p>
        </div>
    </div>
</body>
</html>
