/**
 * TokenManager.js — Quản lý JWT Authentication Token
 *
 * Tự động login để lấy token, cache lại, và refresh khi sắp hết hạn.
 * Mọi request trong framework đều dùng token từ module này.
 */

const axios = require('axios');

class TokenManager {
    #token = null;
    #expiry = null;
    #config = null;

    /**
     * @param {object} config
     * @param {string} config.loginUrl   - VD: "http://localhost:3000/api/auth/login"
     * @param {string} config.username
     * @param {string} config.password
     * @param {number} config.bufferSecs - Refresh sớm bao nhiêu giây trước khi expire (default: 60)
     */
    constructor(config) {
        this.#config = {
            bufferSecs: 60,
            ...config,
        };
    }

    /**
     * Lấy token hợp lệ. Nếu chưa có hoặc sắp hết hạn → tự động refresh.
     * @returns {Promise<string>}
     */
    async getToken() {
        if (this.#isTokenValid()) {
            return this.#token;
        }
        return this.#fetchToken();
    }

    #isTokenValid() {
        if (!this.#token || !this.#expiry) return false;
        const bufferMs = this.#config.bufferSecs * 1000;
        return Date.now() < this.#expiry - bufferMs;
    }

    async #fetchToken() {
        try {
            const res = await axios.post(this.#config.loginUrl, {
                email: this.#config.username, // Send as email for real backend
                password: this.#config.password,
            });

            this.#token = res.data?.access_token || res.data?.token;
            // Decode JWT để lấy expiry thực tế, hoặc dùng fallback 1 giờ
            this.#expiry = this.#decodeExpiry(this.#token) || Date.now() + 3600_000;

            if (!this.#token) throw new Error('Response không chứa access_token');
            console.log('[TokenManager] ✓ Token đã được làm mới.');
            return this.#token;
        } catch (err) {
            throw new Error(`[TokenManager] Login thất bại: ${err.message}`);
        }
    }

    /** Decode JWT payload (không verify signature — chỉ để đọc exp) */
    #decodeExpiry(token) {
        try {
            const payload = token.split('.')[1];
            const decoded = JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));
            return decoded.exp ? decoded.exp * 1000 : null;
        } catch {
            return null;
        }
    }

    /** Reset token (dùng khi test logout/session scenarios) */
    invalidate() {
        this.#token = null;
        this.#expiry = null;
    }
}

module.exports = TokenManager;