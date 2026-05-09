/**
 * TestRunner.js — Orchestrator Chính của Test Engine
 *
 * Đây là "nhạc trưởng" điều phối toàn bộ luồng:
 *   1. Đọc scenario JSON (ScenarioParser)
 *   2. Chạy setup (seed data vào DB)
 *   3. Với mỗi test case:
 *      a. Gửi HTTP request (RequestExecutor)
 *      b. Assert HTTP response (ApiAssertor)
 *      c. Assert Database state (DatabaseAssertor)
 *   4. Chạy concurrency test (nếu bật)
 *   5. Chạy teardown (dọn data)
 *   6. Xuất report (ReportExporter)
 *
 * Toàn bộ lỗi được bắt (try/catch) — một test case fail
 * KHÔNG làm dừng các test case còn lại.
 */

const path = require('path');
const ScenarioParser = require('./ScenarioParser');
const ReportExporter = require('./ReportExporter');
const TokenManager = require('./TokenManager');
const RequestExecutor = require('../executors/RequestExecutor');
const ApiAssertor = require('../assertors/ApiAssertor');
const DatabaseAssertor = require('../assertors/DatabaseAssertor');
const SchemaAssertor = require('../assertors/SchemaAssertor');
const DbClient = require('../db/DbClient');
const ChaosMonkey = require('./ChaosMonkey');

class TestRunner {
    /**
     * @param {object} config - Từ env.config.js
     */
    constructor(config) {
        this.config = config;

        // Khởi tạo các thành phần dùng chung
        this.tokenManager = new TokenManager({
            loginUrl: `${config.api.baseUrl}${config.api.loginEndpoint}`,
            username: config.api.username,
            password: config.api.password,
        });

        this.requestExecutor = new RequestExecutor({
            baseUrl: config.api.baseUrl,
            tokenManager: this.tokenManager,
            envVars: config.envVars || {},
        });

        this.dbAssertor = new DatabaseAssertor();
        this.reportExporter = new ReportExporter(config.output.path);

        /** Kết quả tổng hợp của toàn bộ test run */
        this.runResult = {
            runId: `RUN-${Date.now()}`,
            scenarioId: null,
            startedAt: null,
            finishedAt: null,
            durationMs: 0,
            summary: {
                total: 0,
                passed: 0,
                failed: 0,
                skipped: 0,
            },
            testCaseResults: [],
            concurrencyResult: null,
            errors: [],
        };
    }

    /**
     * Entry point: chạy một file scenario JSON.
     *
     * @param {string} scenarioFilePath
     * @param {boolean} isChaosMode
     */
    async run(scenarioFilePath, isChaosMode = false) {
        console.log('\n══════════════════════════════════════════════════════');
        console.log('  Pharmacy QA Framework — Test Runner');
        console.log('══════════════════════════════════════════════════════\n');

        const runStartTime = Date.now();
        this.runResult.startedAt = new Date().toISOString();

        // ── 1. Parse scenario file ─────────────────────────────────────────────
        let scenario;
        try {
            const parser = new ScenarioParser(scenarioFilePath);
            scenario = parser.parse();
            
            if (isChaosMode) {
                const monkey = new ChaosMonkey(scenario);
                scenario = monkey.unleash();
            }

            this.runResult.scenarioId = scenario.scenarioId;
            console.log(`📋 Scenario: [${scenario.scenarioId}] ${scenario.name}`);
            console.log(`   ${scenario.testCases.length} test case(s) sẽ được chạy.\n`);
        } catch (err) {
            this.#addGlobalError('PARSE_ERROR', err.message);
            return this.#finalize(runStartTime);
        }

        // ── 2. Kết nối Database ────────────────────────────────────────────────
        try {
            await DbClient.getInstance().connect();
        } catch (err) {
            this.#addGlobalError('DB_CONNECT_ERROR', err.message);
            return this.#finalize(runStartTime);
        }

        // ── 3. Setup: Seed dữ liệu test ────────────────────────────────────────
        if (scenario.setup?.seedData?.length > 0) {
            console.log('🌱 Đang seed dữ liệu test...');
            await this.#runSetup(scenario.setup.seedData);
        }

        // ── 4. Chạy từng test case ─────────────────────────────────────────────
        console.log('🚀 Bắt đầu chạy test cases...\n');
        for (const testCase of scenario.testCases) {
            const tcResult = await this.#runTestCase(testCase, scenario.targetSystem);
            this.runResult.testCaseResults.push(tcResult);
            this.#updateSummary(tcResult);
            this.#printTestCaseResult(tcResult);
        }

        // ── 5. Concurrency Test (nếu enabled) ─────────────────────────────────
        if (scenario.concurrencyTest?.enabled) {
            console.log('\n⚡ Chạy Concurrency Test...');
            // Khôi phục lại trạng thái Database trước khi test đua lệnh
            if (scenario.setup?.seedData?.length > 0) {
                console.log('   [Concurrency] Reset dữ liệu tồn kho về ban đầu...');
                await this.#runSetup(scenario.setup.seedData);
            }
            this.runResult.concurrencyResult = await this.#runConcurrencyTest(
                scenario.concurrencyTest,
                scenario.testCases
            );
        }

