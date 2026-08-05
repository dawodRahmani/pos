import { Head, Link, router } from '@inertiajs/react';
import {
    Download,
    Eye,
    FileCheck2,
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
import { money, STATUS_BADGE } from '@/modules/quotations/types';
import type { QuotationListRow, QuotationStatus } from '@/modules/quotations/types';
import quotationRoutes from '@/routes/quotations';
import type { BreadcrumbItem } from '@/types';

interface Props {
    quotations: QuotationListRow[];
    filters: { search: string; status: string };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Quotations', href: '/quotations' },
];

const STATUS_OPTIONS: { value: QuotationStatus; label: string }[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'sent', label: 'Sent' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'expired', label: 'Expired' },
];

export default function QuotationsIndex({ quotations, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [deleting, setDeleting] = useState<QuotationListRow | null>(null);
    const [converting, setConverting] = useState<QuotationListRow | null>(null);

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

        router.get('/quotations', query, { preserveState: true, preserveScroll: true, replace: true });
    };

    const onSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const changeStatus = (quotation: QuotationListRow, status: QuotationStatus) => {
        if (status === quotation.status) {
            return;
        }

        router.patch(
            quotationRoutes.status(quotation.id).url,
            { status },
            {
                preserveScroll: true,
                onSuccess: () => toast.success(`Marked ${quotation.quotation_number} as ${status}.`),
            },
        );
    };

    const confirmDelete = () => {
        if (!deleting) {
            return;
        }

        router.delete(quotationRoutes.destroy(deleting.id).url, {
            preserveScroll: true,
            onSuccess: () => toast.success('Quotation deleted.'),
            onFinish: () => setDeleting(null),
        });
    };

    const confirmConvert = () => {
        if (!converting) {
            return;
        }

        router.post(
            quotationRoutes.convert(converting.id).url,
            {},
            {
                onSuccess: () => toast.success(`${converting.quotation_number} converted to an invoice.`),
                onError: () => toast.error('Could not convert quotation.'),
                onFinish: () => setConverting(null),
            },
        );
    };

    const printQuotation = (quotation: QuotationListRow) => {
        const url = `${quotationRoutes.pdf(quotation.id).url}?inline=1`;
        const printWindow = window.open(url, '_blank');

        if (!printWindow) {
            toast.error('Please allow pop-ups to print the quotation.');
            return;
        }

        printWindow.addEventListener('load', () => printWindow.print());
    };

    const emailQuotation = (quotation: QuotationListRow) => {
        router.post(
            quotationRoutes.email(quotation.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(`Quotation ${quotation.quotation_number} emailed.`),
                onError: (errors) => toast.error(errors.email || 'Could not send email.'),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Quotations" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
                            <FileCheck2 className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Quotations</h1>
                            <p className="text-sm text-muted-foreground">Prepare and track price quotes for your clients</p>
                        </div>
                    </div>
                    <Button asChild className="bg-emerald-600 text-white hover:bg-emerald-700">
                        <Link href={quotationRoutes.create().url}>
                            <Plus className="size-4 me-2" /> Create Quotation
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
                            placeholder="Search by quotation # or client name..."
                            className="ps-9"
                        />
                    </form>
                    <Select value={filters.status || 'all'} onValueChange={(status) => applyFilters({ status })}>
                        <SelectTrigger className="w-full sm:w-44">
                            <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="sent">Sent</SelectItem>
                            <SelectItem value="accepted">Accepted</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                            <SelectItem value="expired">Expired</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Table */}
                <div className="rounded-xl border bg-card">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Quotation #</TableHead>
                                <TableHead>Client</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead className="text-end">Amount</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-end">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {quotations.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                                        No quotations found.
                                    </TableCell>
                                </TableRow>
                            )}
                            {quotations.map((quotation) => (
                                <TableRow key={quotation.id}>
                                    <TableCell className="font-semibold">{quotation.quotation_number}</TableCell>
                                    <TableCell>{quotation.client_name || '—'}</TableCell>
                                    <TableCell>{quotation.quotation_date || '—'}</TableCell>
                                    <TableCell className="text-end font-medium">{money(quotation.total)}</TableCell>
                                    <TableCell>
                                        <Select
                                            value={quotation.status}
                                            onValueChange={(status) => changeStatus(quotation, status as QuotationStatus)}
                                        >
                                            <SelectTrigger
                                                className={`h-7 w-28 border-transparent text-xs font-semibold capitalize ${STATUS_BADGE[quotation.effective_status]}`}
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
                                            <IconLink href={quotationRoutes.show(quotation.id).url} title="View">
                                                <Eye className="size-4" />
                                            </IconLink>
                                            <IconLink href={quotationRoutes.edit(quotation.id).url} title="Edit">
                                                <Pencil className="size-4" />
                                            </IconLink>
                                            <button
                                                type="button"
                                                title="Convert to Invoice"
                                                onClick={() => setConverting(quotation)}
                                                className="inline-flex size-8 items-center justify-center rounded-md text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40"
                                            >
                                                <FileCheck2 className="size-4" />
                                            </button>
                                            <a
                                                href={quotationRoutes.pdf(quotation.id).url}
                                                title="Download PDF"
                                                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                <Download className="size-4" />
                                            </a>
                                            <button
                                                type="button"
                                                title="Print"
                                                onClick={() => printQuotation(quotation)}
                                                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                <Printer className="size-4" />
                                            </button>
                                            <button
                                                type="button"
                                                title="Email"
                                                onClick={() => emailQuotation(quotation)}
                                                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                <Mail className="size-4" />
                                            </button>
                                            <button
                                                type="button"
                                                title="Delete"
                                                onClick={() => setDeleting(quotation)}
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
                        <AlertDialogTitle>Delete quotation?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete {deleting?.quotation_number} and its items. This cannot be undone.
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

            <AlertDialog open={!!converting} onOpenChange={(open) => !open && setConverting(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Convert to invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            A new invoice will be created from {converting?.quotation_number} with the same items and totals. The quotation will be marked as accepted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmConvert} className="bg-emerald-600 text-white hover:bg-emerald-700">
                            Convert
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
