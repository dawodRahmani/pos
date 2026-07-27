import { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { toast } from 'sonner';
import { Mail, Plus, Search, Users } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { BreadcrumbItem } from '@/types';
import { ClientCard } from '@/modules/clients/components/client-card';
import { ClientFormDialog } from '@/modules/clients/components/client-form-dialog';
import { DeleteClientDialog } from '@/modules/clients/components/delete-client-dialog';
import { SendEmailDialog } from '@/modules/clients/components/send-email-dialog';
import { MarketingEmailDialog } from '@/modules/clients/components/marketing-email-dialog';
import type { Client } from '@/modules/clients/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Clients', href: '/clients' },
];

interface Props extends Record<string, unknown> {
    clients: Client[];
}

export default function ClientsIndex() {
    const { clients } = usePage<Props>().props;

    const [search, setSearch] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Client | null>(null);
    const [deleting, setDeleting] = useState<Client | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [emailClient, setEmailClient] = useState<Client | null>(null);
    const [emailOpen, setEmailOpen] = useState(false);
    const [marketingOpen, setMarketingOpen] = useState(false);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return clients;
        return clients.filter((c) =>
            [c.name, c.contact_person, c.company, c.email, c.phone, c.address]
                .filter(Boolean)
                .some((field) => field!.toLowerCase().includes(q)),
        );
    }, [clients, search]);

    const openAdd = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (client: Client) => {
        setEditing(client);
        setFormOpen(true);
    };

    const openDelete = (client: Client) => {
        setDeleting(client);
        setDeleteOpen(true);
    };

    const confirmDelete = () => {
        if (!deleting) return;
        router.delete(`/clients/${deleting.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Client deleted');
                setDeleteOpen(false);
                setDeleting(null);
            },
        });
    };

    const openSendEmail = (client: Client) => {
        setEmailClient(client);
        setEmailOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Clients" />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
                            <Users className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Clients</h1>
                            <p className="text-sm text-muted-foreground">Manage your client relationships</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" onClick={() => setMarketingOpen(true)}>
                            <Mail className="size-4" />
                            Marketing Email
                        </Button>
                        <Button className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={openAdd}>
                            <Plus className="size-4" />
                            Add Client
                        </Button>
                    </div>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search clients..."
                        className="h-11 ps-10"
                    />
                </div>

                {/* Grid / empty state */}
                {filtered.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
                        <div className="flex size-14 items-center justify-center rounded-full bg-muted">
                            <Users className="size-7 text-muted-foreground" />
                        </div>
                        <h3 className="mt-4 font-semibold">
                            {clients.length === 0 ? 'No clients yet' : 'No matching clients'}
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                            {clients.length === 0
                                ? 'Add your first client to start building invoices and sending emails.'
                                : 'Try a different search term.'}
                        </p>
                        {clients.length === 0 && (
                            <Button className="mt-4 bg-emerald-600 text-white hover:bg-emerald-700" onClick={openAdd}>
                                <Plus className="size-4" />
                                Add Client
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {filtered.map((client) => (
                            <ClientCard
                                key={client.id}
                                client={client}
                                onEdit={openEdit}
                                onDelete={openDelete}
                                onSendEmail={openSendEmail}
                            />
                        ))}
                    </div>
                )}
            </div>

            <ClientFormDialog open={formOpen} onClose={() => setFormOpen(false)} client={editing} />
            <DeleteClientDialog
                open={deleteOpen}
                onClose={() => setDeleteOpen(false)}
                onConfirm={confirmDelete}
                client={deleting}
            />
            <SendEmailDialog open={emailOpen} onClose={() => setEmailOpen(false)} client={emailClient} />
            <MarketingEmailDialog
                open={marketingOpen}
                onClose={() => setMarketingOpen(false)}
                clients={clients}
            />
        </AppLayout>
    );
}
