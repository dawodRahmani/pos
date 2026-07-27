import { Mail, MapPin, Pencil, Phone, Star, Trash2 } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import type { Client } from '../types';

interface ClientCardProps {
    client: Client;
    onEdit: (client: Client) => void;
    onDelete: (client: Client) => void;
    onSendEmail: (client: Client) => void;
}

function initial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || '?';
}

export function ClientCard({ client, onEdit, onDelete, onSendEmail }: ClientCardProps) {
    return (
        <div className="flex flex-col rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-11 shrink-0">
                        <AvatarFallback className="bg-emerald-600 text-base font-semibold text-white">
                            {initial(client.name)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <h3 className="truncate font-semibold leading-tight">{client.name}</h3>
                            {client.is_major_account && (
                                <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Major account" />
                            )}
                        </div>
                        {(client.contact_person || client.company) && (
                            <p className="truncate text-xs text-muted-foreground">
                                {client.contact_person || client.company}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-foreground"
                        onClick={() => onEdit(client)}
                        title="Edit"
                    >
                        <Pencil className="size-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-red-600"
                        onClick={() => onDelete(client)}
                        title="Delete"
                    >
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            </div>

            <div className="mt-4 space-y-2 text-sm">
                {client.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="size-4 shrink-0" />
                        <span className="truncate">{client.email}</span>
                    </div>
                )}
                {client.phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="size-4 shrink-0" />
                        <span className="truncate">{client.phone}</span>
                    </div>
                )}
                {client.address && (
                    <div className="flex items-start gap-2 text-muted-foreground">
                        <MapPin className="size-4 shrink-0 translate-y-0.5" />
                        <span className="line-clamp-2">{client.address}</span>
                    </div>
                )}
            </div>

            <Button
                className="mt-4 w-full bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={() => onSendEmail(client)}
            >
                <Mail className="size-4" />
                Send Email
            </Button>
        </div>
    );
}
