/**
 * ReportExporter.js — Xuất kết quả test ra file JSON
 */

const fs = require('fs');
const path = require('path');

class ReportExporter {
    constructor(outputPath) {
        this.outputPath = path.resolve(outputPath);
    }

    export(runResult) {
        // Đảm bảo thư mục output tồn tại
        const dir = path.dirname(this.outputPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const report = {
            meta: {
                generatedAt: new Date().toISOString(),
                frameworkVersion: '1.0.0',
                outputFormat: 'pharmacy-qa-v1',
            },
            ...runResult,
        };

        fs.writeFileSync(this.outputPath, JSON.stringify(report, null, 2), 'utf8');
        console.log(`[ReportExporter] ✓ Report đã xuất: ${this.outputPath}`);
        return this.outputPath;
    }
}

module.exports = ReportExporter;