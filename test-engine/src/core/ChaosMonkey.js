/**
 * ChaosMonkey.js — Kẻ Hủy Diệt (Auto-Generative Fuzzing)
 *
 * Tính năng này tự động "đọc" kịch bản gốc của bạn và TỰ SINH RA các kịch bản đột biến (Mutations).
 * Nó sẽ cố gắng hack, phá, và làm sập API của bạn bằng cách bơm các dữ liệu rác,
 * SQL Injection, hoặc số âm để kiểm tra xem Backend có bọc lỗi (Validation) tốt hay không.
 * Nếu API trả về 500 (Sập) -> Chaos Monkey chiến thắng.
 * Nếu API trả về 4xx (Bắt lỗi hợp lệ) -> Backend của bạn quá xịn!
 */

class ChaosMonkey {
    constructor(scenario) {
        this.scenario = scenario;
    }

    /**
     * Khởi chạy khỉ quậy phá, tự sinh test cases
     */
    unleash() {
        console.log('\n🐒 [CHAOS MONKEY] Đã được thả xích! Đang tự động sinh các kịch bản phá hoại...');
        
        // Tìm một test case thành công (Happy Path) để làm mẫu đột biến
        const baseTestCase = this.scenario.testCases.find(tc => tc.priority === 'high' || tc.id === 'TC-004');
        if (!baseTestCase) {
            console.log('🐒 [CHAOS MONKEY] Không tìm thấy test case mẫu để đột biến.');
            return this.scenario;
        }

        const generatedCases = [];

        // 1. Đột biến 1: Tấn công bằng số lượng âm (Bypass Validation)
        generatedCases.push(this.#createMutation(
            baseTestCase, 'CHAOS-001', '[Chaos] Bơm số lượng mua âm (-500)',
            (payload) => {
                if (payload.items && payload.items[0]) {
                    payload.items[0].quantity = -500;
                }
                return payload;
            }
        ));

        // 2. Đột biến 2: Tấn công SQL Injection vào ID
        generatedCases.push(this.#createMutation(
            baseTestCase, 'CHAOS-002', '[Chaos] SQL Injection vào Drug ID',
            (payload) => {
                if (payload.items && payload.items[0]) {
                    payload.items[0].drug_id = "1' OR '1'='1' --";
                }
                return payload;
            }
        ));

        // 3. Đột biến 3: Tấn công bằng dữ liệu rỗng (Bypass Required Fields)
        generatedCases.push(this.#createMutation(
            baseTestCase, 'CHAOS-003', '[Chaos] Gửi payload rỗng hoàn toàn',
            (payload) => {
                return {}; // Empty body
            }
        ));

        // 4. Đột biến 4: Tấn công tràn bộ nhớ (Max Integer)
        generatedCases.push(this.#createMutation(
            baseTestCase, 'CHAOS-004', '[Chaos] Tấn công tràn bộ nhớ (Số lượng cực lớn)',
            (payload) => {
                if (payload.items && payload.items[0]) {
                    payload.items[0].quantity = 9999999999999999;
                }
                return payload;
            }
        ));

        // Chèn các kịch bản tự sinh vào Scenario gốc
        this.scenario.testCases.push(...generatedCases);
        console.log(`🐒 [CHAOS MONKEY] Đã tự sinh thêm ${generatedCases.length} Test Cases hiểm hóc!\n`);
        
        return this.scenario;
    }

    #createMutation(base, id, name, mutatePayloadFn) {
        // Deep clone request
        const mutatedRequest = JSON.parse(JSON.stringify(base.request));
        mutatedRequest.payload = mutatePayloadFn(mutatedRequest.payload);

        return {
            id: id,
            name: name,
            priority: 'chaos',
            gppRule: 'Security & Stability Check',
            request: mutatedRequest,
            assertions: {
                http: [
                    { 
                        id: `${id}-ASSERT`, 
                        type: 'status', 
                        expected: 500, // Mong đợi API sập
                        operator: 'notEquals', // KHÔNG ĐƯỢC PHÉP TRẢ VỀ 500
                        failMessage: 'API BỊ SẬP (HTTP 500) khi gặp dữ liệu rác! Vui lòng bọc try/catch và validate.'
                    }
                ],
                database: [],
                schema: []
            }
        };
    }
}

module.exports = ChaosMonkey;
