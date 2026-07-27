import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { InvoiceForm } from '@/modules/invoices/invoice-form';
import type { ClientOption, InvoiceDetail, InvoiceFormValues } from '@/modules/invoices/types';
import invoiceRoutes from '@/routes/invoices';
import type { BreadcrumbItem } from '@/types';

interface Props {
    invoice: InvoiceDetail;
    clients: ClientOption[];
    businessName?: string;
}

export default function InvoiceEdit({ invoice, clients, businessName }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Invoices', href: '/invoices' },
        { title: invoice.invoice_number, href: `/invoices/${invoice.id}/edit` },
    ];

    const initial: InvoiceFormValues = {
        invoice_number: invoice.invoice_number,
        client_id: invoice.client_id ? String(invoice.client_id) : '',
        client_name: invoice.client_name ?? '',
        invoice_date: invoice.invoice_date ?? '',
        due_date: invoice.due_date ?? '',
        model_name: invoice.model_name ?? '',
        vin: invoice.vin ?? '',
        plate: invoice.plate ?? '',
        stock_number: invoice.stock_number ?? '',
        tax_rate: invoice.tax_rate,
        notes: invoice.notes ?? '',
        status: invoice.status,
        items: invoice.items.length
            ? invoice.items.map((item) => ({
                  id: item.id,
                  description: item.description,
                  qty: item.qty,
                  rate: item.rate,
              }))
            : [{ description: '', qty: 1, rate: 0 }],
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit ${invoice.invoice_number}`} />
            <InvoiceForm
                mode="edit"
                clients={clients}
                initial={initial}
                submitUrl={invoiceRoutes.update(invoice.id).url}
                businessName={businessName}
            />
        </AppLayout>
    );
}
