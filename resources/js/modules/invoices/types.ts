export type InvoiceStatus = 'paid' | 'pending' | 'overdue';

export interface ClientOption {
    id: number;
    name: string;
    email: string | null;
}

export interface InvoiceListRow {
    id: number;
    invoice_number: string;
    client_name: string | null;
    invoice_date: string | null;
    due_date: string | null;
    total: number;
    status: InvoiceStatus;
    effective_status: InvoiceStatus;
}

export interface InvoiceItemData {
    id?: number;
    description: string;
    qty: number | string;
    rate: number | string;
    amount?: number;
}

export interface PaymentData {
    id: number;
    amount: number;
    paid_at: string | null;
    method: string | null;
}

export interface InvoiceDetail {
    id: number;
    invoice_number: string;
    client_id: number | null;
    client_name: string | null;
    client_email: string | null;
    invoice_date: string | null;
    due_date: string | null;
    model_name: string | null;
    vin: string | null;
    plate: string | null;
    stock_number: string | null;
    subtotal: number;
    tax_rate: number;
    tax_amount: number;
    total: number;
    notes: string | null;
    status: InvoiceStatus;
    effective_status: InvoiceStatus;
    amount_paid: number;
    balance: number;
    items: InvoiceItemData[];
    payments: PaymentData[];
}

export interface InvoiceDefaults {
    invoice_number: string;
    invoice_date: string;
    due_date: string | null;
    tax_rate: number;
    notes: string;
}

export interface InvoiceFormValues {
    invoice_number: string;
    client_id: string;
    client_name: string;
    invoice_date: string;
    due_date: string;
    model_name: string;
    vin: string;
    plate: string;
    stock_number: string;
    tax_rate: number | string;
    notes: string;
    status: InvoiceStatus;
    items: InvoiceItemData[];
}

export function money(amount: number): string {
    return `$${(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function lineAmount(item: InvoiceItemData): number {
    const qty = typeof item.qty === 'string' ? parseFloat(item.qty) || 0 : item.qty;
    const rate = typeof item.rate === 'string' ? parseFloat(item.rate) || 0 : item.rate;

    return Math.round(qty * rate * 100) / 100;
}

export function computeTotals(items: InvoiceItemData[], taxRate: number | string) {
    const subtotal = items.reduce((sum, item) => sum + lineAmount(item), 0);
    const rate = typeof taxRate === 'string' ? parseFloat(taxRate) || 0 : taxRate;
    const taxAmount = Math.round(subtotal * (rate / 100) * 100) / 100;

    return {
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount,
        total: Math.round((subtotal + taxAmount) * 100) / 100,
    };
}

export const STATUS_BADGE: Record<InvoiceStatus, string> = {
    paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-transparent',
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-transparent',
    overdue: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-transparent',
};
