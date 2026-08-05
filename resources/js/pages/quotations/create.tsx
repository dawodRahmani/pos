import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { QuotationForm } from '@/modules/quotations/quotation-form';
import type { ClientOption, QuotationDefaults, QuotationFormValues } from '@/modules/quotations/types';
import quotationRoutes from '@/routes/quotations';
import type { BreadcrumbItem } from '@/types';

interface Props {
    clients: ClientOption[];
    defaults: QuotationDefaults;
    businessName?: string;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Quotations', href: '/quotations' },
    { title: 'Create', href: '/quotations/create' },
];

export default function QuotationCreate({ clients, defaults, businessName }: Props) {
    const initial: QuotationFormValues = {
        quotation_number: defaults.quotation_number,
        client_id: '',
        client_name: '',
        quotation_date: defaults.quotation_date,
        valid_until: defaults.valid_until ?? '',
        model_name: '',
        vin: '',
        plate: '',
        stock_number: '',
        tax_rate: defaults.tax_rate,
        notes: defaults.notes,
        status: 'draft',
        items: [{ description: '', qty: 1, rate: 0 }],
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create Quotation" />
            <QuotationForm
                mode="create"
                clients={clients}
                initial={initial}
                submitUrl={quotationRoutes.store().url}
                businessName={businessName}
            />
        </AppLayout>
    );
}
