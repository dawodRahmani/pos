import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Download, Mail, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { money, STATUS_BADGE } from '@/modules/invoices/types';
import type { InvoiceDetail } from '@/modules/invoices/types';
import invoiceRoutes from '@/routes/invoices';
import type { BreadcrumbItem } from '@/types';

interface Props {
    invoice: InvoiceDetail;
    business: { business_name: string | null; contact_number: string | null; address: string | null };
}

const PAYMENT_METHODS = ['cash', 'card', 'bank_transfer', 'check', 'other'];

export default function InvoiceShow({ invoice, business }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Invoices', href: '/invoices' },
        { title: invoice.invoice_number, href: `/invoices/${invoice.id}` },
    ];

    const [method, setMethod] = useState('cash');
    const { data, setData, post, processing, errors, reset } = useForm({
        amount: invoice.balance > 0 ? invoice.balance : 0,
        paid_at: new Date().toISOString().slice(0, 10),
        method: 'cash',
    });

    const recordPayment = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/invoices/${invoice.id}/payments`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Payment recorded.');
                reset('amount');
            },
            onError: () => toast.error('Could not record payment.'),
        });
    };

    const emailInvoice = () => {
        router.post(
            invoiceRoutes.email(invoice.id).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Invoice emailed.'),
                onError: (errors) => toast.error(errors.email || 'Could not send email.'),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={invoice.invoice_number} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="ghost" size="icon">
                            <Link href="/invoices"><ArrowLeft className="size-5" /></Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold">{invoice.invoice_number}</h1>
                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${STATUS_BADGE[invoice.effective_status]}`}>
                                    {invoice.effective_status}
                                </span>
                            </div>
                            <p className="text-sm text-muted-foreground">{invoice.client_name || '—'}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href={invoiceRoutes.edit(invoice.id).url}><Pencil className="size-4 me-2" /> Edit</Link>
                        </Button>
                        <Button asChild variant="outline">
                            <a href={invoiceRoutes.pdf(invoice.id).url}><Download className="size-4 me-2" /> PDF</a>
                        </Button>
                        <Button variant="outline" onClick={emailInvoice}>
                            <Mail className="size-4 me-2" /> Email
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Invoice document */}
                    <div className="lg:col-span-2">
                        <Card>
                            <CardContent className="space-y-6 pt-6">
                                <div className="flex items-start justify-between border-b pb-4">
                                    <div>
                                        <h2 className="text-lg font-bold text-emerald-600">{business.business_name || 'Invoice'}</h2>
                                        {business.address && <p className="text-xs text-muted-foreground">{business.address}</p>}
                                        {business.contact_number && <p className="text-xs text-muted-foreground">{business.contact_number}</p>}
                                    </div>
                                    <div className="text-end text-sm">
                                        <p className="font-semibold">{invoice.invoice_number}</p>
                                        <p className="text-muted-foreground">Date: {invoice.invoice_date || '—'}</p>
                                        <p className="text-muted-foreground">Due: {invoice.due_date || '—'}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs uppercase text-muted-foreground">Bill To</p>
                                        <p className="font-medium">{invoice.client_name || '—'}</p>
                                        {invoice.client_email && <p className="text-sm text-muted-foreground">{invoice.client_email}</p>}
                                    </div>
                                    {(invoice.model_name || invoice.vin || invoice.plate || invoice.stock_number) && (
                                        <div className="rounded-md bg-muted/50 p-3 text-sm">
                                            <p className="text-xs uppercase text-muted-foreground">Vehicle</p>
                                            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                                                <span><span className="text-muted-foreground">Model:</span> {invoice.model_name || '—'}</span>
                                                <span><span className="text-muted-foreground">VIN:</span> {invoice.vin || '—'}</span>
                                                <span><span className="text-muted-foreground">Plate:</span> {invoice.plate || '—'}</span>
                                                <span><span className="text-muted-foreground">Stock:</span> {invoice.stock_number || '—'}</span>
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
                                        {invoice.items.map((item) => (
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
                                    <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(invoice.subtotal)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Tax ({invoice.tax_rate}%)</span><span>{money(invoice.tax_amount)}</span></div>
                                    <div className="flex justify-between border-t pt-2 text-base font-bold text-emerald-600"><span>Total</span><span>{money(invoice.total)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Paid</span><span>{money(invoice.amount_paid)}</span></div>
                                    <div className="flex justify-between font-semibold"><span>Balance Due</span><span>{money(invoice.balance)}</span></div>
                                </div>

                                {invoice.notes && (
                                    <div className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
                                        <p className="mb-1 text-xs uppercase">Notes</p>
                                        {invoice.notes}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Payment sidebar */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader><CardTitle>Record Payment</CardTitle></CardHeader>
                            <CardContent>
                                <form onSubmit={recordPayment} className="space-y-4">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs text-muted-foreground">Amount</Label>
                                        <Input
                                            type="number"
                                            min="0.01"
                                            step="any"
                                            value={data.amount}
                                            onChange={(e) => setData('amount', parseFloat(e.target.value) || 0)}
                                        />
                                        {errors.amount && <p className="text-xs text-red-500">{errors.amount}</p>}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs text-muted-foreground">Date</Label>
                                        <Input type="date" value={data.paid_at} onChange={(e) => setData('paid_at', e.target.value)} />
                                        {errors.paid_at && <p className="text-xs text-red-500">{errors.paid_at}</p>}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs text-muted-foreground">Method</Label>
                                        <Select value={method} onValueChange={(v) => {
 setMethod(v); setData('method', v); 
}}>
                                            <SelectTrigger className="w-full capitalize"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                {PAYMENT_METHODS.map((m) => (
                                                    <SelectItem key={m} value={m} className="capitalize">{m.replace('_', ' ')}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <Button type="submit" disabled={processing} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
                                        <Plus className="size-4 me-2" /> Record Payment
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
                            <CardContent>
                                {invoice.payments.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {invoice.payments.map((payment) => (
                                            <div key={payment.id} className="flex items-center justify-between border-b pb-2 text-sm last:border-0">
                                                <div>
                                                    <p className="font-medium">{money(payment.amount)}</p>
                                                    <p className="text-xs capitalize text-muted-foreground">
                                                        {(payment.method || 'payment').replace('_', ' ')} · {payment.paid_at || '—'}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
