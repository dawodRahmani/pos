import { Head, router } from '@inertiajs/react';
import { Building2, Database, Download, FileText, Mail, Palette, Send } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import SettingsController from '@/actions/App/Http/Controllers/SettingsController';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Settings', href: '/settings' }];

type TabKey = 'business' | 'invoices' | 'notifications' | 'mail' | 'data';

interface BusinessSetting {
    business_name: string | null;
    contact_number: string | null;
    address: string | null;
    default_tax_rate: string | number | null;
    invoice_prefix: string | null;
    default_payment_terms: string | null;
    default_invoice_notes: string | null;
    notification_prefs: Record<string, boolean> | null;
}

interface MailSetting {
    smtp_host: string | null;
    smtp_port: string | number | null;
    smtp_username: string | null;
    smtp_password: string | null;
    smtp_encryption: string | null;
    from_name: string | null;
    from_email: string | null;
}

interface SettingsProps {
    business: BusinessSetting;
    mail: MailSetting;
}

const TABS: { key: TabKey; label: string }[] = [
    { key: 'business', label: 'Business Info' },
    { key: 'invoices', label: 'Invoices' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'mail', label: 'Mail' },
    { key: 'data', label: 'Data' },
];

const NOTIFICATION_OPTIONS: { key: string; label: string; help: string }[] = [
    { key: 'email_on_invoice', label: 'Invoice created', help: 'Email the client when a new invoice is created' },
    { key: 'email_on_payment', label: 'Payment received', help: 'Email a receipt when a payment is recorded' },
    { key: 'overdue_reminders', label: 'Overdue reminders', help: 'Send reminders for invoices past their due date' },
];

function saved() {
    toast.success('Settings saved');
}

export default function SettingsIndex({ business, mail }: SettingsProps) {
    const [tab, setTab] = useState<TabKey>('business');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Settings" />
            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                    <p className="text-sm text-muted-foreground">Configure your workshop invoice system</p>
                </div>

                <div className="flex flex-wrap gap-1 border-b">
                    {TABS.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => setTab(t.key)}
                            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                                tab === t.key
                                    ? 'border-primary text-foreground'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {tab === 'business' && <BusinessTab business={business} />}
                {tab === 'invoices' && <InvoicesTab business={business} />}
                {tab === 'notifications' && <NotificationsTab business={business} />}
                {tab === 'mail' && <MailTab mail={mail} />}
                {tab === 'data' && <DataTab />}
            </div>
        </AppLayout>
    );
}

function Panel({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
    return (
        <div className="rounded-xl border bg-card p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-2 text-lg font-semibold">
                {icon} {title}
            </div>
            {children}
        </div>
    );
}

function BusinessTab({ business }: { business: BusinessSetting }) {
    const [form, setForm] = useState({
        business_name: business.business_name ?? '',
        contact_number: business.contact_number ?? '',
        address: business.address ?? '',
    });

    function submit() {
        router.put(SettingsController.updateBusiness().url, form, { preserveScroll: true, onSuccess: saved });
    }

    return (
        <Panel icon={<Building2 className="size-5 text-emerald-500" />} title="Business Information">
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Business Name">
                    <Input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
                </Field>
                <Field label="Contact Number">
                    <Input value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} />
                </Field>
                <div className="sm:col-span-2">
                    <Field label="Address">
                        <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                    </Field>
                </div>
            </div>
            <div className="mt-6 flex justify-end">
                <Button onClick={submit}>Save Business Info</Button>
            </div>
        </Panel>
    );
}

function InvoicesTab({ business }: { business: BusinessSetting }) {
    const [form, setForm] = useState({
        default_tax_rate: business.default_tax_rate != null ? String(business.default_tax_rate) : '',
        invoice_prefix: business.invoice_prefix ?? '',
        default_payment_terms: business.default_payment_terms ?? '',
        default_invoice_notes: business.default_invoice_notes ?? '',
    });

    function submit() {
        router.put(SettingsController.updateInvoices().url, form, { preserveScroll: true, onSuccess: saved });
    }

    return (
        <Panel icon={<Palette className="size-5 text-emerald-500" />} title="Invoice Settings">
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Default Tax Rate (%)">
                    <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.default_tax_rate}
                        onChange={(e) => setForm({ ...form, default_tax_rate: e.target.value })}
                    />
                </Field>
                <Field label="Invoice Prefix">
                    <Input value={form.invoice_prefix} onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })} />
                </Field>
                <div className="sm:col-span-2">
                    <Field label="Default Payment Terms">
                        <Textarea value={form.default_payment_terms} onChange={(e) => setForm({ ...form, default_payment_terms: e.target.value })} />
                    </Field>
                </div>
                <div className="sm:col-span-2">
                    <Field label="Default Invoice Notes">
                        <Textarea value={form.default_invoice_notes} onChange={(e) => setForm({ ...form, default_invoice_notes: e.target.value })} />
                    </Field>
                </div>
            </div>
            <div className="mt-6 flex justify-end">
                <Button onClick={submit}>Save Invoice Settings</Button>
            </div>
        </Panel>
    );
}

