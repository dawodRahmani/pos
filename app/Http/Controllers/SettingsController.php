<?php

namespace App\Http\Controllers;

use App\Models\BusinessSetting;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\MailSetting;
use App\Models\User;
use App\Services\MailConfigurator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SettingsController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $canManageUsers = (bool) $user?->can('users.view');

        return Inertia::render('settings/index', [
            'business' => BusinessSetting::current(),
            'mail' => MailSetting::current(),
            'canManageUsers' => $canManageUsers,
            'canManageSettings' => (bool) $user?->can('settings.manage'),
            'users' => $canManageUsers ? $this->usersList() : [],
            'roles' => $canManageUsers ? $this->rolesList() : [],
        ]);
    }

    /**
     * Users list for the Settings → Users tab (same shape as UserController@index).
     */
    private function usersList(): \Illuminate\Support\Collection
    {
        return User::with('roles')
            ->orderBy('name')
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'email_verified_at' => $u->email_verified_at?->toDateTimeString(),
                'is_active' => (bool) $u->is_active,
                'roles' => $u->roles->map(fn ($r) => ['id' => $r->id, 'name' => $r->name])->values(),
                'created_at' => $u->created_at->toDateTimeString(),
                'updated_at' => $u->updated_at->toDateTimeString(),
            ]);
    }

    /**
     * @return \Illuminate\Support\Collection<int, array{id: int, name: string}>
     */
    private function rolesList(): \Illuminate\Support\Collection
    {
        return Role::orderBy('name')
            ->get()
            ->map(fn (Role $r) => ['id' => $r->id, 'name' => $r->name]);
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

    /**
     * Download a full, self-contained snapshot of the SQLite database.
     *
     * Uses `VACUUM INTO` so WAL changes are checkpointed into a single clean
     * file — safe to copy onto another machine and restore.
     */
    public function downloadBackup(): BinaryFileResponse
    {
        $dir = storage_path('app/backups');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $timestamp = now()->format('Y-m-d_His');
        $snapshot = $dir.DIRECTORY_SEPARATOR.'backup-'.$timestamp.'.sqlite';

        // Remove a stale file from a previous failed run, if any.
        if (is_file($snapshot)) {
            @unlink($snapshot);
        }

        DB::statement('VACUUM INTO '."'".str_replace("'", "''", $snapshot)."'");

        return response()
            ->download($snapshot, 'backup-'.$timestamp.'.sqlite', [
                'Content-Type' => 'application/x-sqlite3',
            ])
            ->deleteFileAfterSend(true);
    }

    /**
     * Restore the database from an uploaded backup file created by downloadBackup().
     *
     * The current database is swapped out (a `.pre-restore` safety copy is kept)
     * and the user is signed out so they re-authenticate against the restored data.
     */
    public function restoreBackup(Request $request): RedirectResponse
    {
        $request->validate([
            'backup' => ['required', 'file', 'max:512000'], // up to 500 MB
        ]);

        $uploadedPath = $request->file('backup')->getRealPath();

        // 1. Must be an actual SQLite database (magic header) …
        $magic = file_get_contents($uploadedPath, false, null, 0, 16);
        if ($magic !== "SQLite format 3\0") {
            throw ValidationException::withMessages([
                'backup' => 'This file is not a valid backup. Please choose a .sqlite backup file.',
            ]);
        }

        // 2. … and must actually be a backup of THIS application.
        $this->assertRestorableDatabase($uploadedPath);

        $dbPath = config('database.connections.sqlite.database');

        // 3. Release the live connection so the file lock is dropped (Windows).
        DB::disconnect();

        // 4. Keep a safety copy of the current database before overwriting it.
        if (is_file($dbPath)) {
            @copy($dbPath, $dbPath.'.pre-restore');
        }

        // 5. Drop the WAL/SHM sidecars — they belong to the old database.
        foreach (['-wal', '-shm'] as $suffix) {
            if (is_file($dbPath.$suffix)) {
                @unlink($dbPath.$suffix);
            }
        }

        // 6. Swap the uploaded snapshot into place.
        if (! @copy($uploadedPath, $dbPath)) {
            // Best effort restore of the original if the copy failed.
            if (is_file($dbPath.'.pre-restore')) {
                @copy($dbPath.'.pre-restore', $dbPath);
            }

            throw ValidationException::withMessages([
                'backup' => 'Failed to write the restored database. Please try again.',
            ]);
        }

        // 7. The session store lived in the database we just replaced — sign out
        //    cleanly so the user logs back in against the restored data.
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login')->with('status', 'Backup restored. Please sign in with the restored account.');
    }

    /**
     * Verify an uploaded SQLite file looks like a backup of this application.
     */
    private function assertRestorableDatabase(string $path): void
    {
        try {
            $pdo = new \PDO('sqlite:'.$path);
            $pdo->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
            $tables = $pdo->query("SELECT name FROM sqlite_master WHERE type = 'table'")
                ->fetchAll(\PDO::FETCH_COLUMN);
            $pdo = null;
        } catch (\Throwable $e) {
            throw ValidationException::withMessages([
                'backup' => 'The backup file could not be read. It may be corrupted.',
            ]);
        }

        foreach (['users', 'migrations'] as $required) {
            if (! in_array($required, $tables, true)) {
                throw ValidationException::withMessages([
                    'backup' => 'This file does not look like a backup of this application.',
                ]);
            }
        }
    }
}
