export type Severity = "error" | "warning" | "info";
export type Confidence = "high" | "medium" | "low";
export type LocaleCode = "fa" | "en";
export type ThemeMode = "light" | "dark";
export type ViewportName = "mobile" | "desktop";

export interface ViewportSpec {
  name: ViewportName;
  width: number;
  height: number;
}

export interface SuppressionRule {
  ruleId: string;
  selector?: string;
  urlPattern?: string;
  reason?: string;
}

export interface RtlGuardConfig {
  baseUrl: string;
  routes: string[];
  locales: LocaleCode[];
  themes: ThemeMode[];
  viewports: ViewportName[];
  outputDir: string;
  baselineDir: string;
  pixelThreshold: number;
  maxDiffRatio: number;
  disabledRules: string[];
  suppressions: SuppressionRule[];
}

export interface Finding {
  ruleId: string;
  category: "rtl" | "layout" | "typography" | "a11y" | "visual";
  severity: Severity;
  confidence: Confidence;
  url: string;
  locale: LocaleCode;
  theme: ThemeMode;
  viewport: ViewportName;
  selector: string;
  screenshotRef?: string;
  explanation: string;
  suggestedFix: string;
  suppressed?: boolean;
}

export interface VisualDiffResult {
  key: string;
  baselinePath: string;
  actualPath: string;
  diffPath?: string;
  diffPixels: number;
  totalPixels: number;
  diffRatio: number;
  passed: boolean;
  missingBaseline?: boolean;
}

export interface PageScanSummary {
  url: string;
  locale: LocaleCode;
  theme: ThemeMode;
  viewport: ViewportName;
  screenshotPath: string;
  htmlDir: string;
  htmlLang: string;
  loadedFonts: string[];
  findingsCount: number;
}

export interface ScanReport {
  tool: "rtlguard";
  version: string;
  timestamp: string;
  baseUrl: string;
  pages: PageScanSummary[];
  findings: Finding[];
  suppressedCount: number;
  visualDiffs: VisualDiffResult[];
  summary: {
    errors: number;
    warnings: number;
    infos: number;
    passed: boolean;
  };
}
