import { computeTotals, lineAmount, money, STATUS_BADGE } from './types';
import type { QuotationFormValues } from './types';

interface Props {
    values: QuotationFormValues;
    businessName?: string;
    clientLabel?: string;
}

function formatDate(value: string): string {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function QuotationPreview({ values, businessName = 'Your Business', clientLabel }: Props) {
    const totals = computeTotals(values.items, values.tax_rate);
    const client = clientLabel || values.client_name || '—';

    return (
        <div className="rounded-xl border bg-white p-6 text-sm text-gray-900 shadow-sm dark:bg-white">
            <div className="flex items-start justify-between border-b pb-4">
                <div>
                    <h2 className="text-xl font-bold text-red-600">{businessName}</h2>
                    <p className="text-xs text-gray-500">QUOTATION</p>
                </div>
                <div className="text-right">
                    <p className="font-semibold">{values.quotation_number || 'QUO-XXXX'}</p>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_BADGE[values.status]}`}>
                        {values.status}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4">
                <div>
                    <p className="text-[11px] uppercase tracking-wide text-gray-400">Prepared For</p>
                    <p className="font-medium">{client}</p>
                </div>
                <div className="text-right">
                    <p className="text-xs text-gray-500">Date: {formatDate(values.quotation_date)}</p>
                    <p className="text-xs text-gray-500">Valid Until: {formatDate(values.valid_until)}</p>
                </div>
            </div>

            {(values.model_name || values.vin || values.plate || values.stock_number) && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-md bg-gray-50 p-3 text-xs">
                    <span><span className="text-gray-400">Model:</span> {values.model_name || '—'}</span>
                    <span><span className="text-gray-400">VIN #:</span> {values.vin || '—'}</span>
                    <span><span className="text-gray-400">Plate #:</span> {values.plate || '—'}</span>
                    <span><span className="text-gray-400">Stock #:</span> {values.stock_number || '—'}</span>
                </div>
            )}

            <table className="mt-4 w-full text-xs">
                <thead>
                    <tr className="border-b text-gray-500">
                        <th className="py-2 text-left font-medium">Description</th>
                        <th className="py-2 text-right font-medium">Qty</th>
                        <th className="py-2 text-right font-medium">Rate</th>
                        <th className="py-2 text-right font-medium">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {values.items.map((item, i) => (
                        <tr key={i} className="border-b border-gray-100">
                            <td className="py-2">{item.description || '—'}</td>
                            <td className="py-2 text-right">{item.qty || 0}</td>
                            <td className="py-2 text-right">{money(typeof item.rate === 'string' ? parseFloat(item.rate) || 0 : item.rate)}</td>
                            <td className="py-2 text-right">{money(lineAmount(item))}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="mt-4 ml-auto w-56 space-y-1 text-xs">
                <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>{money(totals.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Tax ({values.tax_rate || 0}%)</span><span>{money(totals.taxAmount)}</span></div>
                <div className="flex justify-between border-t border-red-500 pt-1 text-sm font-bold text-red-600">
                    <span>Total</span><span>{money(totals.total)}</span>
                </div>
            </div>

            {values.notes && (
                <div className="mt-4 rounded-md bg-gray-50 p-3 text-xs text-gray-600">
                    <p className="mb-1 font-medium text-gray-400 uppercase">Notes</p>
                    {values.notes}
                </div>
            )}
        </div>
    );
}
