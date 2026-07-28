import { Head, router } from '@inertiajs/react';
import { Download, FileText, Users } from 'lucide-react';
import { useState } from 'react';
import ReportController from '@/actions/App/Http/Controllers/ReportController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency } from '@/modules/dashboard/format';
import { ReportChart } from '@/modules/reports/report-chart';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Reports', href: '/reports' }];

const ALL = 'all';

interface ClientOption {
    id: number;
    name: string;
}

interface ReportRow {
    id: number;
    invoice_number: string;
    client_name: string | null;
    invoice_date: string | null;
    due_date: string | null;
    status: 'paid' | 'pending' | 'overdue';
    total: number;
    paid: number;
    balance: number;
    running_balance: number;
}

interface Report {
    clientName: string;
    generatedAt: string;
    filters: {
        client_id: number | null;
        status: string | null;
        start_date: string | null;
        end_date: string | null;
    };
    rows: ReportRow[];
    summary: {
        count: number;
        totalInvoiced: number;
        totalPaid: number;
        totalOutstanding: number;
    };
}

interface ReportsProps {
    clients: ClientOption[];
    report: Report | null;
    filters: {
        client_id: number | null;
        status: string | null;
        start_date: string | null;
        end_date: string | null;
    };
}

const STATUS_BADGE: Record<string, string> = {
    paid: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    pending: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    overdue: 'bg-red-500/15 text-red-600 dark:text-red-400',
};

export default function ReportsIndex({
    clients,
    report,
    filters,
}: ReportsProps) {
    const [clientId, setClientId] = useState<string>(
        filters.client_id ? String(filters.client_id) : ALL,
    );
    const [status, setStatus] = useState<string>(filters.status ?? ALL);
    const [startDate, setStartDate] = useState<string>(
        filters.start_date ?? '',
    );
    const [endDate, setEndDate] = useState<string>(filters.end_date ?? '');
    const [generating, setGenerating] = useState(false);

    function currentPayload(): Record<string, string> {
        const payload: Record<string, string> = {};

        if (clientId !== ALL) {
            payload.client_id = clientId;
        }

        if (status !== ALL) {
            payload.status = status;
        }

        if (startDate) {
            payload.start_date = startDate;
        }

        if (endDate) {
            payload.end_date = endDate;
        }

        return payload;
    }

    function generate() {
        setGenerating(true);
        router.post(ReportController.generate().url, currentPayload(), {
            preserveScroll: true,
            onFinish: () => setGenerating(false),
        });
    }

    function downloadPdf() {
        window.open(
            ReportController.pdf.url({ query: currentPayload() }),
            '_blank',
        );
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Reports" />
            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Reports
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Generate client statements and financial reports
                    </p>
                </div>

                {/* Filter bar */}
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <div className="grid gap-4 lg:grid-cols-5">
                        <div className="grid gap-1.5">
                            <Label>Client</Label>
                            <Select
                                value={clientId}
                                onValueChange={setClientId}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL}>
                                        All Clients
                                    </SelectItem>
                                    {clients.map((c) => (
                                        <SelectItem
                                            key={c.id}
                                            value={String(c.id)}
                                        >
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-1.5">
                            <Label>Status</Label>
                            <Select value={status} onValueChange={setStatus}>
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL}>
                                        All Statuses
                                    </SelectItem>
                                    <SelectItem value="paid">Paid</SelectItem>
                                    <SelectItem value="pending">
                                        Pending
                                    </SelectItem>
                                    <SelectItem value="overdue">
                                        Overdue
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="start_date">Start Date</Label>
                            <Input
                                id="start_date"
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="end_date">End Date</Label>
                            <Input
                                id="end_date"
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                        <div className="flex items-end">
                            <Button
                                className="w-full"
                                onClick={generate}
                                disabled={generating}
                            >
                                <FileText className="size-4" /> Generate Report
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Result / empty state */}
                {!report ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border bg-card p-16 text-center shadow-sm">
                        <FileText className="size-10 text-emerald-500" />
                        <p className="mt-4 font-semibold">
                            No Report Generated
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Select your filters and click "Generate Report" to
                            view a statement.
                        </p>
                    </div>
                ) : (
                    <div className="rounded-xl border bg-card shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                            <div>
                                <p className="flex items-center gap-2 font-semibold">
                                    <Users className="size-4 text-muted-foreground" />{' '}
                                    {report.clientName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {report.summary.count} invoice
                                    {report.summary.count === 1 ? '' : 's'}{' '}
                                    &middot; generated {report.generatedAt}
                                </p>
                            </div>
                            <Button
                                variant="outline"
                                onClick={downloadPdf}
                                disabled={report.rows.length === 0}
                            >
                                <Download className="size-4" /> Download PDF
                            </Button>
                        </div>

                        {report.rows.length === 0 ? (
                            <div className="p-10 text-center text-sm text-muted-foreground">
                                No invoices match the selected filters.
                            </div>
                        ) : (
                            <>
                                <ReportChart rows={report.rows} />
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b text-left text-xs text-muted-foreground">
                                                <th className="p-3 font-medium">
                                                    Invoice #
                                                </th>
                                                <th className="p-3 font-medium">
                                                    Client
                                                </th>
                                                <th className="p-3 font-medium">
                                                    Date
                                                </th>
                                                <th className="p-3 font-medium">
                                                    Due
                                                </th>
                                                <th className="p-3 font-medium">
                                                    Status
                                                </th>
                                                <th className="p-3 text-right font-medium">
                                                    Total
                                                </th>
                                                <th className="p-3 text-right font-medium">
                                                    Paid
                                                </th>
                                                <th className="p-3 text-right font-medium">
                                                    Balance
                                                </th>
                                                <th className="p-3 text-right font-medium">
                                                    Running
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {report.rows.map((row) => (
                                                <tr
                                                    key={row.id}
                                                    className="border-b last:border-0"
                                                >
                                                    <td className="p-3 font-medium">
                                                        {row.invoice_number}
                                                    </td>
                                                    <td className="p-3">
                                                        {row.client_name ?? '—'}
                                                    </td>
                                                    <td className="p-3">
                                                        {row.invoice_date ??
                                                            '—'}
                                                    </td>
                                                    <td className="p-3">
                                                        {row.due_date ?? '—'}
                                                    </td>
                                                    <td className="p-3">
                                                        <span
                                                            className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_BADGE[row.status] ?? ''}`}
                                                        >
                                                            {row.status}
                                                        </span>
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        {formatCurrency(
                                                            row.total,
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        {formatCurrency(
                                                            row.paid,
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-right">
                                                        {formatCurrency(
                                                            row.balance,
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-right font-medium">
                                                        {formatCurrency(
                                                            row.running_balance,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Summary */}
                                <div className="grid gap-4 border-t p-4 sm:grid-cols-3">
                                    <Summary
                                        label="Total Invoiced"
                                        value={formatCurrency(
                                            report.summary.totalInvoiced,
                                        )}
                                    />
                                    <Summary
                                        label="Total Paid"
                                        value={formatCurrency(
                                            report.summary.totalPaid,
                                        )}
                                    />
                                    <Summary
                                        label="Outstanding"
                                        value={formatCurrency(
                                            report.summary.totalOutstanding,
                                        )}
                                        accent
                                    />
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

function Summary({
    label,
    value,
    accent,
}: {
    label: string;
    value: string;
    accent?: boolean;
}) {
    return (
        <div className="rounded-lg border bg-muted/30 p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p
                className={`mt-1 text-xl font-bold ${accent ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
            >
                {value}
            </p>
        </div>
    );
}
