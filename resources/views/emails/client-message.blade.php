<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subject ?? 'Message' }}</title>
</head>
<body style="margin:0; padding:0; background-color:#f3f4f6; font-family: Arial, Helvetica, sans-serif; color:#111827;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6; padding:24px 0;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%; background-color:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e5e7eb;">
                    <tr>
                        <td style="background-color:#059669; padding:20px 32px; color:#ffffff; font-size:18px; font-weight:bold;">
                            {{ config('mail.from.name', config('app.name')) }}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:32px;">
                            @if (! empty($clientName))
                                <p style="margin:0 0 16px; font-size:15px;">Hi {{ $clientName }},</p>
                            @endif
                            <div style="font-size:15px; line-height:1.6; color:#374151;">
                                {!! nl2br(e($bodyText)) !!}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 32px; background-color:#f9fafb; border-top:1px solid #e5e7eb; font-size:12px; color:#9ca3af;">
                            {{ config('mail.from.name', config('app.name')) }}
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
