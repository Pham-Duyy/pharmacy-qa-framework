/**
 * PassFailPieChart.jsx — Biểu đồ tròn Pass/Fail
 */
import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const COLORS = { Pass: '#22c55e', Fail: '#ef4444', Skip: '#f59e0b' };
const C_SURFACE = '#1e293b';
const C_BORDER = '#334155';

export function PassFailPieChart({ passed, failed, skipped = 0 }) {
    const data = [
        { name: 'Pass', value: passed },
        { name: 'Fail', value: failed },
        ...(skipped > 0 ? [{ name: 'Skip', value: skipped }] : []),
    ].filter(d => d.value > 0);

    if (data.length === 0) return null;

    return (
        <PieChart width={240} height={200}>
            <Pie
                data={data}
                cx={120} cy={90}
                innerRadius={55} outerRadius={85}
                paddingAngle={3}
                dataKey="value"
                strokeWidth={0}
            >
                {data.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name] || '#6b7280'} />
                ))}
            </Pie>
            <Tooltip
                contentStyle={{ background: C_SURFACE, border: `1px solid ${C_BORDER}`, borderRadius: 8, fontSize: 12 }}
            />
            <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
        </PieChart>
    );
}

/**
 * ResponseTimeChart.jsx — Bar chart thời gian phản hồi
 */
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip as RTooltip, ResponsiveContainer, Cell as RCell,
} from 'recharts';
import { getStatusColor, formatDuration } from '../utils/formatters';

export function ResponseTimeChart({ testCases }) {
    if (!testCases || testCases.length === 0) return null;

    const data = testCases.map(tc => ({
        id: tc.id,
        duration: tc.durationMs || 0,
        status: tc.status,
    }));

    return (
        <ResponsiveContainer width="100%" height={190}>
            <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="id" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} unit="ms" />
                <RTooltip
                    contentStyle={{ background: C_SURFACE, border: `1px solid ${C_BORDER}`, borderRadius: 8, fontSize: 12 }}
                    formatter={(v) => [formatDuration(v), 'Duration']}
                />
                <Bar dataKey="duration" radius={[4, 4, 0, 0]}>
                    {data.map((entry, i) => (
                        <RCell key={i} fill={getStatusColor(entry.status)} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}