import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { formatCurrency } from '@/modules/dashboard/format';

interface ChartRow {
    invoice_date: string | null;
    paid: number;
    balance: number;
}

// Validated categorical pair (dataviz): passes CVD + contrast in light & dark.
const PAID = '#059669'; // emerald-600
const OUTSTANDING = '#d97706'; // amber-600
const AXIS = '#94a3b8'; // slate-400 — readable on light & dark card surfaces

const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

function monthLabel(ym: string): string {
    if (ym === 'unknown') {
        return 'Undated';
    }

    const [y, m] = ym.split('-');

    return new Date(Number(y), Number(m) - 1, 1).toLocaleString('en-US', {
        month: 'short',
        year: '2-digit',
    });
}

export function ReportChart({ rows }: { rows: ChartRow[] }) {
    const map = new Map<string, { paid: number; outstanding: number }>();

    for (const r of rows) {
        const key = r.invoice_date ? r.invoice_date.slice(0, 7) : 'unknown';
        const entry = map.get(key) ?? { paid: 0, outstanding: 0 };
        entry.paid += r.paid;
        entry.outstanding += r.balance;
        map.set(key, entry);
    }

    const data = [...map.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([month, v]) => ({
            label: monthLabel(month),
            paid: v.paid,
            outstanding: v.outstanding,
        }));

    if (data.length === 0) {
        return null;
    }

    return (
        <div className="border-b p-4">
            <p className="text-sm font-semibold">Invoiced vs. Paid by month</p>
            <p className="mb-4 text-xs text-muted-foreground">
                Each bar is a month&apos;s total invoiced, split into paid and
                outstanding.
            </p>
            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={data}
                        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                        barCategoryGap="28%"
                    >
                        <CartesianGrid
                            vertical={false}
                            stroke={AXIS}
                            strokeOpacity={0.15}
                        />
                        <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: AXIS, fontSize: 12 }}
                        />
                        <YAxis
                            width={52}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: AXIS, fontSize: 12 }}
                            tickFormatter={(v: number) =>
                                `$${compact.format(v)}`
                            }
                        />
                        <Tooltip
                            cursor={{ fill: AXIS, fillOpacity: 0.08 }}
                            content={<ChartTooltip />}
                        />
                        <Legend
                            iconType="circle"
                            wrapperStyle={{ fontSize: 12 }}
                            formatter={(value) => (
                                <span className="text-muted-foreground">
                                    {value}
                                </span>
                            )}
                        />
                        <Bar
                            dataKey="paid"
                            name="Paid"
                            stackId="a"
                            fill={PAID}
                        />
                        <Bar
                            dataKey="outstanding"
                            name="Outstanding"
                            stackId="a"
                            fill={OUTSTANDING}
                            radius={[4, 4, 0, 0]}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

interface TooltipEntry {
    dataKey: string;
    value: number;
}

function ChartTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: TooltipEntry[];
    label?: string;
}) {
    if (!active || !payload?.length) {
        return null;
    }

    const paid = payload.find((p) => p.dataKey === 'paid')?.value ?? 0;
    const outstanding =
        payload.find((p) => p.dataKey === 'outstanding')?.value ?? 0;

    return (
        <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
            <p className="mb-1.5 font-medium text-popover-foreground">
                {label}
            </p>
            <TooltipRow color={PAID} label="Paid" value={paid} />
            <TooltipRow
                color={OUTSTANDING}
                label="Outstanding"
                value={outstanding}
            />
            <div className="mt-1.5 flex items-center justify-between gap-6 border-t pt-1.5 font-medium text-popover-foreground">
                <span>Total</span>
                <span>{formatCurrency(paid + outstanding)}</span>
            </div>
        </div>
    );
}

function TooltipRow({
    color,
    label,
    value,
}: {
    color: string;
    label: string;
    value: number;
}) {
    return (
        <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: color }}
                />{' '}
                {label}
            </span>
            <span className="text-popover-foreground">
                {formatCurrency(value)}
            </span>
        </div>
    );
}
