/**
 * DatabaseAssertor.js — Kiểm định trạng thái MongoDB sau mỗi API call
 * Đã được convert sang chuẩn MongoDB thay cho MySQL.
 */

const DbClient = require('../db/DbClient');
const dateHelper = require('../utils/dateHelper');

class DatabaseAssertor {
    constructor() {
        this.db = DbClient.getInstance();
    }

    async run(dbAssertions, testCaseId) {
        if (!dbAssertions || dbAssertions.length === 0) return [];
        const results = [];

        for (const assertion of dbAssertions) {
            const result = await this.#runSingleAssertion(assertion, testCaseId);
            results.push(result);

            if (!result.passed && result.severity === 'critical') {
                console.error(
                    `\n[DatabaseAssertor] 🚨 CRITICAL FAIL [${testCaseId}/${assertion.id}]:\n  ${result.failMessage}\n`
                );
            }
        }
        return results;
    }

    async #runSingleAssertion(assertion, testCaseId) {
        const startTime = Date.now();

        const result = {
            id: assertion.id,
            testCaseId,
            description: assertion.description,
            passed: false,
            severity: assertion.severity || 'normal',
            actual: null,
            expected: assertion.assert.expected,
            operator: assertion.assert.operator,
            failMessage: null,
            durationMs: 0,
            queryLog: null,
        };

        try {
            const collectionName = assertion.query.table; // Giữ nguyên key là "table" từ file JSON cũ cho tương thích
            const col = this.db.getCollection(collectionName);
            
            const { type, conditions, fields } = assertion.query;
            
            // Cast _id to ObjectId if needed
            if (conditions && conditions._id) {
                const { ObjectId } = require('mongodb');
                if (typeof conditions._id === 'string' && ObjectId.isValid(conditions._id)) {
                    conditions._id = new ObjectId(conditions._id);
                }
            }

            result.queryLog = { collection: collectionName, conditions };

            let actualValue = null;

            if (type === 'select') {
                const projection = {};
                if (fields && fields[0] !== '*') {
                    fields.forEach(f => projection[f] = 1);
                }
                const doc = await col.findOne(conditions, { projection });
                if (doc) {
                    actualValue = assertion.assert.field ? doc[assertion.assert.field] : doc;
                }
            } else if (type === 'count') {
                actualValue = await col.countDocuments(conditions);
            } else if (type === 'exists') {
                const doc = await col.findOne(conditions, { projection: { _id: 1 } });
                actualValue = !!doc;
            } else {
                throw new Error(`[DatabaseAssertor] Query type không hỗ trợ: "${type}"`);
            }

            result.actual = actualValue;
            result.passed = this.#compare(actualValue, assertion.assert);

            if (!result.passed) {
                result.failMessage = assertion.assert.failMessage
                    || `Assertion thất bại: actual=${JSON.stringify(actualValue)}, operator=${assertion.assert.operator}, expected=${JSON.stringify(assertion.assert.expected)}`;
            }
        } catch (err) {
            result.passed = false;
            result.failMessage = `[Mongo Error] ${err.message}`;
            result.error = err.message;
        }

        result.durationMs = Date.now() - startTime;
        return result;
    }

    #compare(actual, assertConfig) {
        const { operator, expected } = assertConfig;

        switch (operator) {
            case 'equals': return actual === expected;
            case 'notEquals': return actual !== expected;
            case 'greaterThan': return actual > expected;
            case 'greaterThanOrEqual': return actual >= expected;
            case 'lessThan': return actual < expected;
            case 'lessThanOrEqual': return actual <= expected;
            
            // GPP critical rule
            case 'notNegative':
                return typeof actual === 'number' && actual >= 0;
            
            case 'in':
                return Array.isArray(expected) && expected.includes(actual);
            case 'notIn':
                return Array.isArray(expected) && !expected.includes(actual);
            case 'exists':
                return actual === true;
            case 'notExists':
                return actual === false || actual === null;
            case 'notExpired':
                if (!actual) return false;
                return dateHelper.isNotExpired(actual);
            case 'isExpired':
                if (!actual) return true;
                return !dateHelper.isNotExpired(actual);
            
            default:
                throw new Error(`[DatabaseAssertor] Operator không hỗ trợ: "${operator}"`);
        }
    }

    // --- Helpers cho Custom scripts ---
    async checkInventoryNegative(drugId, lotNumber) {
        const doc = await this.db.getCollection('inventory').findOne(
            { drug_id: drugId, lot_number: lotNumber },
            { projection: { quantity: 1 } }
        );

        if (!doc) return { isNegative: false, quantity: null, exists: false };

        const qty = Number(doc.quantity);
        return { isNegative: qty < 0, quantity: qty, exists: true };
    }

    async checkLotExpiry(lotNumber) {
        const doc = await this.db.getCollection('inventory').findOne(
            { lot_number: lotNumber },
            { projection: { expiry_date: 1 } }
        );

        if (!doc) return { isExpired: null, expiryDate: null, exists: false };

        const expiryDate = doc.expiry_date;
        return { isExpired: !dateHelper.isNotExpired(expiryDate), expiryDate, exists: true };
    }
}

module.exports = DatabaseAssertor;