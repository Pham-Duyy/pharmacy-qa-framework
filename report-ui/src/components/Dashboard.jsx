/**
 * Dashboard.jsx — React Report Dashboard
 *
 * Đọc test-results.json và render toàn bộ báo cáo:
 *   - SummaryCards: tổng quan Pass/Fail/Duration
 *   - PassFailChart: biểu đồ Recharts
 *   - ResultTable: bảng chi tiết từng test case
 *   - AssertionPanel: chi tiết assertion khi click vào test case
 */

import { useState } from 'react';
import {
    PieChart, Pie, Cell, Tooltip, Legend,
    BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
} from 'recharts';
import { useTestResults } from '../hooks/useTestResults';
import {
    formatDuration, formatDateTime, getStatusColor, getPriorityLabel,
} from '../utils/formatters';

// ─── Color tokens ────────────────────────────────────────────────────────────
const C = {
    pass: '#22c55e',
    fail: '#ef4444',
    warn: '#f59e0b',
    neutral: '#6b7280',
    bg: '#0f172a',
    surface: '#1e293b',
    border: '#334155',
    text: '#f1f5f9',
    muted: '#94a3b8',
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function SummaryCard({ label, value, color, sub }) {
    return (
        <div style={{
            background: C.surface,
            border: `1px solid ${C.border}`,
            borderRadius: 12,
            padding: '20px 24px',
            borderTop: `3px solid ${color}`,
            minWidth: 140,
            flex: 1,
        }}>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {label}
            </div>
            <div style={{ fontSize: 36, fontWeight: 700, color, lineHeight: 1, marginBottom: 4 }}>
                {value}
            </div>
            {sub && <div style={{ fontSize: 12, color: C.muted }}>{sub}</div>}
        </div>
    );
}

function AssertionRow({ assertion, layer }) {
    const passed = assertion.passed;
    return (
        <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '8px 12px',
            borderRadius: 6,
            background: passed ? 'rgba(34,197,94,0.07)' : 'rgba(239,68,68,0.08)',
            borderLeft: `3px solid ${passed ? C.pass : C.fail}`,
            marginBottom: 4,
            fontSize: 13,
        }}>
            <span style={{ color: passed ? C.pass : C.fail, fontWeight: 700, minWidth: 16 }}>
                {passed ? '✓' : '✗'}
            </span>
            <div style={{ flex: 1 }}>
                <div style={{ color: C.text, marginBottom: 2 }}>
                    <span style={{
                        fontSize: 11, background: C.border, color: C.muted,
                        borderRadius: 4, padding: '1px 6px', marginRight: 8,
                    }}>
                        {layer}
                    </span>
                    [{assertion.id}] {assertion.description}
                </div>
                {!passed && assertion.failMessage && (
                    <div style={{ color: C.fail, fontSize: 12, marginTop: 2, fontFamily: 'monospace' }}>
                        ⚠ {assertion.failMessage}
                    </div>
                )}
                {assertion.actual !== undefined && (
                    <div style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>
                        actual: <code style={{ color: '#fbbf24' }}>{JSON.stringify(assertion.actual)}</code>
                        {' '}→ expected:{' '}
                        <code style={{ color: C.muted }}>{JSON.stringify(assertion.expected)}</code>
                    </div>
                )}
            </div>
        </div>
    );
}

function TestCaseRow({ tc, isSelected, onClick }) {
    const statusColor = getStatusColor(tc.status);
    const allAssertions = [
        ...(tc.httpAssertions || []),
        ...(tc.dbAssertions || []),
    ];
    const passCount = allAssertions.filter(a => a.passed).length;

    return (
        <tr
            onClick={onClick}
            style={{
                cursor: 'pointer',
                background: isSelected ? 'rgba(99,102,241,0.1)' : 'transparent',
                borderBottom: `1px solid ${C.border}`,
                transition: 'background 0.15s',
            }}
            onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
            onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
        >
            <td style={{ padding: '12px 16px', color: C.muted, fontSize: 12, fontFamily: 'monospace' }}>
                {tc.id}
            </td>
            <td style={{ padding: '12px 16px', color: C.text }}>
                <div>{tc.name}</div>
                {tc.gppRule && (
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{tc.gppRule}</div>
                )}
            </td>
            <td style={{ padding: '12px 16px' }}>
                <span style={{ fontSize: 12 }}>{getPriorityLabel(tc.priority)}</span>
            </td>
            <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                <span style={{
                    display: 'inline-block',
                    padding: '3px 12px',
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 700,
                    background: `${statusColor}22`,
                    color: statusColor,
                    border: `1px solid ${statusColor}55`,
                }}>
                    {tc.status}
                </span>
            </td>
            <td style={{ padding: '12px 16px', color: C.muted, fontSize: 13, textAlign: 'right' }}>
                {passCount}/{allAssertions.length}
            </td>
            <td style={{ padding: '12px 16px', color: C.muted, fontSize: 13, textAlign: 'right' }}>
                {formatDuration(tc.durationMs)}
            </td>
        </tr>
    );
}

