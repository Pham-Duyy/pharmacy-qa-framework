/**
 * RequestExecutor.js — Gửi HTTP Request qua Axios
 *
 * Xử lý:
 *   - Attach Bearer token tự động
 *   - Template variable substitution trong URL/payload ({{VARIABLE}})
 *   - Single request và batch concurrent request (test race condition)
 *   - Capture đầy đủ response để ApiAssertor xử lý
 */

const axios = require('axios');

class RequestExecutor {
    /**
     * @param {object}       config
     * @param {string}       config.baseUrl      - VD: "http://localhost:3000"
     * @param {TokenManager} config.tokenManager
     * @param {object}       config.envVars      - Biến môi trường để resolve {{VAR}}
     */
    constructor(config) {
        this.baseUrl = config.baseUrl;
        this.tokenManager = config.tokenManager;
        this.envVars = config.envVars || {};

        // Tạo Axios instance với base config
        this.client = axios.create({
            baseURL: this.baseUrl,
            // Không throw error với bất kỳ status nào
            // → để ApiAssertor kiểm tra status thay vì Axios tự throw
            validateStatus: () => true,
        });
    }

    /**
     * Thực thi một request từ scenario test case.
     *
     * @param {object} requestConfig - Từ scenario.testCases[n].request
     * @returns {Promise<ExecutionResult>}
     */
    async execute(requestConfig) {
        const startTime = Date.now();

        try {
            const axiosConfig = await this.#buildAxiosConfig(requestConfig);

            const response = await this.client.request({
                ...axiosConfig,
                timeout: requestConfig.timeout || 10_000,
            });

            return {
                success: true,
                response,
                durationMs: Date.now() - startTime,
                error: null,
            };
        } catch (err) {
            // Chỉ vào đây khi network error thực sự (timeout, ECONNREFUSED, etc.)
            return {
                success: false,
                response: null,
                durationMs: Date.now() - startTime,
                error: err.message,
            };
        }
    }

    /**
     * Gửi N request đồng thời — dùng để test race condition / concurrency.
     * Kịch bản: 10 request bán 1 hộp thuốc cùng lúc khi kho chỉ còn 1.
     *
     * @param {object} requestConfig
     * @param {number} count         - Số request đồng thời
     * @returns {Promise<Array<ExecutionResult>>}
     */
    async executeConcurrent(requestConfig, count) {
        console.log(`[RequestExecutor] Bắn ${count} request đồng thời...`);

        // Promise.all để tất cả request được khởi động gần như cùng một lúc
        const promises = Array.from({ length: count }, (_, i) =>
            this.execute({
                ...requestConfig,
                // Đánh dấu request index để phân biệt trong log
                _concurrentIndex: i + 1,
            })
        );

        const results = await Promise.all(promises);

        // Tóm tắt concurrency
        const successCount = results.filter(r => r.response?.status === 201 || r.response?.status === 200).length;
        const failCount = results.length - successCount;

        console.log(
            `[RequestExecutor] Concurrency kết quả: ${successCount} thành công, ${failCount} thất bại`
        );

        return results;
    }

    // ─── Private ────────────────────────────────────────────────────────────────

    async #buildAxiosConfig(requestConfig) {
        const { method, endpoint, headers, payload, auth } = requestConfig;

        // Resolve template variables trong endpoint: /api/items/{{ITEM_ID}}
        const resolvedEndpoint = this.#resolveTemplate(endpoint);

        const config = {
            method: (method || 'GET').toUpperCase(),
            url: resolvedEndpoint,
            headers: { ...headers },
        };

        // Attach auth token
        if (auth?.type === 'bearer' && this.tokenManager) {
            const token = await this.tokenManager.getToken();
            config.headers['Authorization'] = `Bearer ${token}`;
        }

        // Attach request body
        if (payload && ['POST', 'PUT', 'PATCH'].includes(config.method)) {
            config.data = this.#resolveTemplateDeep(payload);
        }

        return config;
    }

    /** Resolve {{VAR_NAME}} → giá trị từ envVars */
    #resolveTemplate(str) {
        if (typeof str !== 'string') return str;
        return str.replace(/\{\{(\w+)\}\}/g, (_, key) => this.envVars[key] || `{{${key}}}`);
    }

    /** Resolve template variables đệ quy trong object/array */
    #resolveTemplateDeep(obj) {
        if (typeof obj === 'string') return this.#resolveTemplate(obj);
        if (Array.isArray(obj)) return obj.map(item => this.#resolveTemplateDeep(item));
        if (obj !== null && typeof obj === 'object') {
            return Object.fromEntries(
                Object.entries(obj).map(([k, v]) => [k, this.#resolveTemplateDeep(v)])
            );
        }
        return obj;
    }
}

module.exports = RequestExecutor;