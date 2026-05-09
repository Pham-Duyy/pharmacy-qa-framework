/**
 * useTestResults.js — Custom Hook
 * Load và parse file test-results.json từ public folder.
 */

import { useState, useEffect } from 'react';

export function useTestResults() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await fetch('/test-results.json');
                if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
                const json = await res.json();
                setData(json);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        load();
        // Auto-refresh mỗi 30 giây để cập nhật kết quả mới nhất
        const interval = setInterval(load, 30_000);
        return () => clearInterval(interval);
    }, []);

    return { data, loading, error };
}