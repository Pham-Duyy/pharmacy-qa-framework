/**
 * ApiAssertor.js — Kiểm định HTTP Response
 *
 * So sánh response thực tế từ Target API với kỳ vọng định nghĩa
 * trong scenario JSON. Hỗ trợ assert theo:
 *   - HTTP status code
 *   - Body field (dùng dot-notation path: "error.context.quantity")
 *   - Response headers
 *   - Response time (ms)
 */

const { get: _get } = require('lodash');

class ApiAssertor {
    /**
     * @param {object} response   - Axios response object
     * @param {number} durationMs - Thời gian request (ms)
     */
    constructor(response, durationMs) {
        this.response = response;
        this.durationMs = durationMs;
        this.status = response?.status;
        this.body = response?.data;
        this.headers = response?.headers || {};
    }

    /**
     * Chạy toàn bộ http assertions từ scenario.
     *
     * @param {Array}  httpAssertions - Từ scenario.assertions.http
     * @param {string} testCaseId
     * @returns {Array<AssertResult>}
     */
    run(httpAssertions, testCaseId) {
        if (!httpAssertions || httpAssertions.length === 0) return [];

        return httpAssertions.map(assertion =>
            this.#runSingle(assertion, testCaseId)
        );
    }

    #runSingle(assertion, testCaseId) {
        /** @type {AssertResult} */
        const result = {
            id: assertion.id,
            testCaseId,
            description: assertion.description,
            passed: false,
            actual: null,
            expected: assertion.expected,
            operator: assertion.operator || 'equals',
            failMessage: null,
            layer: 'HTTP',
        };

        try {
            switch (assertion.type) {
                case 'status':
                    result.actual = this.status;
                    result.passed = this.status === assertion.expected;
                    if (!result.passed) {
                        result.failMessage = `HTTP status: nhận được ${this.status}, kỳ vọng ${assertion.expected}`;
                    }
                    break;

                case 'body.field': {
                    // Dùng lodash _.get để traverse nested path: "error.context.available_quantity"
                    const actual = _get(this.body, assertion.path);
                    result.actual = actual;
                    result.passed = this.#compareValue(actual, assertion.operator || 'equals', assertion.expected);
                    if (!result.passed) {
                        result.failMessage =
                            `Body field "${assertion.path}": actual=${JSON.stringify(actual)}, expected=${JSON.stringify(assertion.expected)}`;
                    }
                    break;
                }

                case 'header': {
                    const headerVal = this.headers[assertion.header?.toLowerCase()];
                    result.actual = headerVal;
                    result.passed = this.#compareValue(headerVal, assertion.operator || 'equals', assertion.expected);
                    if (!result.passed) {
                        result.failMessage = `Header "${assertion.header}": actual="${headerVal}", expected="${assertion.expected}"`;
                    }
                    break;
                }

                case 'responseTime':
                    result.actual = this.durationMs;
                    result.passed = this.#compareValue(this.durationMs, assertion.operator || 'lessThan', assertion.expected);
                    if (!result.passed) {
                        result.failMessage =
                            `Response time ${this.durationMs}ms vượt ngưỡng ${assertion.expected}ms`;
                    }
                    break;

                case 'body.exists':
                    result.actual = _get(this.body, assertion.path);
                    result.passed = result.actual !== undefined && result.actual !== null;
                    if (!result.passed) {
                        result.failMessage = `Field "${assertion.path}" không tồn tại trong response body`;
                    }
                    break;

                default:
                    result.failMessage = `Assertion type không hỗ trợ: "${assertion.type}"`;
            }
        } catch (err) {
            result.failMessage = `[ApiAssertor Error] ${err.message}`;
        }

        return result;
    }

    #compareValue(actual, operator, expected) {
        switch (operator) {
            case 'equals': return actual === expected;
            case 'notEquals': return actual !== expected;
            case 'contains': return String(actual).includes(String(expected));
            case 'lessThan': return actual < expected;
            case 'lessThanOrEqual': return actual <= expected;
            case 'greaterThan': return actual > expected;
            case 'greaterThanOrEqual': return actual >= expected;
            case 'in': return Array.isArray(expected) && expected.includes(actual);
            case 'notNull': return actual !== null && actual !== undefined;
            default: return false;
        }
    }
}

module.exports = ApiAssertor;