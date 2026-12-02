import fs from "node:fs";
import path from "node:path";
import type { ScanReport } from "../types.js";

export function writeJsonReport(report: ScanReport, outPath: string): string {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");
  return outPath;
}
