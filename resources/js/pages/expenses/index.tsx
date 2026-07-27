import { useState, useMemo, useEffect, FormEvent } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { Plus, Search, Filter, DollarSign, Calendar, Receipt, Pencil, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import type { BreadcrumbItem } from '@/types';

interface Expense {
    id: number;
    expense_category_id: number | null;
    category: string;
    category_name: string;
    description: string;
    amount: number;
    date: string;
    vendor: string | null;
    invoice_ref: string | null;
    notes: string | null;
}

interface CategoryItem {
    id: number;
    name: string;
}

interface Props extends Record<string, unknown> {
    expenses: Expense[];
    categories: CategoryItem[];
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Expenses', href: '/expenses' },
];

function formatCurrency(amount: number): string {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function titleCase(value: string): string {
    return value
        .split(/[\s_-]+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}

const NEW_CATEGORY = '__new__';

interface FormState {
    category: string;
    description: string;
    amount: string;
    date: string;
    vendor: string;
    invoice_ref: string;
    notes: string;
}

const emptyForm: FormState = {
    category: '',
    description: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    vendor: '',
    invoice_ref: '',
    notes: '',
};

export default function ExpensesIndex() {
    const { expenses } = usePage<Props>().props;

    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Expense | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm);
    const [addingCategory, setAddingCategory] = useState(false);
    const [newCategory, setNewCategory] = useState('');
    const [saving, setSaving] = useState(false);

    const [deleting, setDeleting] = useState<Expense | null>(null);

    // Distinct category names present in the data (display-cased).
    const categoryNames = useMemo(() => {
        const set = new Set<string>();
        expenses.forEach((e) => set.add(titleCase(e.category_name || e.category)));
        return Array.from(set).sort();
    }, [expenses]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        return expenses.filter((e) => {
            const matchesSearch =
                !term ||
                e.description.toLowerCase().includes(term) ||
                (e.vendor ?? '').toLowerCase().includes(term);
            const matchesCategory =
                categoryFilter === 'all' ||
                titleCase(e.category_name || e.category) === categoryFilter;
            return matchesSearch && matchesCategory;
        });
    }, [expenses, search, categoryFilter]);

    const totalFiltered = useMemo(
        () => filtered.reduce((sum, e) => sum + e.amount, 0),
        [filtered],
    );

    const thisMonth = useMemo(() => {
        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth();
        return filtered
            .filter((e) => {
                const d = new Date(e.date + 'T00:00:00');
                return d.getFullYear() === y && d.getMonth() === m;
            })
            .reduce((sum, e) => sum + e.amount, 0);
    }, [filtered]);

    const breakdown = useMemo(() => {
        const map = new Map<string, number>();
        filtered.forEach((e) => {
            const key = titleCase(e.category_name || e.category);
            map.set(key, (map.get(key) ?? 0) + e.amount);
        });
        return Array.from(map.entries())
            .map(([name, total]) => ({ name, total }))
            .sort((a, b) => b.total - a.total);
    }, [filtered]);

    // Category options for the form (data names + any newly added, deduped).
    const formCategoryOptions = categoryNames;

    useEffect(() => {
        if (!formOpen) return;
        if (editing) {
            setForm({
                category: titleCase(editing.category_name || editing.category),
                description: editing.description,
                amount: String(editing.amount),
                date: editing.date,
                vendor: editing.vendor ?? '',
                invoice_ref: editing.invoice_ref ?? '',
                notes: editing.notes ?? '',
            });
        } else {
            setForm(emptyForm);
        }
        setAddingCategory(false);
        setNewCategory('');
    }, [formOpen, editing]);

    const openAdd = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (expense: Expense) => {
        setEditing(expense);
        setFormOpen(true);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const category = addingCategory ? newCategory.trim() : form.category.trim();
        if (!category) return;

        const payload = {
            category,
            description: form.description,
            amount: Number(form.amount),
            date: form.date,
            vendor: form.vendor || null,
            invoice_ref: form.invoice_ref || null,
            notes: form.notes || null,
        };

        setSaving(true);
        const done = () => {
            setSaving(false);
            setFormOpen(false);
            setEditing(null);
        };
        if (editing) {
            router.patch(`/expenses/${editing.id}`, payload, {
                preserveScroll: true,
                onSuccess: done,
                onError: () => setSaving(false),
            });
        } else {
            router.post('/expenses', payload, {
                preserveScroll: true,
                onSuccess: done,
                onError: () => setSaving(false),
            });
        }
    };

    const confirmDelete = () => {
        if (!deleting) return;
        router.delete(`/expenses/${deleting.id}`, {
            preserveScroll: true,
            onSuccess: () => setDeleting(null),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Expenses" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">Expenses</h1>
                        <p className="text-sm text-muted-foreground">Track your business expenses</p>
                    </div>
                    <Button onClick={openAdd} className="bg-emerald-600 text-white hover:bg-emerald-700">
                        <Plus className="size-4" />
                        Add Expense
                    </Button>
                </div>

                {/* Summary cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <SummaryCard
                        label="Total Expenses (Filtered)"
                        value={formatCurrency(totalFiltered)}
                        icon={<DollarSign className="size-5 text-blue-500" />}
                    />
                    <SummaryCard
                        label="This Month"
                        value={formatCurrency(thisMonth)}
                        icon={<Calendar className="size-5 text-emerald-500" />}
                    />
                    <SummaryCard
                        label="Total Records (Filtered)"
                        value={String(filtered.length)}
                        icon={<Receipt className="size-5 text-purple-500" />}
                    />
                </div>

                {/* Breakdown */}
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Expense Breakdown (Filtered)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {breakdown.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No expenses to break down.</p>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {breakdown.map((b) => (
                                    <div
                                        key={b.name}
                                        className="flex items-center justify-between rounded-lg border px-4 py-2.5"
                                    >
                                        <span className="text-sm text-muted-foreground">{b.name}</span>
                                        <span className="font-semibold">{formatCurrency(b.total)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Filters */}
                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search expenses..."
                            className="ps-9"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Filter className="size-4 text-muted-foreground" />
                        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                            <SelectTrigger className="w-52">
                                <SelectValue placeholder="All Categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                {categoryNames.map((name) => (
                                    <SelectItem key={name} value={name}>
                                        {name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Table */}
                <Card className="overflow-hidden py-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40">
                                <TableHead>Date</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Vendor</TableHead>
                                <TableHead className="text-end">Amount</TableHead>
                                <TableHead className="text-end">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                                        No expenses found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filtered.map((expense) => (
                                    <TableRow key={expense.id}>
                                        <TableCell className="text-muted-foreground">{expense.date}</TableCell>
                                        <TableCell>
                                            <div className="font-medium">{expense.description}</div>
                                            {expense.invoice_ref && (
                                                <div className="text-xs text-muted-foreground">
                                                    Ref: {expense.invoice_ref}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary">
                                                {titleCase(expense.category_name || expense.category)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {expense.vendor || '—'}
                                        </TableCell>
                                        <TableCell className="text-end font-semibold">
                                            {formatCurrency(expense.amount)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    onClick={() => openEdit(expense)}
                                                >
                                                    <Pencil className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-red-600 hover:text-red-700"
                                                    onClick={() => setDeleting(expense)}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </Card>
            </div>

            {/* Add / Edit dialog */}
            <Dialog open={formOpen} onOpenChange={(o) => !o && setFormOpen(false)}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Expense' : 'Add New Expense'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Category *</Label>
                            {addingCategory ? (
                                <div className="flex gap-2">
                                    <Input
                                        value={newCategory}
                                        onChange={(e) => setNewCategory(e.target.value)}
                                        placeholder="New category name"
                                        autoFocus
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => {
                                            setAddingCategory(false);
                                            setNewCategory('');
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            ) : (
                                <Select
                                    value={form.category}
                                    onValueChange={(v) => {
                                        if (v === NEW_CATEGORY) {
                                            setAddingCategory(true);
                                        } else {
                                            setForm({ ...form, category: v });
                                        }
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {formCategoryOptions.map((name) => (
                                            <SelectItem key={name} value={name}>
                                                {name}
                                            </SelectItem>
                                        ))}
                                        <SelectItem value={NEW_CATEGORY}>+ New category…</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="exp-description">Description *</Label>
                            <Input
                                id="exp-description"
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="exp-amount">Amount ($) *</Label>
                                <Input
                                    id="exp-amount"
                                    type="number"
                                    min={1}
                                    value={form.amount}
                                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="exp-date">Date *</Label>
                                <Input
                                    id="exp-date"
                                    type="date"
                                    value={form.date}
                                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="exp-vendor">Vendor</Label>
                                <Input
                                    id="exp-vendor"
                                    value={form.vendor}
                                    onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="exp-ref">Invoice Ref</Label>
                                <Input
                                    id="exp-ref"
                                    value={form.invoice_ref}
                                    onChange={(e) => setForm({ ...form, invoice_ref: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="exp-notes">Notes</Label>
                            <Textarea
                                id="exp-notes"
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                rows={2}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                                disabled={saving}
                            >
                                {editing ? 'Save Changes' : 'Add Expense'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirm */}
            <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete expense?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently remove “{deleting?.description}”. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmDelete}
                            className="bg-red-600 text-white hover:bg-red-700"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    );
}

function SummaryCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
    return (
        <Card>
            <CardContent className="flex items-center justify-between p-5">
                <div>
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="mt-1 text-2xl font-bold">{value}</p>
                </div>
                <div className="flex size-11 items-center justify-center rounded-xl bg-muted">{icon}</div>
            </CardContent>
        </Card>
    );
}
