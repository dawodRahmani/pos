import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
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

interface SendEmailDialogProps {
    open: boolean;
    onClose: () => void;
    client: Client | null;
}

export function SendEmailDialog({ open, onClose, client }: SendEmailDialogProps) {
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [sending, setSending] = useState(false);

    useEffect(() => {
        setSubject('');
        setBody('');
        setErrors({});
    }, [client, open]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!client) return;
        setSending(true);

        router.post(
            `/clients/${client.id}/email`,
            { subject, body },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSending(false);
                    toast.success(`Email sent to ${client.name}`);
                    onClose();
                },
                onError: (errs: Record<string, string>) => {
                    setSending(false);
                    setErrors(errs);
                    if (errs.smtp) toast.error(errs.smtp);
                    if (errs.email) toast.error(errs.email);
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle>Send Email</DialogTitle>
                    <DialogDescription>
                        Send a message to{' '}
                        <span className="font-medium text-foreground">{client?.name}</span>
                        {client?.email ? ` (${client.email})` : ''}.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email-subject" className="font-medium">
                            Subject
                        </Label>
                        <Input
                            id="email-subject"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder="Email subject"
                            className="h-10"
                            autoFocus
                        />
                        {errors.subject && <p className="text-xs text-red-500">{errors.subject}</p>}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="email-body" className="font-medium">
                            Message
                        </Label>
                        <Textarea
                            id="email-body"
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            rows={6}
                            placeholder="Write your message..."
                        />
                        {errors.body && <p className="text-xs text-red-500">{errors.body}</p>}
                    </div>

                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                            disabled={sending}
                        >
                            <Mail className="size-4" />
                            {sending ? 'Sending...' : 'Send Email'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
