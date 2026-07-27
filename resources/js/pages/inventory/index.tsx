import { useState, useMemo, useEffect, FormEvent } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { Plus, Search, Filter, Package, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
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

interface Part {
    id: number;
    name: string;
    description: string | null;
    category_id: number | null;
    category_name: string | null;
    quantity: number;
    min_quantity: number;
    price: number;
    supplier_id: number | null;
    supplier_name: string | null;
    location: string | null;
    notes: string | null;
    low_stock: boolean;
}

interface Option {
    id: number;
    name: string;
}

interface Props extends Record<string, unknown> {
    items: Part[];
    categories: Option[];
    suppliers: Option[];
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Inventory', href: '/inventory' },
];

function formatCurrency(amount: number): string {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const NEW_CATEGORY = '__new__';
const NO_SUPPLIER = '__none__';

interface FormState {
    name: string;
    description: string;
    category: string;
    quantity: string;
    min_quantity: string;
    price: string;
    supplier_id: string;
    location: string;
    notes: string;
}

const emptyForm: FormState = {
    name: '',
    description: '',
    category: '',
    quantity: '',
    min_quantity: '',
    price: '',
    supplier_id: NO_SUPPLIER,
    location: '',
    notes: '',
};

export default function InventoryIndex() {
    const { items, categories, suppliers } = usePage<Props>().props;

    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Part | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm);
    const [addingCategory, setAddingCategory] = useState(false);
    const [newCategory, setNewCategory] = useState('');
    const [saving, setSaving] = useState(false);

    const [deleting, setDeleting] = useState<Part | null>(null);

    // Category options: known categories + any already assigned to items.
    const categoryOptions = useMemo(() => {
        const set = new Set<string>();
        categories.forEach((c) => set.add(c.name));
        items.forEach((i) => i.category_name && set.add(i.category_name));
        return Array.from(set).sort();
    }, [categories, items]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        return items.filter((i) => {
            const matchesSearch =
                !term ||
                i.name.toLowerCase().includes(term) ||
                (i.description ?? '').toLowerCase().includes(term);
            const matchesCategory =
                categoryFilter === 'all' || i.category_name === categoryFilter;
            return matchesSearch && matchesCategory;
        });
    }, [items, search, categoryFilter]);

    useEffect(() => {
        if (!formOpen) return;
        if (editing) {
            setForm({
                name: editing.name,
                description: editing.description ?? '',
                category: editing.category_name ?? '',
                quantity: String(editing.quantity),
                min_quantity: String(editing.min_quantity),
                price: String(editing.price),
                supplier_id: editing.supplier_id ? String(editing.supplier_id) : NO_SUPPLIER,
                location: editing.location ?? '',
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

    const openEdit = (part: Part) => {
        setEditing(part);
        setFormOpen(true);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const category = addingCategory ? newCategory.trim() : form.category.trim();
        if (!category || !form.name.trim()) return;

        const payload = {
            name: form.name.trim(),
            description: form.description || null,
            category,
            quantity: form.quantity === '' ? 0 : Number(form.quantity),
            min_quantity: form.min_quantity === '' ? 0 : Number(form.min_quantity),
            price: form.price === '' ? 0 : Number(form.price),
            supplier_id: form.supplier_id === NO_SUPPLIER ? null : Number(form.supplier_id),
            location: form.location || null,
            notes: form.notes || null,
        };

        setSaving(true);
        const done = () => {
            setSaving(false);
            setFormOpen(false);
            setEditing(null);
        };
        if (editing) {
            router.patch(`/inventory/items/${editing.id}`, payload, {
                preserveScroll: true,
                onSuccess: done,
                onError: () => setSaving(false),
            });
        } else {
            router.post('/inventory/items', payload, {
                preserveScroll: true,
                onSuccess: done,
                onError: () => setSaving(false),
            });
        }
    };

    const confirmDelete = () => {
        if (!deleting) return;
        router.delete(`/inventory/items/${deleting.id}`, {
            preserveScroll: true,
            onSuccess: () => setDeleting(null),
        });
    };

    const hasItems = items.length > 0;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Inventory" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">Inventory</h1>
                        <p className="text-sm text-muted-foreground">Track your parts and supplies</p>
                    </div>
                    <Button onClick={openAdd} className="bg-emerald-600 text-white hover:bg-emerald-700">
                        <Plus className="size-4" />
                        Add Item
                    </Button>
                </div>

                {/* Filters */}
                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search inventory..."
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
                                {categoryOptions.map((name) => (
                                    <SelectItem key={name} value={name}>
                                        {name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* List / empty state */}
                {!hasItems ? (
                    <Card className="flex flex-col items-center justify-center gap-3 py-20 text-center">
                        <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                            <Package className="size-7 text-muted-foreground" />
                        </div>
                        <div>
                            <p className="font-semibold">No inventory items found</p>
                            <p className="text-sm text-muted-foreground">
                                Add your first inventory item to get started
                            </p>
                        </div>
                        <Button onClick={openAdd} className="bg-emerald-600 text-white hover:bg-emerald-700">
                            <Plus className="size-4" />
                            Add Item
                        </Button>
                    </Card>
                ) : filtered.length === 0 ? (
                    <Card className="py-16 text-center text-muted-foreground">
                        No items match your filters.
                    </Card>
                ) : (
                    <Card className="overflow-hidden py-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/40">
                                    <TableHead>Name</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead className="text-end">Quantity</TableHead>
                                    <TableHead className="text-end">Price</TableHead>
                                    <TableHead>Supplier</TableHead>
                                    <TableHead>Location</TableHead>
                                    <TableHead className="text-end">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filtered.map((part) => (
                                    <TableRow key={part.id}>
                                        <TableCell>
                                            <div className="font-medium">{part.name}</div>
                                            {part.description && (
                                                <div className="max-w-xs truncate text-xs text-muted-foreground">
                                                    {part.description}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {part.category_name ? (
                                                <Badge variant="secondary">{part.category_name}</Badge>
                                            ) : (
                                                <span className="text-muted-foreground">—</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-end">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <span className="font-medium">{part.quantity}</span>
                                                {part.low_stock && (
                                                    <Badge
                                                        variant="outline"
                                                        className="gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400"
                                                    >
                                                        <AlertTriangle className="size-3" />
                                                        Low
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                min {part.min_quantity}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-end font-medium">
                                            {formatCurrency(part.price)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {part.supplier_name || '—'}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {part.location || '—'}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    onClick={() => openEdit(part)}
                                                >
                                                    <Pencil className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-red-600 hover:text-red-700"
                                                    onClick={() => setDeleting(part)}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                )}
            </div>

            {/* Add / Edit dialog */}
            <Dialog open={formOpen} onOpenChange={(o) => !o && setFormOpen(false)}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editing ? 'Edit Item' : 'Add New Item'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="inv-name">Name *</Label>
                            <Input
                                id="inv-name"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="inv-description">Description</Label>
                            <Input
                                id="inv-description"
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                            />
                        </div>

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
                                        {categoryOptions.map((name) => (
                                            <SelectItem key={name} value={name}>
                                                {name}
                                            </SelectItem>
                                        ))}
                                        <SelectItem value={NEW_CATEGORY}>+ New category…</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="inv-qty">Quantity</Label>
                                <Input
                                    id="inv-qty"
                                    type="number"
                                    min={0}
                                    value={form.quantity}
                                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="inv-min">Min Quantity</Label>
                                <Input
                                    id="inv-min"
                                    type="number"
                                    min={0}
                                    value={form.min_quantity}
                                    onChange={(e) => setForm({ ...form, min_quantity: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="inv-price">Price ($)</Label>
                                <Input
                                    id="inv-price"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={form.price}
                                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Supplier</Label>
                                <Select
                                    value={form.supplier_id}
                                    onValueChange={(v) => setForm({ ...form, supplier_id: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="None" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={NO_SUPPLIER}>None</SelectItem>
                                        {suppliers.map((s) => (
                                            <SelectItem key={s.id} value={String(s.id)}>
                                                {s.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="inv-location">Location</Label>
                                <Input
                                    id="inv-location"
                                    value={form.location}
                                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="inv-notes">Notes</Label>
                            <Textarea
                                id="inv-notes"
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
                                {editing ? 'Save Changes' : 'Add Item'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirm */}
            <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete item?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently remove “{deleting?.name}”. This action cannot be undone.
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
