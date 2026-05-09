/**
 * run.js — Entry Point của Test Engine
 *
 * Cách dùng:
 *   node run.js --scenario gpp/scenario_sell_drug.json
 *   node run.js --scenario gpp/scenario_sell_drug.json --env staging
 *   node run.js --scenario gpp/scenario_sell_drug.json --chaos
 */

require('dotenv').config();
const path = require('path');
const DbClient = require('./src/db/DbClient');
const TestRunner = require('./src/core/TestRunner');
const ScenarioParser = require('./src/core/ScenarioParser');
const ChaosMonkey = require('./src/core/ChaosMonkey');

// ── Parse CLI arguments ─────────────────────────────────────────────────────
const args = process.argv.slice(2);
const scenarioArgIndex = args.indexOf('--scenario');
const isChaosMode = args.includes('--chaos');

if (scenarioArgIndex === -1 || !args[scenarioArgIndex + 1]) {
  console.error('❌ Thiếu tham số --scenario. VD: node run.js --scenario gpp/scenario_sell_drug.json');
  process.exit(1);
}

const scenarioPath = path.resolve(__dirname, 'scenarios', args[scenarioArgIndex + 1]);

// ── Config ──────────────────────────────────────────────────────────────────
const config = {
  api: {
    baseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
    loginEndpoint: process.env.LOGIN_ENDPOINT || '/api/auth/login',
    username: process.env.API_USERNAME || 'admin@pharmacy.com',
    password: process.env.API_PASSWORD || 'admin123',
  },
  db: {
    uri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017',
    database: process.env.MONGO_DB_NAME || 'pharmacy_db',
  },
  output: {
    path: path.resolve(__dirname, '../report-ui/public', 'test-results.json'),
  },
  envVars: {
    API_BASE_URL: process.env.API_BASE_URL || 'http://localhost:3000',
  },
};

// ── Khởi tạo DB Singleton trước khi chạy ────────────────────────────────────
DbClient.init(config.db);

// ── Chạy ────────────────────────────────────────────────────────────────────
(async () => {
  const runner = new TestRunner(config);

  try {
    const result = await runner.run(scenarioPath, isChaosMode);
    process.exit(result.summary.failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('\n[run.js] ✗ Lỗi không xử lý được:', err.message);
    process.exit(1);
  }
})();