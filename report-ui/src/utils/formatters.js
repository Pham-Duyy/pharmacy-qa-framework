/**
 * formatters.js — Tiện ích format hiển thị trong React Dashboard
 */

export const formatDuration = (ms) => {
    if (ms == null) return '—';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
};

export const formatDateTime = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
};

export const getStatusColor = (status) => {
    switch (status) {
        case 'PASS': return '#22c55e';
        case 'FAIL': return '#ef4444';
        case 'ERROR': return '#f97316';
        default: return '#6b7280';
    }
};

export const getPriorityLabel = (priority) => {
    const map = { critical: '🔴 Critical', high: '🟠 High', normal: '🟡 Normal', low: '🟢 Low' };
    return map[priority] || priority;
};