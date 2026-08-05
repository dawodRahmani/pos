import { Head, Link, router } from '@inertiajs/react';
import {
    Download,
    Eye,
    FileText,
    Mail,
    Pencil,
    Plus,
    Printer,
    Search,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { money, STATUS_BADGE } from '@/modules/invoices/types';
import type { InvoiceListRow, InvoiceStatus } from '@/modules/invoices/types';
import invoiceRoutes from '@/routes/invoices';
import type { BreadcrumbItem } from '@/types';

interface Props {
    invoices: InvoiceListRow[];
    filters: { search: string; status: string };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Invoices', href: '/invoices' },
];

const STATUS_OPTIONS: { value: InvoiceStatus; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'paid', label: 'Paid' },
    { value: 'overdue', label: 'Overdue' },
];

export default function InvoicesIndex({ invoices, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [deleting, setDeleting] = useState<InvoiceListRow | null>(null);

    const applyFilters = (next: { search?: string; status?: string }) => {
        const query: Record<string, string> = {
            search: next.search ?? search,
            status: next.status ?? filters.status,
        };

        if (!query.search) {
delete query.search;
}

        if (!query.status || query.status === 'all') {
delete query.status;
}

        router.get('/invoices', query, { preserveState: true, preserveScroll: true, replace: true });
    };

    const onSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const changeStatus = (invoice: InvoiceListRow, status: InvoiceStatus) => {
        if (status === invoice.status) {
return;
}

        router.patch(
            invoiceRoutes.status(invoice.id).url,
            { status },
            {
                preserveScroll: true,
                onSuccess: () => toast.success(`Marked ${invoice.invoice_number} as ${status}.`),
            },
        );
    };

    const confirmDelete = () => {
        if (!deleting) {
return;
}

        router.delete(invoiceRoutes.destroy(deleting.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Invoice deleted.'),
            onFinish: () => setDeleting(null),
        });
    };

    const printInvoice = (invoice: InvoiceListRow) => {
        const url = `${invoiceRoutes.pdf(invoice.id).url}?inline=1`;
        const printWindow = window.open(url, '_blank');

        if (!printWindow) {
            toast.error('Please allow pop-ups to print the invoice.');
            return;
        }

        printWindow.addEventListener('load', () => printWindow.print());
    };

    const emailInvoice = (invoice: InvoiceListRow) => {
        router.post(
            invoiceRoutes.email(invoice.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(`Invoice ${invoice.invoice_number} emailed.`),
                onError: (errors) => toast.error(errors.email || 'Could not send email.'),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Invoices" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
                            <FileText className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Invoices</h1>
                            <p className="text-sm text-muted-foreground">Manage and track all your invoices</p>
                        </div>
                    </div>
                    <Button asChild className="bg-emerald-600 text-white hover:bg-emerald-700">
                        <Link href={invoiceRoutes.create().url}>
                            <Plus className="size-4 me-2" /> Create Invoice
                        </Link>
                    </Button>
                </div>

                {/* Filters */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <form onSubmit={onSearchSubmit} className="relative flex-1">
                        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onBlur={() => applyFilters({ search })}
                            placeholder="Search by invoice # or client name..."
                            className="ps-9"
                        />
                    </form>
                    <Select value={filters.status || 'all'} onValueChange={(status) => applyFilters({ status })}>
                        <SelectTrigger className="w-full sm:w-44">
                            <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Table */}
                <div className="rounded-xl border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Invoice #</TableHead>
                                <TableHead>Client</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead className="text-end">Amount</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-end">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {invoices.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                                        No invoices found.
                                    </TableCell>
                                </TableRow>
                            )}
                            {invoices.map((invoice) => (
                                <TableRow key={invoice.id}>
                                    <TableCell className="font-semibold">{invoice.invoice_number}</TableCell>
                                    <TableCell>{invoice.client_name || '—'}</TableCell>
                                    <TableCell>{invoice.invoice_date || '—'}</TableCell>
                                    <TableCell className="text-end font-medium">{money(invoice.total)}</TableCell>
                                    <TableCell>
                                        <Select
                                            value={invoice.status}
                                            onValueChange={(status) => changeStatus(invoice, status as InvoiceStatus)}
                                        >
                                            <SelectTrigger
                                                className={`h-7 w-28 border-transparent text-xs font-semibold capitalize ${STATUS_BADGE[invoice.effective_status]}`}
                                            >
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {STATUS_OPTIONS.map((o) => (
                                                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center justify-end gap-0.5">
                                            <IconLink href={invoiceRoutes.show(invoice.id).url} title="View">
                                                <Eye className="size-4" />
                                            </IconLink>
                                            <IconLink href={invoiceRoutes.edit(invoice.id).url} title="Edit">
                                                <Pencil className="size-4" />
                                            </IconLink>
                                            <a
                                                href={invoiceRoutes.pdf(invoice.id).url}
                                                title="Download PDF"
                                                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                <Download className="size-4" />
                                            </a>
                                            <button
                                                type="button"
                                                title="Print"
                                                onClick={() => printInvoice(invoice)}
                                                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                <Printer className="size-4" />
                                            </button>
                                            <button
                                                type="button"
                                                title="Email"
                                                onClick={() => emailInvoice(invoice)}
                                                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                <Mail className="size-4" />
                                            </button>
                                            <button
                                                type="button"
                                                title="Delete"
                                                onClick={() => setDeleting(invoice)}
                                                className="inline-flex size-8 items-center justify-center rounded-md text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete {deleting?.invoice_number} and its items. This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="bg-red-600 text-white hover:bg-red-700">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    );
}

function IconLink({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
    return (
        <Link
            href={href}
            title={title}
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        >
            {children}
        </Link>
    );
}