function NotificationsTab({ business }: { business: BusinessSetting }) {
    const [prefs, setPrefs] = useState<Record<string, boolean>>(() => {
        const base: Record<string, boolean> = {};
        NOTIFICATION_OPTIONS.forEach((o) => {
            base[o.key] = Boolean(business.notification_prefs?.[o.key]);
        });
        return base;
    });

    function submit() {
        router.put(SettingsController.updateNotifications().url, { notification_prefs: prefs }, { preserveScroll: true, onSuccess: saved });
    }

    return (
        <Panel icon={<Mail className="size-5 text-emerald-500" />} title="Notification Preferences">
            <div className="space-y-4">
                {NOTIFICATION_OPTIONS.map((o) => (
                    <label key={o.key} className="flex items-start gap-3 rounded-lg border p-4">
                        <Checkbox
                            checked={prefs[o.key]}
                            onCheckedChange={(v) => setPrefs({ ...prefs, [o.key]: Boolean(v) })}
                            className="mt-0.5"
                        />
                        <div>
                            <p className="text-sm font-medium">{o.label}</p>
                            <p className="text-sm text-muted-foreground">{o.help}</p>
                        </div>
                    </label>
                ))}
            </div>
            <div className="mt-6 flex justify-end">
                <Button onClick={submit}>Save Notifications</Button>
            </div>
        </Panel>
    );
}

function MailTab({ mail }: { mail: MailSetting }) {
    const [form, setForm] = useState({
        smtp_host: mail.smtp_host ?? '',
        smtp_port: mail.smtp_port != null ? String(mail.smtp_port) : '',
        smtp_username: mail.smtp_username ?? '',
        smtp_password: mail.smtp_password ?? '',
        smtp_encryption: mail.smtp_encryption ?? 'tls',
        from_name: mail.from_name ?? '',
        from_email: mail.from_email ?? '',
    });
    const [testing, setTesting] = useState(false);

    function submit() {
        router.put(SettingsController.updateMail().url, form, { preserveScroll: true, onSuccess: saved });
    }

    function sendTest() {
        setTesting(true);
        router.post(
            SettingsController.testMail().url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Test email sent'),
                onError: (errors) => toast.error(errors.mail ?? 'Failed to send test email'),
                onFinish: () => setTesting(false),
            },
        );
    }

    return (
        <Panel icon={<Mail className="size-5 text-emerald-500" />} title="Mail (SMTP) Settings">
            <p className="-mt-4 mb-6 text-sm text-muted-foreground">
                Configure the SMTP server used to send invoices and reminders. Save your settings, then send a test email
                to confirm they work.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="SMTP Host">
                    <Input value={form.smtp_host} onChange={(e) => setForm({ ...form, smtp_host: e.target.value })} placeholder="smtp.example.com" />
                </Field>
                <Field label="SMTP Port">
                    <Input type="number" value={form.smtp_port} onChange={(e) => setForm({ ...form, smtp_port: e.target.value })} placeholder="587" />
                </Field>
                <Field label="SMTP Username">
                    <Input value={form.smtp_username} onChange={(e) => setForm({ ...form, smtp_username: e.target.value })} autoComplete="off" />
                </Field>
                <Field label="SMTP Password">
                    <Input type="password" value={form.smtp_password} onChange={(e) => setForm({ ...form, smtp_password: e.target.value })} autoComplete="new-password" />
                </Field>
                <Field label="Encryption">
                    <Select value={form.smtp_encryption} onValueChange={(v) => setForm({ ...form, smtp_encryption: v })}>
                        <SelectTrigger className="w-full">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="tls">TLS</SelectItem>
                            <SelectItem value="ssl">SSL</SelectItem>
                            <SelectItem value="none">None</SelectItem>
                        </SelectContent>
                    </Select>
                </Field>
                <Field label="From Name">
                    <Input value={form.from_name} onChange={(e) => setForm({ ...form, from_name: e.target.value })} />
                </Field>
                <Field label="From Email">
                    <Input type="email" value={form.from_email} onChange={(e) => setForm({ ...form, from_email: e.target.value })} placeholder="noreply@example.com" />
                </Field>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
                <Button variant="outline" onClick={sendTest} disabled={testing}>
                    <Send className="size-4" /> Send test email
                </Button>
                <Button onClick={submit}>Save Mail Settings</Button>
            </div>
        </Panel>
    );
}

function DataTab() {
    return (
        <Panel icon={<Database className="size-5 text-emerald-500" />} title="Data Export">
            <p className="-mt-4 mb-6 text-sm text-muted-foreground">
                Download your data as CSV files for backup or reporting.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
                <ExportCard
                    title="Clients"
                    subtitle="Export all client records"
                    href="/settings/export/clients"
                />
                <ExportCard
                    title="Invoices"
                    subtitle="Export all invoice records"
                    href="/settings/export/invoices"
                />
            </div>
        </Panel>
    );
}

function ExportCard({ title, subtitle, href }: { title: string; subtitle: string; href: string }) {
    return (
        <a
            href={href}
            className="flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-accent"
        >
            <div>
                <p className="flex items-center gap-2 font-medium">
                    <FileText className="size-4 text-muted-foreground" /> {title}
                </p>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
            </div>
            <Download className="size-4 text-muted-foreground" />
        </a>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="grid gap-1.5">
            <Label>{label}</Label>
            {children}
        </div>
    );
}
