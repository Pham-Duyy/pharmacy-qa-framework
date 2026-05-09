/**
 * SchemaAssertor.js — Kiểm định cấu trúc JSON Schema
 *
 * Sử dụng thư viện Ajv để kiểm tra response body có đúng với định dạng,
 * kiểu dữ liệu và các rules được định nghĩa trong JSON Schema hay không.
 */

const Ajv = require('ajv');

class SchemaAssertor {
    /**
     * @param {object} responseBody - JSON body trả về từ API
     */
    constructor(responseBody) {
        this.responseBody = responseBody;
        this.ajv = new Ajv({
            allErrors: true, // Trả về tất cả các lỗi thay vì dừng ở lỗi đầu tiên
            strict: false,
        });

        // Hỗ trợ thêm các format phổ biến như date-time, email, uri (cần ajv-formats nếu cần thiết)
        // Hiện tại dùng ajv cơ bản đã đủ validate các schema GPP.
    }

    /**
     * Chạy schema assertions.
     * @param {Array} schemaAssertions - Mảng cấu hình từ scenario.assertions.schema
     * @param {string} testCaseId
     * @returns {Array<AssertResult>}
     */
    run(schemaAssertions, testCaseId) {
        if (!schemaAssertions || schemaAssertions.length === 0) return [];

        return schemaAssertions.map(assertion => this.#runSingle(assertion, testCaseId));
    }

    #runSingle(assertion, testCaseId) {
        /** @type {AssertResult} */
        const result = {
            id: assertion.id,
            testCaseId,
            description: assertion.description || 'Response phải khớp với JSON Schema',
            passed: false,
            actual: null,
            expected: 'Valid JSON Schema',
            operator: 'schema_match',
            failMessage: null,
            layer: 'Schema',
        };

        if (!this.responseBody) {
            result.failMessage = 'Response body trống (null/undefined), không thể validate schema.';
            result.actual = 'Empty Body';
            return result;
        }

        try {
            // Compile và validate schema
            const validate = this.ajv.compile(assertion.schema);
            const valid = validate(this.responseBody);

            result.passed = valid;

            if (!valid) {
                // Gom các lỗi của Ajv thành string dễ đọc
                const errors = validate.errors.map(err => {
                    const path = err.instancePath ? err.instancePath : 'root';
                    return `[${path}] ${err.message}`;
                });
                result.failMessage = `Cấu trúc JSON không hợp lệ:\n  - ${errors.join('\n  - ')}`;
                result.actual = 'Invalid Schema';
            } else {
                result.actual = 'Hợp lệ';
            }
        } catch (err) {
            result.passed = false;
            result.failMessage = `[SchemaAssertor Error] Cấu hình schema không hợp lệ: ${err.message}`;
        }

        return result;
    }
}

module.exports = SchemaAssertor;