        // ── 6. Teardown: Dọn dữ liệu ──────────────────────────────────────────
        if (scenario.teardown?.cleanupTables?.length > 0) {
            console.log('\n🧹 Đang dọn dữ liệu sau test...');
            await this.#runTeardown(scenario.teardown.cleanupTables);
        }

        // ── 7. Đóng DB và xuất report ──────────────────────────────────────────
        await DbClient.getInstance().disconnect();
        return this.#finalize(runStartTime);
    }

    // ─── Test Case Execution ─────────────────────────────────────────────────

    /**
     * Chạy một test case đơn lẻ.
     * try/catch đảm bảo lỗi ở một TC không làm sập toàn bộ run.
     */
    async #runTestCase(testCase, targetSystem) {
        const tcStartTime = Date.now();
        console.log(`  ▶ [${testCase.id}] ${testCase.name}`);

        /** @type {TestCaseResult} */
        const result = {
            id: testCase.id,
            name: testCase.name,
            priority: testCase.priority || 'normal',
            gppRule: testCase.gppRule || null,
            status: 'PASS',  // Mặc định PASS — đổi thành FAIL nếu có assertion fail
            durationMs: 0,
            request: null,
            httpAssertions: [],
            dbAssertions: [],
            schemaAssertions: [],
            errors: [],
        };

        try {
            // ── a. Gửi HTTP request ──────────────────────────────────────────────
            const execution = await this.requestExecutor.execute(testCase.request);
            result.request = {
                method: testCase.request.method,
                endpoint: testCase.request.endpoint,
                payload: testCase.request.payload,
                status: execution.response?.status,
                durationMs: execution.durationMs,
            };

            if (!execution.success) {
                // Network error — không đến được server
                result.status = 'FAIL';
                result.errors.push({
                    type: 'NETWORK_ERROR',
                    message: execution.error,
                });
                result.durationMs = Date.now() - tcStartTime;
                return result;
            }

            // ── b. Assert HTTP Response ──────────────────────────────────────────
            if (testCase.assertions?.http?.length > 0) {
                const apiAssertor = new ApiAssertor(execution.response, execution.durationMs);
                result.httpAssertions = apiAssertor.run(testCase.assertions.http, testCase.id);
            }

            // ── c. Assert Database State ─────────────────────────────────────────
            if (testCase.assertions?.database?.length > 0) {
                result.dbAssertions = await this.dbAssertor.run(
                    testCase.assertions.database,
                    testCase.id
                );
            }

            // ── d. Assert JSON Schema ──────────────────────────────────────────
            if (testCase.assertions?.schema?.length > 0) {
                const schemaAssertor = new SchemaAssertor(execution.response?.data);
                result.schemaAssertions = schemaAssertor.run(testCase.assertions.schema, testCase.id);
            }

            // ── e. Tổng hợp: nếu bất kỳ assertion nào fail → TC là FAIL ─────────
            const allAssertions = [...result.httpAssertions, ...result.dbAssertions, ...result.schemaAssertions];
            const hasFailure = allAssertions.some(a => !a.passed);
            result.status = hasFailure ? 'FAIL' : 'PASS';

        } catch (err) {
            // Lỗi bất ngờ (bug trong framework, không phải lỗi test)
            result.status = 'ERROR';
            result.errors.push({
                type: 'FRAMEWORK_ERROR',
                message: err.message,
                stack: err.stack,
            });
        }

        result.durationMs = Date.now() - tcStartTime;
        return result;
    }

    // ─── Concurrency Test ────────────────────────────────────────────────────

    async #runConcurrencyTest(concurrencyConfig, testCases) {
        const targetTC = testCases.find(tc => tc.id === concurrencyConfig.targetTestCase);
        if (!targetTC) {
            return { error: `Không tìm thấy test case "${concurrencyConfig.targetTestCase}"` };
        }

        const count = concurrencyConfig.concurrentRequests || 10;
        const results = await this.requestExecutor.executeConcurrent(targetTC.request, count);

        // Đếm bao nhiêu request thành công (2xx)
        const successCount = results.filter(r => {
            const s = r.response?.status;
            return s && s >= 200 && s < 300;
        }).length;

        const maxAllowed = concurrencyConfig.assert?.maxSuccessCount ?? 1;
        const passed = successCount <= maxAllowed;

        return {
            description: concurrencyConfig.description,
            totalRequests: count,
            successCount,
            failCount: count - successCount,
            maxAllowed,
            passed,
            failMessage: passed
                ? null
                : `Race condition detected! ${successCount} requests thành công nhưng chỉ cho phép tối đa ${maxAllowed}`,
            statusBreakdown: this.#countStatuses(results),
        };
    }

    // ─── Setup / Teardown ────────────────────────────────────────────────────

    async #runSetup(seedData) {
        const db = DbClient.getInstance();
        for (const seed of seedData) {
            try {
                if (seed.action === 'upsert') {
                    const col = db.getCollection(seed.table);
                    // Lấy các trường làm khóa (thường là drug_id và lot_number)
                    const filter = {};
                    if (seed.data.drug_id) filter.drug_id = seed.data.drug_id;
                    if (seed.data.lot_number) filter.lot_number = seed.data.lot_number;
                    if (Object.keys(filter).length === 0 && (seed.data._id || seed.data.id)) {
                        const idVal = seed.data._id || seed.data.id;
                        const { ObjectId } = require('mongodb');
                        filter._id = ObjectId.isValid(idVal) ? new ObjectId(idVal) : idVal;
                        seed.data._id = filter._id;
                    }
                    
                    await col.updateOne(filter, { $set: seed.data }, { upsert: true });
                }
            } catch (err) {
                console.warn(`[Setup] ⚠ Seed thất bại cho collection "${seed.table}": ${err.message}`);
            }
        }
        console.log('   ✓ Seed data hoàn tất.');
    }

    async #runTeardown(cleanupTables) {
        const db = DbClient.getInstance();
        for (const cleanup of cleanupTables) {
            try {
                if (!cleanup.conditions || Object.keys(cleanup.conditions).length === 0) continue;
                const col = db.getCollection(cleanup.table);
                await col.deleteMany(cleanup.conditions);
            } catch (err) {
                console.warn(`[Teardown] ⚠ Cleanup thất bại cho "${cleanup.table}": ${err.message}`);
            }
        }
        console.log('   ✓ Cleanup hoàn tất.');
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    #finalize(runStartTime) {
        this.runResult.finishedAt = new Date().toISOString();
        this.runResult.durationMs = Date.now() - runStartTime;

        // In tóm tắt ra console
        const { total, passed, failed } = this.runResult.summary;
        const statusIcon = failed === 0 ? '✅' : '❌';
        console.log('\n══════════════════════════════════════════════════════');
        console.log(`  ${statusIcon} Kết quả: ${passed}/${total} PASSED | ${failed} FAILED`);
        console.log(`  ⏱  Thời gian: ${this.runResult.durationMs}ms`);
        console.log('══════════════════════════════════════════════════════\n');

        // Xuất ra file JSON
        this.reportExporter.export(this.runResult);

        return this.runResult;
    }

    #updateSummary(tcResult) {
        this.runResult.summary.total++;
        if (tcResult.status === 'PASS') this.runResult.summary.passed++;
        else this.runResult.summary.failed++;
    }

    #printTestCaseResult(tcResult) {
        const icon = tcResult.status === 'PASS' ? '✓' : '✗';
        const failedAsserts = [
            ...tcResult.httpAssertions.filter(a => !a.passed),
            ...tcResult.dbAssertions.filter(a => !a.passed),
            ...tcResult.schemaAssertions.filter(a => !a.passed),
        ];

        console.log(`  ${icon} [${tcResult.status}] ${tcResult.id} (${tcResult.durationMs}ms)`);

        if (failedAsserts.length > 0) {
            failedAsserts.forEach(a => {
                console.log(`      └─ FAIL [${a.id}]: ${a.failMessage}`);
            });
        }
    }

    #addGlobalError(type, message) {
        console.error(`[TestRunner] ✗ ${type}: ${message}`);
        this.runResult.errors.push({ type, message });
        this.runResult.summary.failed++;
    }

    #countStatuses(results) {
        return results.reduce((acc, r) => {
            const s = String(r.response?.status || 'ERROR');
            acc[s] = (acc[s] || 0) + 1;
            return acc;
        }, {});
    }
}

module.exports = TestRunner;