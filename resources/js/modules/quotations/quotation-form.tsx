import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { QuotationPreview } from './quotation-preview';
import { computeTotals, lineAmount, money } from './types';
import type { ClientOption, QuotationFormValues, QuotationStatus } from './types';

interface Props {
    mode: 'create' | 'edit';
    clients: ClientOption[];
    initial: QuotationFormValues;
    submitUrl: string;
    businessName?: string;
}

export function QuotationForm({ mode, clients, initial, submitUrl, businessName }: Props) {
    const { data, setData, post, put, processing, errors } = useForm<QuotationFormValues>(initial);
    const [showPreview, setShowPreview] = useState(false);

    const totals = computeTotals(data.items, data.tax_rate);
    const selectedClient = clients.find((c) => String(c.id) === data.client_id);

    const updateItem = (index: number, field: 'description' | 'qty' | 'rate', value: string) => {
        const items = data.items.map((item, i) => (i === index ? { ...item, [field]: value } : item));
        setData('items', items);
    };

    const addItem = () => {
        setData('items', [...data.items, { description: '', qty: 1, rate: 0 }]);
    };

    const removeItem = (index: number) => {
        if (data.items.length === 1) {
            return;
        }

        setData('items', data.items.filter((_, i) => i !== index));
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const options = {
            onSuccess: () => toast.success(mode === 'create' ? 'Quotation created.' : 'Quotation updated.'),
            onError: () => toast.error('Please fix the errors and try again.'),
        };

        if (mode === 'create') {
            post(submitUrl, options);
        } else {
            put(submitUrl, options);
        }
    };

    return (
        <form onSubmit={submit} className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <Button asChild variant="ghost" size="icon" type="button">
                        <Link href="/quotations"><ArrowLeft className="size-5" /></Link>
                    </Button>
                    <div>
                        <h1 className="text-xl font-bold">{mode === 'create' ? 'Create Quotation' : 'Edit Quotation'}</h1>
                        <p className="text-sm text-muted-foreground">
                            {mode === 'create' ? 'Generate a new professional quotation' : `Editing ${data.quotation_number}`}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" onClick={() => setShowPreview((v) => !v)}>
                        {showPreview ? <EyeOff className="size-4 me-2" /> : <Eye className="size-4 me-2" />}
                        {showPreview ? 'Hide Preview' : 'Show Preview'}
                    </Button>
                    <Button type="submit" disabled={processing} className="bg-emerald-600 text-white hover:bg-emerald-700">
                        <Save className="size-4 me-2" />
                        Save Quotation
                    </Button>
                </div>
            </div>

            <div className={showPreview ? 'grid grid-cols-1 gap-6 xl:grid-cols-2' : ''}>
                <div className="space-y-6">
                    {/* Quotation Details */}
                    <Card>
                        <CardHeader><CardTitle>Quotation Details</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Field label="Quotation Number" error={errors.quotation_number}>
                                <Input value={data.quotation_number} onChange={(e) => setData('quotation_number', e.target.value)} />
                            </Field>
                            <Field label="Quotation Date" error={errors.quotation_date}>
                                <Input type="date" value={data.quotation_date} onChange={(e) => setData('quotation_date', e.target.value)} />
                            </Field>
                            <Field label="Valid Until" error={errors.valid_until}>
                                <Input type="date" value={data.valid_until} onChange={(e) => setData('valid_until', e.target.value)} />
                            </Field>
                            <Field label="Model Name" error={errors.model_name}>
                                <Input placeholder="e.g. Toyota Camry" value={data.model_name} onChange={(e) => setData('model_name', e.target.value)} />
                            </Field>
                            <Field label="VIN #" error={errors.vin}>
                                <Input placeholder="Vehicle Identification Number" value={data.vin} onChange={(e) => setData('vin', e.target.value)} />
                            </Field>
                            <Field label="Plate #" error={errors.plate}>
                                <Input placeholder="License Plate Number" value={data.plate} onChange={(e) => setData('plate', e.target.value)} />
                            </Field>
                            <Field label="Stock #" error={errors.stock_number}>
                                <Input placeholder="Stock Number" value={data.stock_number} onChange={(e) => setData('stock_number', e.target.value)} />
                            </Field>
                            <Field label="Status" error={errors.status}>
                                <Select value={data.status} onValueChange={(v) => setData('status', v as QuotationStatus)}>
                                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="draft">Draft</SelectItem>
                                        <SelectItem value="sent">Sent</SelectItem>
                                        <SelectItem value="accepted">Accepted</SelectItem>
                                        <SelectItem value="rejected">Rejected</SelectItem>
                                        <SelectItem value="expired">Expired</SelectItem>
                                    </SelectContent>
                                </Select>
                            </Field>
                        </CardContent>
                    </Card>

                    {/* Client Information */}
                    <Card>
                        <CardHeader><CardTitle>Client Information</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 gap-4">
                            <Field label="Select Existing Client" error={errors.client_id}>
                                <SearchableSelect
                                    options={[
                                        { value: '', label: 'None (enter manually)' },
                                        ...clients.map((c) => ({ value: String(c.id), label: c.name })),
                                    ]}
                                    value={data.client_id}
                                    onValueChange={(v) => setData('client_id', v)}
                                    placeholder="Choose an existing client"
                                    searchPlaceholder="Search clients..."
                                />
                            </Field>
                            <Field label="Client Name" error={errors.client_name}>
                                <Input
                                    placeholder="Or enter client name manually"
                                    value={data.client_name}
                                    onChange={(e) => setData('client_name', e.target.value)}
                                    disabled={!!data.client_id}
                                />
                            </Field>
                        </CardContent>
                    </Card>

                    {/* Items */}
                    <Card>
                        <CardHeader className="flex-row items-center justify-between">
                            <CardTitle>Items</CardTitle>
                            <Button type="button" size="sm" onClick={addItem} className="bg-emerald-600 text-white hover:bg-emerald-700">
                                <Plus className="size-4 me-1" /> Add Item
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="hidden grid-cols-12 gap-2 px-1 text-xs font-medium text-muted-foreground sm:grid">
                                <span className="col-span-6">Description</span>
                                <span className="col-span-2">Qty</span>
                                <span className="col-span-2">Rate</span>
                                <span className="col-span-2 text-end">Amount</span>
                            </div>
                            {data.items.map((item, index) => (
                                <div key={index} className="grid grid-cols-12 items-center gap-2">
                                    <Input
                                        className="col-span-12 sm:col-span-6"
                                        placeholder="Item description"
                                        value={item.description}
                                        onChange={(e) => updateItem(index, 'description', e.target.value)}
                                    />
                                    <Input
                                        className="col-span-4 sm:col-span-2"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={item.qty}
                                        onChange={(e) => updateItem(index, 'qty', e.target.value)}
                                    />
                                    <Input
                                        className="col-span-4 sm:col-span-2"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={item.rate}
                                        onChange={(e) => updateItem(index, 'rate', e.target.value)}
                                    />
                                    <div className="col-span-3 text-end text-sm font-medium sm:col-span-1">
                                        {money(lineAmount(item))}
                                    </div>
                                    <div className="col-span-1 flex justify-end">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="text-red-500 hover:text-red-600"
                                            onClick={() => removeItem(index)}
                                            disabled={data.items.length === 1}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                            {errors.items && <p className="text-sm text-red-500">{errors.items}</p>}
                        </CardContent>
                    </Card>

                    {/* Notes + Totals */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <Card>
                            <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
                            <CardContent>
                                <Textarea
                                    rows={5}
                                    placeholder="Additional notes or terms..."
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                />
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Totals</CardTitle></CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span className="font-medium">{money(totals.subtotal)}</span>
                                </div>
                                <div className="flex items-center justify-between gap-2 text-sm">
                                    <Label className="text-muted-foreground">Tax (%)</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="any"
                                        className="w-24 text-end"
                                        value={data.tax_rate}
                                        onChange={(e) => setData('tax_rate', e.target.value)}
                                    />
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Tax Amount</span>
                                    <span className="font-medium">{money(totals.taxAmount)}</span>
                                </div>
                                <div className="flex items-center justify-between border-t pt-3 text-base font-bold text-emerald-600">
                                    <span>Total</span>
                                    <span>{money(totals.total)}</span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {showPreview && (
                    <div className="xl:sticky xl:top-6 xl:self-start">
                        <QuotationPreview
                            values={data}
                            businessName={businessName}
                            clientLabel={selectedClient?.name}
                        />
                    </div>
                )}
            </div>
        </form>
    );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
    return (
        <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{label}</Label>
            {children}
            {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
    );
}
