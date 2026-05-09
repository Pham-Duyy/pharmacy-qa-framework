/**
 * dateHelper.js — Tiện ích xử lý ngày hết hạn dược phẩm
 */

const dateHelper = {
    /**
     * Kiểm tra một ngày có chưa hết hạn không.
     * @param {string|Date} dateValue
     * @returns {boolean} true nếu còn hạn (ngày > hôm nay)
     */
    isNotExpired(dateValue) {
        if (!dateValue) return false;
        const expiryDate = new Date(dateValue);
        if (isNaN(expiryDate.getTime())) return false;
        // So sánh với đầu ngày hôm nay để tránh vấn đề timezone
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return expiryDate >= today;
    },

    /** Format date sang YYYY-MM-DD */
    formatDate(date) {
        const d = new Date(date);
        return d.toISOString().split('T')[0];
    },

    /** Số ngày còn lại đến ngày hết hạn (âm nếu đã hết hạn) */
    daysUntilExpiry(dateValue) {
        const expiryDate = new Date(dateValue);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffMs = expiryDate.getTime() - today.getTime();
        return Math.floor(diffMs / (1000 * 60 * 60 * 24));
    },
};

module.exports = dateHelper;