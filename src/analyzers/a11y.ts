import fs from "node:fs";
import { createRequire } from "node:module";
import type { Page } from "playwright";
import type { Finding } from "../types.js";
import type { ScanContext } from "./rtl.js";

const require = createRequire(import.meta.url);
let cachedAxeSource: string | null = null;

function getAxeSource(): string {
  if (!cachedAxeSource) {
    const axePath = require.resolve("axe-core/axe.min.js");
    cachedAxeSource = fs.readFileSync(axePath, "utf8");
  }
  return cachedAxeSource;
}

export async function analyzeAccessibility(page: Page, ctx: ScanContext): Promise<Finding[]> {
  await page.addScriptTag({ content: getAxeSource() });
  const results = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (opts: unknown) => Promise<{ violations: Array<{ id: string; impact?: string; help: string; helpUrl: string; nodes: Array<{ target: string[] }> }> }> } }).axe;
    return axe.run({
      runOnly: {
        type: "rule",
        values: ["html-has-lang", "html-lang-valid", "valid-lang", "document-title", "image-alt", "label", "button-name"],
      },
    });
  });

  const findings: Finding[] = [];
  for (const v of results.violations) {
    const firstTarget = v.nodes[0]?.target?.join(" ") || "html";
    findings.push({
      ruleId: `a11y/${v.id}`,
      category: "a11y",
      severity: v.impact === "critical" || v.impact === "serious" ? "error" : "warning",
      confidence: "high",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: firstTarget,
      screenshotRef: ctx.screenshotRef,
      explanation: `${v.help} (${v.nodes.length} node(s))`,
      suggestedFix: `See axe-core guidance: ${v.helpUrl}`,
    });
  }
  return findings;
}
