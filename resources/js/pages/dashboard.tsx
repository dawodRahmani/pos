import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    Boxes,
    Building2,
    CheckCircle2,
    Eye,
    FileText,
    Package,
    Plus,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency, MONTHS } from '@/modules/dashboard/format';
import type { BreadcrumbItem } from '@/types';

type RangeKey = 'all-time' | 'this-month' | 'custom';

interface MajorAccount {
    id: number;
    name: string;
    revenue: number;
}

interface DashboardProps {
    filters: { range: RangeKey; month: number; year: number };
    stats: {
        totalInvoices: number;
        totalRevenue: number;
        paidRevenue: number;
        pendingPayments: number;
        overdueInvoices: number;
        totalClients: number;
        inventoryItems: number;
    };
    breakdown: { majorAccounts: MajorAccount[]; otherRevenue: number };
    yearOptions: number[];
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

const RANGE_TABS: { key: RangeKey; label: string }[] = [
    { key: 'all-time', label: 'All-Time' },
    { key: 'this-month', label: 'This Month' },
    { key: 'custom', label: 'Custom' },
];

export default function Dashboard({ filters, stats, breakdown, yearOptions }: DashboardProps) {
    const [selectedMajor, setSelectedMajor] = useState<string>(
        breakdown.majorAccounts[0]?.id?.toString() ?? '',
    );

    function applyFilter(next: Partial<{ range: RangeKey; month: number; year: number }>) {
        const range = next.range ?? filters.range;
        const params: Record<string, string | number> = { range };
        if (range === 'custom') {
            params.month = next.month ?? filters.month;
            params.year = next.year ?? filters.year;
        }
        router.get('/dashboard', params, { preserveScroll: true, preserveState: false });
    }

    const activeMajor =
        breakdown.majorAccounts.find((m) => m.id.toString() === selectedMajor) ??
        breakdown.majorAccounts[0] ??
        null;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                        <p className="text-sm text-muted-foreground">Repair Shop overview</p>
                    </div>
                    <Link
                        href="/invoices/create"
                        className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                    >
                        <Plus className="size-4" /> Create Invoice
                    </Link>
                </div>

                {/* Time filter */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex rounded-lg border bg-muted/40 p-1">
                        {RANGE_TABS.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => applyFilter({ range: tab.key })}
                                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                                    filters.range === tab.key
                                        ? 'bg-background text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {filters.range === 'custom' && (
                        <div className="flex items-center gap-2">
                            <Select
                                value={String(filters.month)}
                                onValueChange={(v) => applyFilter({ range: 'custom', month: Number(v) })}
                            >
                                <SelectTrigger className="w-36">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {MONTHS.map((m, i) => (
                                        <SelectItem key={m} value={String(i + 1)}>
                                            {m}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={String(filters.year)}
                                onValueChange={(v) => applyFilter({ range: 'custom', year: Number(v) })}
                            >
                                <SelectTrigger className="w-28">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {yearOptions.map((y) => (
                                        <SelectItem key={y} value={String(y)}>
                                            {y}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>

                {/* KPI cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border bg-card p-4 shadow-sm sm:col-span-2 lg:col-span-2 lg:row-span-1">
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                            <Kpi icon={<FileText className="size-4 text-sky-500" />} label="Total Invoices" value={String(stats.totalInvoices)} />
                            <Kpi icon={<Wallet className="size-4 text-emerald-500" />} label="Total Revenue" value={formatCurrency(stats.totalRevenue)} />
                            <Kpi icon={<CheckCircle2 className="size-4 text-emerald-500" />} label="Paid Revenue" value={formatCurrency(stats.paidRevenue)} />
                            <Kpi icon={<TrendingUp className="size-4 text-amber-500" />} label="Pending Payments" value={formatCurrency(stats.pendingPayments)} />
                        </div>
                    </div>
                    <StatCard icon={<AlertCircle className="size-5 text-red-500" />} label="Overdue Invoices" value={String(stats.overdueInvoices)} />
                    <StatCard icon={<Users className="size-5 text-indigo-500" />} label="Total Clients" value={String(stats.totalClients)} />
                    <StatCard icon={<Package className="size-5 text-purple-500" />} label="Inventory Items" value={String(stats.inventoryItems)} />
                </div>

                {/* Revenue breakdown */}
                <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="flex items-center gap-2 text-lg font-semibold">
                            <TrendingUp className="size-5 text-emerald-500" /> Revenue Breakdown
                        </h2>
                        {breakdown.majorAccounts.length > 0 && (
                            <Select value={selectedMajor} onValueChange={setSelectedMajor}>
                                <SelectTrigger className="w-64">
                                    <SelectValue placeholder="Breakdown View" />
                                </SelectTrigger>
                                <SelectContent>
                                    {breakdown.majorAccounts.map((m) => (
                                        <SelectItem key={m.id} value={m.id.toString()}>
                                            {m.name} + Others
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border bg-card p-6 shadow-sm">
                            <div className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                <Building2 className="size-4" /> Major Account
                            </div>
                            <p className="text-xl font-bold">{activeMajor?.name ?? 'No major account'}</p>
                            <p className="mt-4 text-xs font-medium text-emerald-500">Total Revenue</p>
                            <p className="text-4xl font-bold">{formatCurrency(activeMajor?.revenue ?? 0)}</p>
                        </div>
                        <div className="rounded-xl border bg-card p-6 shadow-sm">
                            <div className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                <Users className="size-4" /> Other Accounts
                            </div>
                            <p className="text-xl font-bold">All Other Clients</p>
                            <p className="mt-4 text-xs font-medium text-emerald-500">Total Revenue</p>
                            <p className="text-4xl font-bold">{formatCurrency(breakdown.otherRevenue)}</p>
                        </div>
                    </div>
                </div>

                {/* Quick actions */}
                <div>
                    <h2 className="mb-3 text-lg font-semibold">Quick Actions</h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <QuickAction href="/invoices/create" icon={<Plus className="size-5" />} color="bg-emerald-500" title="Create Invoice" subtitle="Generate a new invoice for your clients" />
                        <QuickAction href="/invoices" icon={<Eye className="size-5" />} color="bg-sky-500" title="View Invoices" subtitle="Manage all your invoices" />
                        <QuickAction href="/clients" icon={<Users className="size-5" />} color="bg-purple-500" title="Manage Clients" subtitle="Add or edit client information" />
                        <QuickAction href="/inventory" icon={<Boxes className="size-5" />} color="bg-orange-500" title="Track Inventory" subtitle="Monitor your parts and supplies" />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

function Kpi({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {icon}
                <span>{label}</span>
            </div>
            <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
    );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm">
            <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-2xl font-bold">{value}</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-2">{icon}</div>
        </div>
    );
}

function QuickAction({
    href,
    icon,
    color,
    title,
    subtitle,
}: {
    href: string;
    icon: React.ReactNode;
    color: string;
    title: string;
    subtitle: string;
}) {
    return (
        <Link
            href={href}
            className="group rounded-xl border bg-card p-5 shadow-sm transition-colors hover:bg-accent"
        >
            <div className={`inline-flex rounded-lg ${color} p-2 text-white`}>{icon}</div>
            <p className="mt-3 font-semibold">{title}</p>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
        </Link>
    );
}
