<?php

namespace App\Http\Controllers;

use App\Models\BusinessSetting;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\MailSetting;
use App\Services\MailConfigurator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SettingsController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('settings/index', [
            'business' => BusinessSetting::current(),
            'mail' => MailSetting::current(),
        ]);
    }

    public function updateBusiness(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'business_name' => ['nullable', 'string', 'max:255'],
            'contact_number' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:1000'],
        ]);

        BusinessSetting::current()->update($data);

        return back();
    }

    public function updateInvoices(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'default_tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'invoice_prefix' => ['nullable', 'string', 'max:20'],
            'default_payment_terms' => ['nullable', 'string', 'max:2000'],
            'default_invoice_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        BusinessSetting::current()->update($data);

        return back();
    }

    public function updateNotifications(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'notification_prefs' => ['nullable', 'array'],
            'notification_prefs.*' => ['boolean'],
        ]);

        BusinessSetting::current()->update([
            'notification_prefs' => $data['notification_prefs'] ?? [],
        ]);

        return back();
    }

    public function updateMail(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'smtp_host' => ['nullable', 'string', 'max:255'],
            'smtp_port' => ['nullable', 'integer', 'min:1', 'max:65535'],
            'smtp_username' => ['nullable', 'string', 'max:255'],
            'smtp_password' => ['nullable', 'string', 'max:255'],
            'smtp_encryption' => ['nullable', 'in:tls,ssl,none'],
            'from_name' => ['nullable', 'string', 'max:255'],
            'from_email' => ['nullable', 'email', 'max:255'],
        ]);

        // Store 'none' as empty so MailConfigurator treats it as no encryption.
        if (($data['smtp_encryption'] ?? null) === 'none') {
            $data['smtp_encryption'] = null;
        }

        MailSetting::current()->update($data);

        return back();
    }

    public function uploadLogo(Request $request): RedirectResponse
    {
        $request->validate([
            'logo' => ['required', 'file', 'mimes:png,jpg,jpeg,webp,svg,gif', 'max:2048'],
        ]);

        $settings = BusinessSetting::current();

        // Remove the previous logo file, if any.
        if ($settings->logo_path && is_file(public_path($settings->logo_path))) {
            @unlink(public_path($settings->logo_path));
        }

        $dir = public_path('images');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $ext = strtolower($request->file('logo')->getClientOriginalExtension() ?: 'png');
        $filename = 'business-logo-'.now()->format('YmdHis').'.'.$ext;
        $request->file('logo')->move($dir, $filename);

        $settings->update(['logo_path' => 'images/'.$filename]);

        return back();
    }

    public function removeLogo(): RedirectResponse
    {
        $settings = BusinessSetting::current();

        if ($settings->logo_path && is_file(public_path($settings->logo_path))) {
            @unlink(public_path($settings->logo_path));
        }

        $settings->update(['logo_path' => null]);

        return back();
    }

    /**
     * Stream a CSV export of clients or invoices.
     */
    public function exportData(string $type): StreamedResponse
    {
        [$headers, $rows] = $type === 'clients'
            ? $this->clientsExport()
            : $this->invoicesExport();

        $filename = $type.'-'.now()->format('Ymd').'.csv';

        return response()->streamDownload(function () use ($headers, $rows) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, $headers);
            foreach ($rows as $row) {
                fputcsv($handle, $row);
            }
            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    /**
     * @return array{0: list<string>, 1: iterable<array<int, mixed>>}
     */
    private function clientsExport(): array
    {
        $headers = ['ID', 'Name', 'Contact Person', 'Company', 'Email', 'Phone', 'Address', 'Major Account'];
        $rows = Client::orderBy('name')->get()->map(fn (Client $c) => [
            $c->id, $c->name, $c->contact_person, $c->company,
            $c->email, $c->phone, $c->address, $c->is_major_account ? 'Yes' : 'No',
        ]);

        return [$headers, $rows];
    }

    /**
     * @return array{0: list<string>, 1: iterable<array<int, mixed>>}
     */
    private function invoicesExport(): array
    {
        $headers = ['Invoice #', 'Client', 'Invoice Date', 'Due Date', 'Subtotal', 'Tax', 'Total', 'Status'];
        $rows = Invoice::orderBy('invoice_date')->get()->map(fn (Invoice $i) => [
            $i->invoice_number, $i->client_name,
            optional($i->invoice_date)->toDateString(),
            optional($i->due_date)->toDateString(),
            $i->subtotal, $i->tax_amount, $i->total, $i->status,
        ]);

        return [$headers, $rows];
    }

    public function testMail(Request $request): RedirectResponse
    {
        if (! MailConfigurator::apply()) {
            throw ValidationException::withMessages([
                'mail' => 'SMTP is not configured yet. Save your mail settings first.',
            ]);
        }

        $recipient = $request->user()?->email ?? MailSetting::current()->from_email;

        try {
            Mail::raw(
                'This is a test email from your Repair Shop invoicing app. If you received this, your SMTP settings are working.',
                function ($message) use ($recipient) {
                    $message->to($recipient)->subject('Repair Shop — SMTP test email');
                }
            );
        } catch (\Throwable $e) {
            throw ValidationException::withMessages([
                'mail' => 'Failed to send test email: '.$e->getMessage(),
            ]);
        }

        return back();
    }
}
