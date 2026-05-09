/**
 * ErrorLogPanel.jsx — Panel chi tiết assertion khi click vào test case
 */

import { getStatusColor, formatDuration } from '../utils/formatters';

export default function ErrorLogPanel({ testCase, onClose }) {
    if (!testCase) return null;

    const C = {
        surface: '#1e293b', border: '#334155',
        text: '#f1f5f9', muted: '#94a3b8',
        pass: '#22c55e', fail: '#ef4444', warn: '#f59e0b',
    };

    const statusColor = getStatusColor(testCase.status);
    const allHttpFails = testCase.httpAssertions?.filter(a => !a.passed) || [];
    const allDbFails = testCase.dbAssertions?.filter(a => !a.passed) || [];
    const hasFails = allHttpFails.length > 0 || allDbFails.length > 0;

    return (
        <div style={{
            background: C.surface,
            border: `1px solid ${C.border}`,
            borderRadius: 12,
            padding: 24,
            borderLeft: `4px solid ${statusColor}`,
            marginTop: 0,
        }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                <div>
                    <div style={{ fontSize: 11, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>
                        Assertion Detail Log
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>
                        [{testCase.id}] {testCase.name}
                    </div>
                    {testCase.gppRule && (
                        <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
                            📋 {testCase.gppRule}
                        </div>
                    )}
                </div>
                <button onClick={onClose} style={{
                    background: 'none', border: `1px solid ${C.border}`,
                    color: C.muted, borderRadius: 6, padding: '5px 14px',
                    cursor: 'pointer', fontSize: 12, flexShrink: 0,
                }}>
                    Đóng ×
                </button>
            </div>

            {/* Request summary */}
            {testCase.request && (
                <div style={{
                    background: 'rgba(0,0,0,0.3)', borderRadius: 8,
                    padding: '10px 14px', marginBottom: 18,
                    fontFamily: 'monospace', fontSize: 12, display: 'flex', gap: 12, flexWrap: 'wrap',
                }}>
                    <span style={{ color: C.warn, fontWeight: 700 }}>{testCase.request.method}</span>
                    <span style={{ color: C.text }}>{testCase.request.endpoint}</span>
                    <span style={{ color: testCase.request.status >= 400 ? C.fail : C.pass }}>
                        → HTTP {testCase.request.status}
                    </span>
                    <span style={{ color: C.muted }}>({formatDuration(testCase.request.durationMs)})</span>
                </div>
            )}

            {/* Quick summary bar */}
            {hasFails && (
                <div style={{
                    background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: 8, padding: '10px 14px', marginBottom: 18, fontSize: 13,
                }}>
                    <span style={{ color: C.fail, fontWeight: 600 }}>
                        ✗ {allHttpFails.length + allDbFails.length} assertion(s) thất bại
                    </span>
                    {allHttpFails.length > 0 && <span style={{ color: C.muted, marginLeft: 12 }}>HTTP: {allHttpFails.length}</span>}
                    {allDbFails.length > 0 && <span style={{ color: C.muted, marginLeft: 12 }}>DB: {allDbFails.length}</span>}
                </div>
            )}

            {/* HTTP Assertions */}
            <AssertSection
                title="HTTP Assertions"
                assertions={testCase.httpAssertions || []}
                layer="HTTP"
                C={C}
            />

            {/* DB Assertions */}
            <AssertSection
                title="Database Assertions"
                assertions={testCase.dbAssertions || []}
                layer="DB"
                C={C}
            />

            {/* Framework errors */}
            {testCase.errors?.length > 0 && (
                <div style={{ marginTop: 16 }}>
                    <SectionTitle>Framework Errors</SectionTitle>
                    {testCase.errors.map((e, i) => (
                        <div key={i} style={{
                            background: 'rgba(239,68,68,0.08)', borderRadius: 6,
                            padding: '8px 12px', marginBottom: 4,
                            color: C.fail, fontSize: 12, fontFamily: 'monospace',
                        }}>
                            [{e.type}] {e.message}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function SectionTitle({ children }) {
    return (
        <div style={{
            fontSize: 11, color: '#64748b', fontWeight: 600,
            marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.07em',
        }}>
            {children}
        </div>
    );
}

function AssertSection({ title, assertions, layer, C }) {
    if (!assertions || assertions.length === 0) return null;
    const passCount = assertions.filter(a => a.passed).length;

    return (
        <div style={{ marginBottom: 18 }}>
            <SectionTitle>
                {title}{' '}
                <span style={{ color: passCount === assertions.length ? C.pass : C.fail }}>
                    ({passCount}/{assertions.length})
                </span>
            </SectionTitle>
            {assertions.map(a => (
                <AssertRow key={a.id} assertion={a} layer={layer} C={C} />
            ))}
        </div>
    );
}

function AssertRow({ assertion, layer, C }) {
    const passed = assertion.passed;

    return (
        <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '9px 12px',
            borderRadius: 6,
            background: passed ? 'rgba(34,197,94,0.06)' : 'rgba(239,68,68,0.07)',
            borderLeft: `3px solid ${passed ? C.pass : C.fail}`,
            marginBottom: 4,
        }}>
            <span style={{ color: passed ? C.pass : C.fail, fontWeight: 700, fontSize: 14, minWidth: 16, lineHeight: 1.5 }}>
                {passed ? '✓' : '✗'}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
                    <span style={{
                        fontSize: 10, background: '#334155', color: C.muted,
                        borderRadius: 4, padding: '1px 7px', fontFamily: 'monospace',
                    }}>
                        {layer}
                    </span>
                    <span style={{ fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>[{assertion.id}]</span>
                    <span style={{ fontSize: 13, color: C.text }}>{assertion.description}</span>
                </div>

                {/* Fail message */}
                {!passed && assertion.failMessage && (
                    <div style={{
                        color: C.fail, fontSize: 12, marginTop: 4,
                        background: 'rgba(239,68,68,0.08)', padding: '4px 8px',
                        borderRadius: 4, fontWeight: 500,
                    }}>
                        ⚠ {assertion.failMessage}
                    </div>
                )}

                {/* actual vs expected */}
                {assertion.actual !== undefined && (
                    <div style={{ marginTop: 4, fontSize: 11, color: C.muted, fontFamily: 'monospace' }}>
                        actual:{' '}
                        <code style={{ color: '#fbbf24', background: 'rgba(251,191,36,0.1)', padding: '0 4px', borderRadius: 3 }}>
                            {JSON.stringify(assertion.actual)}
                        </code>
                        {assertion.expected !== undefined && (
                            <>
                                {' '}→ expected:{' '}
                                <code style={{ color: '#7dd3fc', background: 'rgba(125,211,252,0.1)', padding: '0 4px', borderRadius: 3 }}>
                                    {JSON.stringify(assertion.expected)}
                                </code>
                            </>
                        )}
                    </div>
                )}

                {/* Query log (DB assertions) */}
                {assertion.queryLog && (
                    <details style={{ marginTop: 6 }}>
                        <summary style={{ cursor: 'pointer', fontSize: 11, color: '#64748b', userSelect: 'none' }}>
                            🔍 SQL Query
                        </summary>
                        <div style={{
                            background: '#0d1117', borderRadius: 6,
                            padding: '8px 12px', marginTop: 6,
                            fontFamily: 'monospace', fontSize: 11,
                        }}>
                            <div style={{ color: '#79c0ff' }}>{assertion.queryLog.sql}</div>
                            {assertion.queryLog.params?.length > 0 && (
                                <div style={{ color: '#ffa657', marginTop: 4 }}>
                                    params: {JSON.stringify(assertion.queryLog.params)}
                                </div>
                            )}
                        </div>
                    </details>
                )}
            </div>
        </div>
    );
}