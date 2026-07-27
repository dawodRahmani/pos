<?php

namespace App\Services;

use App\Models\MailSetting;
use Illuminate\Support\Facades\Config;

/**
 * Applies the DB-backed SMTP settings (Settings > Mail tab) to the runtime mail
 * config so the client can configure email without touching .env.
 *
 * Shared infrastructure for Phase 1 agents:
 *  - Invoices agent   → InvoiceController@email
 *  - Clients agent    → ClientController@email / marketingEmail
 *  - Settings agent   → SettingsController@testMail
 *
 * Usage before sending mail:
 *   MailConfigurator::apply();
 *   Mail::to($address)->send(new SomeMailable(...));
 *
 * Returns false when SMTP is not configured yet, so callers can surface a
 * "configure SMTP in Settings first" message instead of throwing.
 */
class MailConfigurator
{
    public static function apply(): bool
    {
        $settings = MailSetting::current();

        if (blank($settings->smtp_host) || blank($settings->from_email)) {
            return false;
        }

        Config::set('mail.default', 'smtp');
        Config::set('mail.mailers.smtp.host', $settings->smtp_host);
        Config::set('mail.mailers.smtp.port', (int) ($settings->smtp_port ?: 587));
        Config::set('mail.mailers.smtp.username', $settings->smtp_username);
        Config::set('mail.mailers.smtp.password', $settings->smtp_password);
        // encryption: 'tls', 'ssl', or null/empty for none
        Config::set('mail.mailers.smtp.encryption', $settings->smtp_encryption ?: null);
        Config::set('mail.mailers.smtp.scheme', $settings->smtp_encryption === 'ssl' ? 'smtps' : null);

        Config::set('mail.from.address', $settings->from_email);
        Config::set('mail.from.name', $settings->from_name ?: config('app.name'));

        // Reset the mail manager so the new config is picked up on next resolve.
        app()->forgetInstance('mailer');
        app()->forgetInstance('mail.manager');

        return true;
    }

    /**
     * True when SMTP has been configured enough to send mail.
     */
    public static function isConfigured(): bool
    {
        $settings = MailSetting::current();

        return filled($settings->smtp_host) && filled($settings->from_email);
    }
}
