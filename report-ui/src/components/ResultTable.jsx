/**
 * ResultTable.jsx — Bảng chi tiết kết quả từng test case
 */

import { getStatusColor, formatDuration, getPriorityLabel } from '../utils/formatters';

export default function ResultTable({ testCases, selectedId, onSelect }) {
    if (!testCases || testCases.length === 0) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                Chưa có kết quả test.
            </div>
        );
    }

    const C = { border: '#334155', text: '#f1f5f9', muted: '#94a3b8' };

    const HEADERS = [
        { label: 'ID', align: 'left' },
        { label: 'Tên Test Case', align: 'left' },
        { label: 'Priority', align: 'left' },
        { label: 'Status', align: 'center' },
        { label: 'HTTP', align: 'center' },
        { label: 'DB', align: 'center' },
        { label: 'Duration', align: 'right' },
    ];

    return (
        <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                        {HEADERS.map(h => (
                            <th key={h.label} style={{
                                padding: '10px 16px',
                                textAlign: h.align,
                                color: C.muted,
                                fontSize: 11,
                                fontWeight: 600,
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase',
                                borderBottom: `1px solid ${C.border}`,
                                whiteSpace: 'nowrap',
                            }}>
                                {h.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {testCases.map(tc => {
                        const isSelected = tc.id === selectedId;
                        const statusColor = getStatusColor(tc.status);
                        const httpPass = tc.httpAssertions?.filter(a => a.passed).length || 0;
                        const httpTotal = tc.httpAssertions?.length || 0;
                        const dbPass = tc.dbAssertions?.filter(a => a.passed).length || 0;
                        const dbTotal = tc.dbAssertions?.length || 0;

                        return (
                            <tr
                                key={tc.id}
                                onClick={() => onSelect(tc.id === selectedId ? null : tc.id)}
                                style={{
                                    cursor: 'pointer',
                                    background: isSelected ? 'rgba(99,102,241,0.1)' : 'transparent',
                                    borderBottom: `1px solid ${C.border}`,
                                    transition: 'background 0.12s',
                                    outline: isSelected ? '1px solid rgba(99,102,241,0.4)' : 'none',
                                }}
                                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                            >
                                {/* ID */}
                                <td style={{ padding: '12px 16px', color: C.muted, fontSize: 11, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                                    {tc.id}
                                </td>

                                {/* Name + GPP rule */}
                                <td style={{ padding: '12px 16px', color: C.text, maxWidth: 280 }}>
                                    <div style={{ fontWeight: 500, fontSize: 13 }}>{tc.name}</div>
                                    {tc.gppRule && (
                                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                                            📋 {tc.gppRule}
                                        </div>
                                    )}
                                </td>

                                {/* Priority */}
                                <td style={{ padding: '12px 16px', fontSize: 12, whiteSpace: 'nowrap' }}>
                                    {getPriorityLabel(tc.priority)}
                                </td>

                                {/* Status badge */}
                                <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    <span style={{
                                        display: 'inline-block',
                                        padding: '3px 14px',
                                        borderRadius: 20,
                                        fontSize: 11,
                                        fontWeight: 700,
                                        letterSpacing: '0.05em',
                                        background: `${statusColor}22`,
                                        color: statusColor,
                                        border: `1px solid ${statusColor}55`,
                                    }}>
                                        {tc.status}
                                    </span>
                                </td>

                                {/* HTTP assertions count */}
                                <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    <AssertBadge pass={httpPass} total={httpTotal} />
                                </td>

                                {/* DB assertions count */}
                                <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    <AssertBadge pass={dbPass} total={dbTotal} />
                                </td>

                                {/* Duration */}
                                <td style={{ padding: '12px 16px', color: C.muted, fontSize: 12, textAlign: 'right', whiteSpace: 'nowrap' }}>
                                    {formatDuration(tc.durationMs)}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function AssertBadge({ pass, total }) {
    if (total === 0) return <span style={{ color: '#64748b', fontSize: 12 }}>—</span>;
    const allPass = pass === total;
    return (
        <span style={{
            fontSize: 12,
            fontWeight: 600,
            color: allPass ? '#22c55e' : '#ef4444',
        }}>
            {pass}/{total}
        </span>
    );
}