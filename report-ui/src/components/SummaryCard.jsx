/**
 * SummaryCard.jsx — Thẻ tóm tắt số liệu tổng quan
 */
export default function SummaryCard({ label, value, color, sub, icon }) {
    return (
        <div style={{
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: 12,
            padding: '20px 24px',
            borderTop: `3px solid ${color}`,
            flex: 1,
            minWidth: 140,
            transition: 'transform 0.15s',
        }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
            <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {icon && <span style={{ marginRight: 6 }}>{icon}</span>}
                {label}
            </div>
            <div style={{ fontSize: 38, fontWeight: 700, color, lineHeight: 1, marginBottom: 4 }}>
                {value}
            </div>
            {sub && <div style={{ fontSize: 12, color: '#64748b' }}>{sub}</div>}
        </div>
    );
}