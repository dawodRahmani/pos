import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { QuotationForm } from '@/modules/quotations/quotation-form';
import type { ClientOption, QuotationDetail, QuotationFormValues } from '@/modules/quotations/types';
import quotationRoutes from '@/routes/quotations';
import type { BreadcrumbItem } from '@/types';

interface Props {
    quotation: QuotationDetail;
    clients: ClientOption[];
    businessName?: string;
}

export default function QuotationEdit({ quotation, clients, businessName }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Quotations', href: '/quotations' },
        { title: quotation.quotation_number, href: `/quotations/${quotation.id}/edit` },
    ];

    const initial: QuotationFormValues = {
        quotation_number: quotation.quotation_number,
        client_id: quotation.client_id ? String(quotation.client_id) : '',
        client_name: quotation.client_name ?? '',
        quotation_date: quotation.quotation_date ?? '',
        valid_until: quotation.valid_until ?? '',
        model_name: quotation.model_name ?? '',
        vin: quotation.vin ?? '',
        plate: quotation.plate ?? '',
        stock_number: quotation.stock_number ?? '',
        tax_rate: quotation.tax_rate,
        notes: quotation.notes ?? '',
        status: quotation.status,
        items: quotation.items.length
            ? quotation.items.map((item) => ({
                  id: item.id,
                  description: item.description,
                  qty: item.qty,
                  rate: item.rate,
              }))
            : [{ description: '', qty: 1, rate: 0 }],
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit ${quotation.quotation_number}`} />
            <QuotationForm
                mode="edit"
                clients={clients}
                initial={initial}
                submitUrl={quotationRoutes.update(quotation.id).url}
                businessName={businessName}
            />
        </AppLayout>
    );
}
