/**
 * DbClient.js — Singleton Database Connection
 * Chuyển đổi sang MONGODB theo yêu cầu
 */

const { MongoClient } = require('mongodb');

class DbClient {
    static #instance = null;
    #client = null;
    #db = null;
    #config = null;

    constructor(config) {
        if (DbClient.#instance) return DbClient.#instance;
        this.#config = config;
        DbClient.#instance = this;
    }

    static getInstance() {
        if (!DbClient.#instance) {
            throw new Error('[DbClient] Chưa khởi tạo. Gọi DbClient.init(config) trước.');
        }
        return DbClient.#instance;
    }

    static init(config) {
        if (DbClient.#instance) return DbClient.#instance;
        return new DbClient(config);
    }

    async connect() {
        if (this.#client) return;

        this.#client = new MongoClient(this.#config.uri, {
            // Các option tối ưu
        });

        await this.#client.connect();
        this.#db = this.#client.db(this.#config.database);
        console.log('[DbClient] ✓ Kết nối MongoDB thành công.');
    }

    getDb() {
        if (!this.#db) {
            throw new Error('[DbClient] Database chưa được kết nối.');
        }
        return this.#db;
    }

    getCollection(name) {
        return this.getDb().collection(name);
    }

    async disconnect() {
        if (this.#client) {
            await this.#client.close();
            this.#client = null;
            this.#db = null;
            DbClient.#instance = null;
            console.log('[DbClient] MongoDB connection closed.');
        }
    }
}

module.exports = DbClient;