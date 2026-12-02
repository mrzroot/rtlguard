import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ScanReport } from "../types.js";

export interface HistoryRow {
  id: number;
  timestamp: string;
  baseUrl: string;
  errors: number;
  warnings: number;
  infos: number;
  passed: boolean;
}

export class ScanHistoryStore {
  private db: DatabaseSync;

  constructor(dbPath = ".rtlguard/history.db") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        base_url TEXT NOT NULL,
        errors INTEGER NOT NULL,
        warnings INTEGER NOT NULL,
        infos INTEGER NOT NULL,
        passed INTEGER NOT NULL,
        report_json TEXT NOT NULL
      );
    `);
  }

  record(report: ScanReport): void {
    const stmt = this.db.prepare(
      "INSERT INTO scans (timestamp, base_url, errors, warnings, infos, passed, report_json) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    stmt.run(
      report.timestamp,
      report.baseUrl,
      report.summary.errors,
      report.summary.warnings,
      report.summary.infos,
      report.summary.passed ? 1 : 0,
      JSON.stringify(report)
    );
  }

  list(limit = 20): HistoryRow[] {
    const rows = this.db
      .prepare("SELECT id, timestamp, base_url, errors, warnings, infos, passed FROM scans ORDER BY id DESC LIMIT ?")
      .all(limit) as Array<{
      id: number;
      timestamp: string;
      base_url: string;
      errors: number;
      warnings: number;
      infos: number;
      passed: number;
    }>;
    return rows.map((r) => ({
      id: r.id,
      timestamp: r.timestamp,
      baseUrl: r.base_url,
      errors: r.errors,
      warnings: r.warnings,
      infos: r.infos,
      passed: r.passed === 1,
    }));
  }

  close(): void {
    this.db.close();
  }
}
