export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';

export interface ClientOption {
    id: number;
    name: string;
    email: string | null;
}

export interface QuotationListRow {
    id: number;
    quotation_number: string;
    client_name: string | null;
    quotation_date: string | null;
    valid_until: string | null;
    total: number;
    status: QuotationStatus;
    effective_status: QuotationStatus;
}

export interface QuotationItemData {
    id?: number;
    description: string;
    qty: number | string;
    rate: number | string;
    amount?: number;
}

export interface QuotationDetail {
    id: number;
    quotation_number: string;
    client_id: number | null;
    client_name: string | null;
    client_email: string | null;
    quotation_date: string | null;
    valid_until: string | null;
    model_name: string | null;
    vin: string | null;
    plate: string | null;
    stock_number: string | null;
    subtotal: number;
    tax_rate: number;
    tax_amount: number;
    total: number;
    notes: string | null;
    status: QuotationStatus;
    effective_status: QuotationStatus;
    items: QuotationItemData[];
}

export interface QuotationDefaults {
    quotation_number: string;
    quotation_date: string;
    valid_until: string | null;
    tax_rate: number;
    notes: string;
}

export interface QuotationFormValues {
    quotation_number: string;
    client_id: string;
    client_name: string;
    quotation_date: string;
    valid_until: string;
    model_name: string;
    vin: string;
    plate: string;
    stock_number: string;
    tax_rate: number | string;
    notes: string;
    status: QuotationStatus;
    items: QuotationItemData[];
}

export function money(amount: number): string {
    return `$${(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function lineAmount(item: QuotationItemData): number {
    const qty = typeof item.qty === 'string' ? parseFloat(item.qty) || 0 : item.qty;
    const rate = typeof item.rate === 'string' ? parseFloat(item.rate) || 0 : item.rate;

    return Math.round(qty * rate * 100) / 100;
}

export function computeTotals(items: QuotationItemData[], taxRate: number | string) {
    const subtotal = items.reduce((sum, item) => sum + lineAmount(item), 0);
    const rate = typeof taxRate === 'string' ? parseFloat(taxRate) || 0 : taxRate;
    const taxAmount = Math.round(subtotal * (rate / 100) * 100) / 100;

    return {
        subtotal: Math.round(subtotal * 100) / 100,
        taxAmount,
        total: Math.round((subtotal + taxAmount) * 100) / 100,
    };
}

export const STATUS_BADGE: Record<QuotationStatus, string> = {
    draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300 border-transparent',
    sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-transparent',
    accepted: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-transparent',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-transparent',
    expired: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-transparent',
};
