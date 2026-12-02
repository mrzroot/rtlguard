import type { Page } from "playwright";
import { inspectSinglePage } from "../browser/runner.js";
import { applySuppressions, summarizeFindings } from "../rules/engine.js";
import type { Finding, LocaleCode, SuppressionRule, ThemeMode, ViewportName } from "../types.js";

export interface AssertRtlGuardOptions {
  locale?: LocaleCode;
  theme?: ThemeMode;
  viewport?: ViewportName;
  includeA11y?: boolean;
  disabledRules?: string[];
  suppressions?: SuppressionRule[];
  failOnSeverity?: "error" | "warning";
}

export async function checkRtlGuard(page: Page, options: AssertRtlGuardOptions = {}): Promise<{
  findings: Finding[];
  suppressedCount: number;
  passed: boolean;
}> {
  const res = await inspectSinglePage(
    page,
    {
      url: page.url(),
      locale: options.locale ?? "fa",
      theme: options.theme ?? "light",
      viewport: options.viewport ?? "desktop",
    },
    options.includeA11y ?? true
  );
  const { active, suppressedCount } = applySuppressions(res.findings, {
    disabledRules: options.disabledRules ?? [],
    suppressions: options.suppressions ?? [],
  });
  const failLevel = options.failOnSeverity ?? "error";
  const hasBlocking = active.some((f) =>
    failLevel === "warning" ? f.severity === "error" || f.severity === "warning" : f.severity === "error"
  );
  return { findings: active, suppressedCount, passed: !hasBlocking };
}

export async function assertRtlGuard(page: Page, options: AssertRtlGuardOptions = {}): Promise<Finding[]> {
  const result = await checkRtlGuard(page, options);
  if (!result.passed) {
    const summary = summarizeFindings(result.findings);
    const lines = result.findings
      .map((f) => `[${f.severity}] ${f.ruleId} (${f.selector}): ${f.explanation}`)
      .join("\n");
    throw new Error(`RTLGUARD failed (errors=${summary.errors}, warnings=${summary.warnings}):\n${lines}`);
  }
  return result.findings;
}
