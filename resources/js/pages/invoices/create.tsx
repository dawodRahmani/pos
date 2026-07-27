import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { InvoiceForm } from '@/modules/invoices/invoice-form';
import type { ClientOption, InvoiceDefaults, InvoiceFormValues } from '@/modules/invoices/types';
import invoiceRoutes from '@/routes/invoices';
import type { BreadcrumbItem } from '@/types';

interface Props {
    clients: ClientOption[];
    defaults: InvoiceDefaults;
    businessName?: string;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Invoices', href: '/invoices' },
    { title: 'Create', href: '/invoices/create' },
];

export default function InvoiceCreate({ clients, defaults, businessName }: Props) {
    const initial: InvoiceFormValues = {
        invoice_number: defaults.invoice_number,
        client_id: '',
        client_name: '',
        invoice_date: defaults.invoice_date,
        due_date: defaults.due_date ?? '',
        model_name: '',
        vin: '',
        plate: '',
        stock_number: '',
        tax_rate: defaults.tax_rate,
        notes: defaults.notes,
        status: 'pending',
        items: [{ description: '', qty: 1, rate: 0 }],
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create Invoice" />
            <InvoiceForm
                mode="create"
                clients={clients}
                initial={initial}
                submitUrl={invoiceRoutes.store().url}
                businessName={businessName}
            />
        </AppLayout>
    );
}
