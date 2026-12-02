import fs from "node:fs";
import path from "node:path";
import type { ScanReport } from "../types.js";

export function toSarif(report: ScanReport): Record<string, unknown> {
  const ruleIds = Array.from(new Set(report.findings.map((f) => f.ruleId)));
  return {
    $schema: "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/main/sarif-2.1/schema/sarif-schema-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "RTLGUARD",
            version: report.version,
            informationUri: "https://github.com/mrzroot/rtlguard",
            rules: ruleIds.map((id) => ({ id })),
          },
        },
        results: report.findings.map((f) => ({
          ruleId: f.ruleId,
          level: f.severity === "error" ? "error" : f.severity === "warning" ? "warning" : "note",
          message: {
            text: `${f.explanation} Fix: ${f.suggestedFix}`,
          },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: f.url },
              },
              logicalLocations: [
                {
                  name: f.selector,
                  kind: "element",
                },
              ],
            },
          ],
          properties: {
            locale: f.locale,
            theme: f.theme,
            viewport: f.viewport,
            confidence: f.confidence,
            screenshotRef: f.screenshotRef,
          },
        })),
      },
    ],
  };
}

export function writeSarifReport(report: ScanReport, outPath: string): string {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(toSarif(report), null, 2), "utf8");
  return outPath;
}
