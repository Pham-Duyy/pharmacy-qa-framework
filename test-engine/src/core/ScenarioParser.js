/**
 * ScenarioParser.js — Đọc và validate file JSON kịch bản test
 */

const fs = require('fs');
const path = require('path');

class ScenarioParser {
    constructor(filePath) {
        this.filePath = path.resolve(filePath);
    }

    parse() {
        if (!fs.existsSync(this.filePath)) {
            throw new Error(`File scenario không tồn tại: ${this.filePath}`);
        }

        let raw;
        try {
            raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        } catch (err) {
            throw new Error(`JSON parse lỗi (${this.filePath}): ${err.message}`);
        }

        this.#validate(raw);
        return raw;
    }

    #validate(scenario) {
        const required = ['scenarioId', 'name', 'testCases'];
        for (const field of required) {
            if (!scenario[field]) {
                throw new Error(`Scenario thiếu field bắt buộc: "${field}"`);
            }
        }
        if (!Array.isArray(scenario.testCases) || scenario.testCases.length === 0) {
            throw new Error('testCases phải là mảng không rỗng');
        }
        for (const tc of scenario.testCases) {
            if (!tc.id || !tc.name || !tc.request) {
                throw new Error(`Test case thiếu field bắt buộc (id/name/request): ${JSON.stringify(tc).substring(0, 80)}`);
            }
        }
    }
}

module.exports = ScenarioParser;