import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { Client, ClientFormData } from '../types';

interface ClientFormDialogProps {
    open: boolean;
    onClose: () => void;
    client?: Client | null;
}

function emptyForm(): ClientFormData {
    return {
        name: '',
        email: '',
        phone: '',
        contact_person: '',
        company: '',
        address: '',
        notes: '',
        is_major_account: false,
    };
}

export function ClientFormDialog({ open, onClose, client }: ClientFormDialogProps) {
    const isEditing = !!client;
    const [form, setForm] = useState<ClientFormData>(emptyForm());
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (client) {
            setForm({
                name: client.name ?? '',
                email: client.email ?? '',
                phone: client.phone ?? '',
                contact_person: client.contact_person ?? '',
                company: client.company ?? '',
                address: client.address ?? '',
                notes: client.notes ?? '',
                is_major_account: client.is_major_account ?? false,
            });
        } else {
            setForm(emptyForm());
        }
        setErrors({});
    }, [client, open]);

    const set = (key: keyof ClientFormData, value: string | boolean) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setSaving(false);
                toast.success(isEditing ? 'Client updated' : 'Client added');
                onClose();
            },
            onError: (errs: Record<string, string>) => {
                setSaving(false);
                setErrors(errs);
            },
        };

        if (isEditing && client) {
            router.put(`/clients/${client.id}`, form, options);
        } else {
            router.post('/clients', form, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Client' : 'Add New Client'}</DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? 'Update the client details below.'
                            : 'Enter the client details to add them to your directory.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="client-name" className="font-medium">
                            Name <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="client-name"
                            value={form.name}
                            onChange={(e) => set('name', e.target.value)}
                            placeholder="Client or company name"
                            className="h-10"
                            autoFocus
                        />
                        {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="client-email" className="font-medium">
                                Email <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="client-email"
                                type="email"
                                value={form.email}
                                onChange={(e) => set('email', e.target.value)}
                                placeholder="name@example.com"
                                className="h-10"
                            />
                            {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="client-phone" className="font-medium">
                                Phone
                            </Label>
                            <Input
                                id="client-phone"
                                value={form.phone}
                                onChange={(e) => set('phone', e.target.value)}
                                placeholder="(555) 555-5555"
                                className="h-10"
                            />
                            {errors.phone && <p className="text-xs text-red-500">{errors.phone}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="client-contact" className="font-medium">
                                Contact Person
                            </Label>
                            <Input
                                id="client-contact"
                                value={form.contact_person}
                                onChange={(e) => set('contact_person', e.target.value)}
                                placeholder="Primary contact"
                                className="h-10"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="client-company" className="font-medium">
                                Company
                            </Label>
                            <Input
                                id="client-company"
                                value={form.company}
                                onChange={(e) => set('company', e.target.value)}
                                placeholder="Company name"
                                className="h-10"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="client-address" className="font-medium">
                            Address
                        </Label>
                        <Textarea
                            id="client-address"
                            value={form.address}
                            onChange={(e) => set('address', e.target.value)}
                            rows={2}
                            placeholder="Street, city, postal code"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="client-notes" className="font-medium">
                            Notes
                        </Label>
                        <Textarea
                            id="client-notes"
                            value={form.notes}
                            onChange={(e) => set('notes', e.target.value)}
                            rows={2}
                            placeholder="Internal notes about this client"
                        />
                    </div>

                    <label className="flex items-start gap-3 rounded-lg border bg-muted/40 p-3">
                        <Checkbox
                            checked={form.is_major_account}
                            onCheckedChange={(checked) => set('is_major_account', checked === true)}
                            className="mt-0.5"
                        />
                        <span className="space-y-0.5">
                            <span className="block text-sm font-medium">Major account</span>
                            <span className="block text-xs text-muted-foreground">
                                Highlighted separately in the dashboard revenue breakdown.
                            </span>
                        </span>
                    </label>

                    <DialogFooter className="gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                            disabled={saving}
                        >
                            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Client'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