function ConcurrencyPanel({ result }) {
    if (!result) return null;
    const passColor = result.passed ? C.pass : C.fail;
    return (
        <div style={{
            background: C.surface, border: `1px solid ${C.border}`,
            borderRadius: 12, padding: 20, marginBottom: 24,
            borderLeft: `4px solid ${passColor}`,
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 18 }}>⚡</span>
                <span style={{ color: C.text, fontWeight: 600, fontSize: 15 }}>Concurrency Test</span>
                <span style={{
                    fontSize: 12, padding: '2px 10px', borderRadius: 20,
                    background: `${passColor}22`, color: passColor, border: `1px solid ${passColor}44`,
                    fontWeight: 700,
                }}>
                    {result.passed ? 'PASSED' : 'RACE CONDITION DETECTED'}
                </span>
            </div>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>{result.description}</div>
            <div style={{ display: 'flex', gap: 24 }}>
                <div><span style={{ color: C.muted, fontSize: 12 }}>Tổng requests: </span>
                    <span style={{ color: C.text, fontWeight: 600 }}>{result.totalRequests}</span></div>
                <div><span style={{ color: C.muted, fontSize: 12 }}>Thành công: </span>
                    <span style={{ color: result.successCount > result.maxAllowed ? C.fail : C.pass, fontWeight: 600 }}>
                        {result.successCount}
                    </span>
                </div>
                <div><span style={{ color: C.muted, fontSize: 12 }}>Cho phép tối đa: </span>
                    <span style={{ color: C.text, fontWeight: 600 }}>{result.maxAllowed}</span></div>
            </div>
            {result.failMessage && (
                <div style={{ marginTop: 10, color: C.fail, fontSize: 13, fontWeight: 500 }}>
                    ⚠ {result.failMessage}
                </div>
            )}
            {result.statusBreakdown && (
                <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {Object.entries(result.statusBreakdown).map(([status, count]) => (
                        <span key={status} style={{
                            fontSize: 12, padding: '2px 10px', borderRadius: 20,
                            background: C.border, color: C.muted,
                        }}>
                            HTTP {status}: {count}×
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function Dashboard() {
    const { data, loading, error } = useTestResults();
    const [selectedTcId, setSelectedTcId] = useState(null);

    // ── Loading state ──────────────────────────────────────────────────────────
    if (loading) {
        return (
            <div style={{
                minHeight: '100vh', background: C.bg, display: 'flex',
                alignItems: 'center', justifyContent: 'center', color: C.muted,
                fontFamily: 'monospace',
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 32, marginBottom: 12 }}>⟳</div>
                    Đang tải kết quả test...
                </div>
            </div>
        );
    }

    // ── Error state ────────────────────────────────────────────────────────────
    if (error) {
        return (
            <div style={{
                minHeight: '100vh', background: C.bg, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
            }}>
                <div style={{
                    background: C.surface, border: `1px solid ${C.fail}44`,
                    borderRadius: 12, padding: 32, textAlign: 'center', maxWidth: 480,
                }}>
                    <div style={{ fontSize: 36, marginBottom: 12 }}>⚠</div>
                    <div style={{ color: C.fail, fontWeight: 600, marginBottom: 8 }}>
                        Không tải được test-results.json
                    </div>
                    <div style={{ color: C.muted, fontSize: 13 }}>{error}</div>
                    <div style={{ color: C.muted, fontSize: 12, marginTop: 12 }}>
                        Hãy chạy Node.js engine trước: <code style={{ color: '#fbbf24' }}>node run.js --scenario ...</code>
                    </div>
                </div>
            </div>
        );
    }

    if (!data) return null;

    const { summary, testCaseResults = [], concurrencyResult, startedAt, finishedAt, durationMs, scenarioId } = data;

    // Tìm TC đang được chọn
    const selectedTc = testCaseResults.find(tc => tc.id === selectedTcId);

    // Dữ liệu cho biểu đồ
    const pieData = [
        { name: 'Pass', value: summary.passed },
        { name: 'Fail', value: summary.failed },
    ];
    const barData = testCaseResults.map(tc => ({
        id: tc.id,
        duration: tc.durationMs,
        status: tc.status,
        fill: getStatusColor(tc.status),
    }));

    return (
        <div style={{
            minHeight: '100vh',
            background: C.bg,
            color: C.text,
            fontFamily: '"IBM Plex Sans", "Segoe UI", sans-serif',
            padding: '0 0 60px',
        }}>

            {/* ── Header ─────────────────────────────────────────────────── */}
            <div style={{
                background: C.surface,
                borderBottom: `1px solid ${C.border}`,
                padding: '20px 32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'sticky',
                top: 0,
                zIndex: 10,
            }}>
                <div>
                    <div style={{ fontSize: 11, color: C.muted, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 2 }}>
                        Pharmacy QA Framework
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: C.text }}>
                        💊 Test Report Dashboard
                    </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                    {scenarioId && (
                        <div style={{ fontSize: 13, color: C.muted }}>
                            Scenario: <span style={{ color: C.text, fontWeight: 600 }}>{scenarioId}</span>
                        </div>
                    )}
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                        {formatDateTime(startedAt)} → {formatDateTime(finishedAt)}
                    </div>
                </div>
            </div>

            <div style={{ padding: '28px 32px', maxWidth: 1400, margin: '0 auto' }}>

                {/* ── Summary Cards ───────────────────────────────────────────── */}
                <div style={{ display: 'flex', gap: 16, marginBottom: 28, flexWrap: 'wrap' }}>
                    <SummaryCard label="Tổng Test Cases" value={summary.total} color={C.neutral} sub="test cases" />
                    <SummaryCard label="Passed" value={summary.passed} color={C.pass} sub={`${summary.total ? Math.round(summary.passed / summary.total * 100) : 0}% pass rate`} />
                    <SummaryCard label="Failed" value={summary.failed} color={C.fail} sub={summary.failed > 0 ? 'cần xem xét' : 'tất cả OK'} />
                    <SummaryCard label="Thời gian chạy" value={formatDuration(durationMs)} color={C.warn} sub="tổng thời gian" />
                </div>

                {/* ── Charts Row ──────────────────────────────────────────────── */}
                <div style={{ display: 'flex', gap: 20, marginBottom: 28, flexWrap: 'wrap' }}>

                    {/* Pie Chart */}
                    <div style={{
                        background: C.surface, border: `1px solid ${C.border}`,
                        borderRadius: 12, padding: 20, flex: '0 0 280px',
                    }}>
                        <div style={{ fontWeight: 600, marginBottom: 16, color: C.muted, fontSize: 13 }}>
                            Pass / Fail Ratio
                        </div>
                        <PieChart width={240} height={180}>
                            <Pie data={pieData} cx={120} cy={80} innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                                <Cell fill={C.pass} />
                                <Cell fill={C.fail} />
                            </Pie>
                            <Tooltip
                                contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8 }}
                                labelStyle={{ color: C.text }}
                            />
                            <Legend wrapperStyle={{ color: C.muted, fontSize: 12 }} />
                        </PieChart>
                    </div>

                    {/* Bar Chart — Response Times */}
                    <div style={{
                        background: C.surface, border: `1px solid ${C.border}`,
                        borderRadius: 12, padding: 20, flex: 1, minWidth: 320,
                    }}>
                        <div style={{ fontWeight: 600, marginBottom: 16, color: C.muted, fontSize: 13 }}>
                            Response Time (ms) theo Test Case
                        </div>
                        <ResponsiveContainer width="100%" height={180}>
                            <BarChart data={barData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                                <XAxis dataKey="id" tick={{ fill: C.muted, fontSize: 11 }} />
                                <YAxis tick={{ fill: C.muted, fontSize: 11 }} />
                                <Tooltip
                                    contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8 }}
                                    formatter={(v) => [`${v}ms`, 'Duration']}
                                />
                                <Bar dataKey="duration" radius={[4, 4, 0, 0]}>
                                    {barData.map((entry, i) => (
                                        <Cell key={i} fill={entry.fill} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* ── Concurrency Result ───────────────────────────────────────── */}
                <ConcurrencyPanel result={concurrencyResult} />

                {/* ── Results Table ────────────────────────────────────────────── */}
                <div style={{
                    background: C.surface,
                    border: `1px solid ${C.border}`,
                    borderRadius: 12,
                    overflow: 'hidden',
                    marginBottom: 24,
                }}>
                    <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: 15 }}>Chi tiết Test Cases</span>
                        <span style={{ fontSize: 12, color: C.muted }}>Click vào dòng để xem assertion log</span>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                                    {['ID', 'Tên Test Case', 'Priority', 'Status', 'Assertions', 'Duration'].map(h => (
                                        <th key={h} style={{
                                            padding: '10px 16px', textAlign: h === 'Assertions' || h === 'Duration' ? 'right' : 'left',
                                            color: C.muted, fontSize: 12, fontWeight: 600,
                                            letterSpacing: '0.04em', textTransform: 'uppercase',
                                            borderBottom: `1px solid ${C.border}`,
                                        }}>
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {testCaseResults.map(tc => (
                                    <TestCaseRow
                                        key={tc.id}
                                        tc={tc}
                                        isSelected={tc.id === selectedTcId}
                                        onClick={() => setSelectedTcId(tc.id === selectedTcId ? null : tc.id)}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* ── Assertion Detail Panel ───────────────────────────────────── */}
                {selectedTc && (
                    <div style={{
                        background: C.surface, border: `1px solid ${C.border}`,
                        borderRadius: 12, padding: 24,
                        borderLeft: `4px solid ${getStatusColor(selectedTc.status)}`,
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                            <div>
                                <div style={{ fontSize: 11, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
                                    Assertion Log
                                </div>
                                <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>
                                    [{selectedTc.id}] {selectedTc.name}
                                </div>
                                {selectedTc.gppRule && (
                                    <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>📋 {selectedTc.gppRule}</div>
                                )}
                            </div>
                            <button
                                onClick={() => setSelectedTcId(null)}
                                style={{
                                    background: 'none', border: `1px solid ${C.border}`,
                                    color: C.muted, borderRadius: 6, padding: '4px 12px',
                                    cursor: 'pointer', fontSize: 12,
                                }}
                            >
                                Đóng ×
                            </button>
                        </div>

                        {/* Request info */}
                        {selectedTc.request && (
                            <div style={{
                                background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 12,
                                marginBottom: 16, fontFamily: 'monospace', fontSize: 12,
                            }}>
                                <span style={{ color: C.warn, fontWeight: 700 }}>{selectedTc.request.method}</span>{' '}
                                <span style={{ color: C.text }}>{selectedTc.request.endpoint}</span>{' '}
                                <span style={{ color: selectedTc.request.status >= 400 ? C.fail : C.pass }}>
                                    → {selectedTc.request.status}
                                </span>{' '}
                                <span style={{ color: C.muted }}>({formatDuration(selectedTc.request.durationMs)})</span>
                            </div>
                        )}

                        {/* HTTP Assertions */}
                        {selectedTc.httpAssertions?.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                                <div style={{ fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                    HTTP Assertions ({selectedTc.httpAssertions.filter(a => a.passed).length}/{selectedTc.httpAssertions.length} passed)
                                </div>
                                {selectedTc.httpAssertions.map(a => (
                                    <AssertionRow key={a.id} assertion={a} layer="HTTP" />
                                ))}
                            </div>
                        )}

                        {/* DB Assertions */}
                        {selectedTc.dbAssertions?.length > 0 && (
                            <div>
                                <div style={{ fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                    Database Assertions ({selectedTc.dbAssertions.filter(a => a.passed).length}/{selectedTc.dbAssertions.length} passed)
                                </div>
                                {selectedTc.dbAssertions.map(a => (
                                    <AssertionRow key={a.id} assertion={a} layer="DB" />
                                ))}

                                {/* Query Logs */}
                                {selectedTc.dbAssertions.some(a => a.queryLog) && (
                                    <details style={{ marginTop: 12 }}>
                                        <summary style={{ cursor: 'pointer', color: C.muted, fontSize: 12, userSelect: 'none' }}>
                                            🔍 Xem SQL Query Logs
                                        </summary>
                                        {selectedTc.dbAssertions.filter(a => a.queryLog).map(a => (
                                            <div key={a.id} style={{
                                                background: '#0d1117', borderRadius: 6, padding: '8px 12px',
                                                marginTop: 8, fontFamily: 'monospace', fontSize: 12,
                                            }}>
                                                <div style={{ color: C.muted, marginBottom: 4 }}>[{a.id}]</div>
                                                <div style={{ color: '#79c0ff' }}>{a.queryLog.sql}</div>
                                                <div style={{ color: '#ffa657', marginTop: 4 }}>
                                                    params: {JSON.stringify(a.queryLog.params)}
                                                </div>
                                            </div>
                                        ))}
                                    </details>
                                )}
                            </div>
                        )}

                        {/* Framework errors */}
                        {selectedTc.errors?.length > 0 && (
                            <div style={{ marginTop: 12, padding: 12, background: 'rgba(239,68,68,0.08)', borderRadius: 8 }}>
                                {selectedTc.errors.map((e, i) => (
                                    <div key={i} style={{ color: C.fail, fontSize: 13 }}>
                                        [{e.type}] {e.message}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}