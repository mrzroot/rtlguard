import type { Finding, RtlGuardConfig, ScanReport } from "../types.js";

export function applySuppressions(
  findings: Finding[],
  cfg: Pick<RtlGuardConfig, "disabledRules" | "suppressions">
): { active: Finding[]; suppressedCount: number } {
  const disabled = new Set(cfg.disabledRules || []);
  const active: Finding[] = [];
  let suppressedCount = 0;

  for (const f of findings) {
    if (disabled.has(f.ruleId)) {
      suppressedCount++;
      continue;
    }
    const matched = (cfg.suppressions || []).some((sup) => {
      if (sup.ruleId !== f.ruleId) return false;
      if (sup.selector && !f.selector.includes(sup.selector)) return false;
      if (sup.urlPattern && !f.url.includes(sup.urlPattern)) return false;
      return true;
    });
    if (matched) {
      suppressedCount++;
      continue;
    }
    active.push(f);
  }

  return { active, suppressedCount };
}

export function summarizeFindings(findings: Finding[], visualFailures = 0): ScanReport["summary"] {
  let errors = visualFailures;
  let warnings = 0;
  let infos = 0;
  for (const f of findings) {
    if (f.severity === "error") errors++;
    else if (f.severity === "warning") warnings++;
    else infos++;
  }
  return {
    errors,
    warnings,
    infos,
    passed: errors === 0,
  };
}
