import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Download, FileCheck2, Mail, Pencil } from 'lucide-react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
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
import type { QuotationDetail, QuotationStatus } from '@/modules/quotations/types';
import quotationRoutes from '@/routes/quotations';
import type { BreadcrumbItem } from '@/types';

interface Props {
    quotation: QuotationDetail;
    business: { business_name: string | null; contact_number: string | null; address: string | null };
}

const STATUS_OPTIONS: { value: QuotationStatus; label: string }[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'sent', label: 'Sent' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'expired', label: 'Expired' },
];

export default function QuotationShow({ quotation, business }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Quotations', href: '/quotations' },
        { title: quotation.quotation_number, href: `/quotations/${quotation.id}` },
    ];

    const [converting, setConverting] = useState(false);

    const changeStatus = (status: QuotationStatus) => {
        if (status === quotation.status) {
            return;
        }

        router.patch(
            quotationRoutes.status(quotation.id).url,
            { status },
            {
                preserveScroll: true,
                onSuccess: () => toast.success(`Status updated to ${status}.`),
            },
        );
    };

    const emailQuotation = () => {
        router.post(
            quotationRoutes.email(quotation.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Quotation emailed.'),
                onError: (errors) => toast.error(errors.email || 'Could not send email.'),
            },
        );
    };

    const confirmConvert = () => {
        router.post(
            quotationRoutes.convert(quotation.id).url,
            {},
            {
                onSuccess: () => toast.success('Converted to an invoice.'),
                onError: () => toast.error('Could not convert quotation.'),
                onFinish: () => setConverting(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={quotation.quotation_number} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="ghost" size="icon">
                            <Link href="/quotations"><ArrowLeft className="size-5" /></Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold">{quotation.quotation_number}</h1>
                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${STATUS_BADGE[quotation.effective_status]}`}>
                                    {quotation.effective_status}
                                </span>
                            </div>
                            <p className="text-sm text-muted-foreground">{quotation.client_name || '—'}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href={quotationRoutes.edit(quotation.id).url}><Pencil className="size-4 me-2" /> Edit</Link>
                        </Button>
                        <Button asChild variant="outline">
                            <a href={quotationRoutes.pdf(quotation.id).url}><Download className="size-4 me-2" /> PDF</a>
                        </Button>
                        <Button variant="outline" onClick={emailQuotation}>
                            <Mail className="size-4 me-2" /> Email
                        </Button>
                        <Button onClick={() => setConverting(true)} className="bg-emerald-600 text-white hover:bg-emerald-700">
                            <FileCheck2 className="size-4 me-2" /> Convert to Invoice
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Quotation document */}
                    <div className="lg:col-span-2">
                        <Card>
                            <CardContent className="space-y-6 pt-6">
                                <div className="flex items-start justify-between border-b pb-4">
                                    <div>
                                        <h2 className="text-lg font-bold text-red-600">{business.business_name || 'Quotation'}</h2>
                                        {business.address && <p className="text-xs text-muted-foreground">{business.address}</p>}
                                        {business.contact_number && <p className="text-xs text-muted-foreground">{business.contact_number}</p>}
                                    </div>
                                    <div className="text-end text-sm">
                                        <p className="font-semibold">{quotation.quotation_number}</p>
                                        <p className="text-muted-foreground">Date: {quotation.quotation_date || '—'}</p>
                                        <p className="text-muted-foreground">Valid Until: {quotation.valid_until || '—'}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs uppercase text-muted-foreground">Prepared For</p>
                                        <p className="font-medium">{quotation.client_name || '—'}</p>
                                        {quotation.client_email && <p className="text-sm text-muted-foreground">{quotation.client_email}</p>}
                                    </div>
                                    {(quotation.model_name || quotation.vin || quotation.plate || quotation.stock_number) && (
                                        <div className="rounded-md bg-muted/50 p-3 text-sm">
                                            <p className="text-xs uppercase text-muted-foreground">Vehicle</p>
                                            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                                                <span><span className="text-muted-foreground">Model:</span> {quotation.model_name || '—'}</span>
                                                <span><span className="text-muted-foreground">VIN:</span> {quotation.vin || '—'}</span>
                                                <span><span className="text-muted-foreground">Plate:</span> {quotation.plate || '—'}</span>
                                                <span><span className="text-muted-foreground">Stock:</span> {quotation.stock_number || '—'}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Description</TableHead>
                                            <TableHead className="text-end">Qty</TableHead>
                                            <TableHead className="text-end">Rate</TableHead>
                                            <TableHead className="text-end">Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {quotation.items.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell>{item.description}</TableCell>
                                                <TableCell className="text-end">{item.qty}</TableCell>
                                                <TableCell className="text-end">{money(Number(item.rate))}</TableCell>
                                                <TableCell className="text-end">{money(Number(item.amount ?? 0))}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>

                                <div className="ml-auto w-full max-w-xs space-y-2 text-sm">
                                    <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(quotation.subtotal)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Tax ({quotation.tax_rate}%)</span><span>{money(quotation.tax_amount)}</span></div>
                                    <div className="flex justify-between border-t pt-2 text-base font-bold text-red-600"><span>Total</span><span>{money(quotation.total)}</span></div>
                                </div>

                                {quotation.notes && (
                                    <div className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
                                        <p className="mb-1 text-xs uppercase">Notes</p>
                                        {quotation.notes}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Actions sidebar */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader><CardTitle>Status</CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label className="text-xs text-muted-foreground">Current Status</Label>
                                    <Select value={quotation.status} onValueChange={(v) => changeStatus(v as QuotationStatus)}>
                                        <SelectTrigger className="w-full capitalize"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {STATUS_OPTIONS.map((o) => (
                                                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button onClick={() => setConverting(true)} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
                                    <FileCheck2 className="size-4 me-2" /> Convert to Invoice
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex justify-between"><span className="text-muted-foreground">Items</span><span>{quotation.items.length}</span></div>
                                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(quotation.subtotal)}</span></div>
                                <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{money(quotation.tax_amount)}</span></div>
                                <div className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{money(quotation.total)}</span></div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            <AlertDialog open={converting} onOpenChange={setConverting}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Convert to invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            A new invoice will be created from {quotation.quotation_number} with the same items and totals. This quotation will be marked as accepted.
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
