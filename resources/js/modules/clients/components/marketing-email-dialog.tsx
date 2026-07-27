import { useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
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
import type { Client } from '../types';

interface MarketingEmailDialogProps {
    open: boolean;
    onClose: () => void;
    clients: Client[];
}

export function MarketingEmailDialog({ open, onClose, clients }: MarketingEmailDialogProps) {
    const emailable = useMemo(() => clients.filter((c) => !!c.email), [clients]);

    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [mode, setMode] = useState<'all' | 'selected'>('all');
    const [selected, setSelected] = useState<number[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [sending, setSending] = useState(false);

    useEffect(() => {
        setSubject('');
        setBody('');
        setMode('all');
        setSelected([]);
        setErrors({});
    }, [open]);

    const toggle = (id: number) =>
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    const recipientCount = mode === 'all' ? emailable.length : selected.length;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSending(true);

        const payload =
            mode === 'selected' ? { subject, body, client_ids: selected } : { subject, body };

        router.post('/clients/marketing-email', payload, {
            preserveScroll: true,
            onSuccess: () => {
                setSending(false);
                toast.success(`Marketing email sent to ${recipientCount} client${recipientCount === 1 ? '' : 's'}`);
                onClose();
            },
            onError: (errs: Record<string, string>) => {
                setSending(false);
                setErrors(errs);
                if (errs.smtp) toast.error(errs.smtp);
                if (errs.client_ids) toast.error(errs.client_ids);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>Marketing Email</DialogTitle>
                    <DialogDescription>
                        Send a bulk message to all clients or a selected group.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="mkt-subject" className="font-medium">
                            Subject
                        </Label>
                        <Input
                            id="mkt-subject"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder="Email subject"
                            className="h-10"
                        />
                        {errors.subject && <p className="text-xs text-red-500">{errors.subject}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="mkt-body" className="font-medium">
                            Message
                        </Label>
                        <Textarea
                            id="mkt-body"
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            rows={4}
                            placeholder="Write your message..."
                        />
                        {errors.body && <p className="text-xs text-red-500">{errors.body}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label className="font-medium">Recipients</Label>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant={mode === 'all' ? 'default' : 'outline'}
                                size="sm"
                                className={mode === 'all' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : ''}
                                onClick={() => setMode('all')}
                            >
                                All clients ({emailable.length})
                            </Button>
                            <Button
                                type="button"
                                variant={mode === 'selected' ? 'default' : 'outline'}
                                size="sm"
                                className={mode === 'selected' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : ''}
                                onClick={() => setMode('selected')}
                            >
                                Selected ({selected.length})
                            </Button>
                        </div>
                    </div>

                    {mode === 'selected' && (
                        <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border">
                            {emailable.length === 0 ? (
                                <p className="p-3 text-sm text-muted-foreground">
                                    No clients have an email address.
                                </p>
                            ) : (
                                emailable.map((c) => (
                                    <label
                                        key={c.id}
                                        className="flex cursor-pointer items-center gap-3 border-b px-3 py-2 last:border-b-0 hover:bg-muted/50"
                                    >
                                        <Checkbox
                                            checked={selected.includes(c.id)}
                                            onCheckedChange={() => toggle(c.id)}
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium">{c.name}</span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                {c.email}
                                            </span>
                                        </span>
                                    </label>
                                ))
                            )}
                        </div>
                    )}

                    {errors.client_ids && <p className="text-xs text-red-500">{errors.client_ids}</p>}

                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                            disabled={sending || recipientCount === 0}
                        >
                            <Send className="size-4" />
                            {sending ? 'Sending...' : `Send to ${recipientCount}`}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
