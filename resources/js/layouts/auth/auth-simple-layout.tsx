import { usePage } from '@inertiajs/react';
import { Wrench } from 'lucide-react';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { logoUrl, name } = usePage<{
        logoUrl?: string | null;
        name?: string;
    }>().props;

    return (
        <div
            dir="ltr"
            className="relative flex min-h-svh items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f4030] via-[#12513c] to-[#092a1f] p-6"
        >
            {/* Soft radial glow behind the card */}
            <div
                className="pointer-events-none absolute inset-0"
                style={{
                    backgroundImage:
                        'radial-gradient(60% 50% at 50% 0%, rgba(16,185,129,0.18), transparent 70%)',
                }}
            />

            <div className="relative w-full max-w-md rounded-2xl border border-emerald-300/10 bg-[#0b2b20]/85 p-8 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-10">
                {/* Brand badge + heading */}
                <div className="flex flex-col items-center gap-3 text-center">
                    {logoUrl ? (
                        <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-white shadow-lg shadow-emerald-950/50 ring-1 ring-emerald-300/30">
                            <img
                                src={logoUrl}
                                alt={name || 'Logo'}
                                className="size-full object-contain p-1.5"
                            />
                        </div>
                    ) : (
                        <div className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-950/50 ring-1 ring-emerald-300/30">
                            <Wrench className="size-8 text-white" strokeWidth={2.5} />
                        </div>
                    )}
                    <h1 className="text-3xl font-bold tracking-tight text-white">
                        {title}
                    </h1>
                    <p className="text-sm text-emerald-100/70">{description}</p>
                </div>

                <div className="mt-8">{children}</div>
            </div>
        </div>
    );
}
