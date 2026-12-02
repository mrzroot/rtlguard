import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { VIEWPORT_PRESETS } from "../config.js";
import { analyzeAccessibility } from "../analyzers/a11y.js";
import { analyzeLayout } from "../analyzers/layout.js";
import { analyzeRtlDom, type ScanContext } from "../analyzers/rtl.js";
import { analyzeTypography } from "../analyzers/typography.js";
import { applySuppressions, summarizeFindings } from "../rules/engine.js";
import { compareScreenshots, updateBaselineFromActual } from "../visual/diff.js";
import type {
  Finding,
  LocaleCode,
  PageScanSummary,
  RtlGuardConfig,
  ScanReport,
  ThemeMode,
  ViewportName,
  VisualDiffResult,
} from "../types.js";

export function findChromiumExecutable(): string | undefined {
  if (process.env.RTLGUARD_CHROMIUM_PATH && fs.existsSync(process.env.RTLGUARD_CHROMIUM_PATH)) {
    return process.env.RTLGUARD_CHROMIUM_PATH;
  }
  const cacheBase =
    process.platform === "win32"
      ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "ms-playwright")
      : path.join(os.homedir(), ".cache", "ms-playwright");

  if (!fs.existsSync(cacheBase)) return undefined;
  const dirs = fs
    .readdirSync(cacheBase)
    .filter((d) => d.startsWith("chromium-"))
    .sort()
    .reverse();

  for (const d of dirs) {
    const candidates = [
      path.join(cacheBase, d, "chrome-win64", "chrome.exe"),
      path.join(cacheBase, d, "chrome-win", "chrome.exe"),
      path.join(cacheBase, d, "chrome-linux", "chrome"),
      path.join(cacheBase, d, "chrome-linux64", "chrome"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
  }
  return undefined;
}

export function slugKey(route: string, locale: LocaleCode, theme: ThemeMode, viewport: ViewportName): string {
  const cleanRoute = route === "/" ? "home" : route.replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9_-]+/g, "_");
  return `${cleanRoute}__${locale}__${theme}__${viewport}`;
}

export async function inspectSinglePage(
  page: Page,
  ctx: ScanContext,
  includeA11y = true
): Promise<{ findings: Finding[]; htmlDir: string; htmlLang: string; loadedFonts: string[] }> {
  const rtlRes = await analyzeRtlDom(page, ctx);
  const layoutFindings = await analyzeLayout(page, ctx);
  const typoRes = await analyzeTypography(page, ctx);
  const a11yFindings = includeA11y ? await analyzeAccessibility(page, ctx) : [];

  return {
    findings: [...rtlRes.findings, ...layoutFindings, ...typoRes.findings, ...a11yFindings],
    htmlDir: rtlRes.htmlDir,
    htmlLang: rtlRes.htmlLang,
    loadedFonts: typoRes.loadedFonts,
  };
}

export interface RunScanOptions {
  updateBaselines?: boolean;
  compareVisuals?: boolean;
  includeA11y?: boolean;
}

export async function runScan(cfg: RtlGuardConfig, opts: RunScanOptions = {}): Promise<ScanReport> {
  const executablePath = findChromiumExecutable();
  const browser: Browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const shotsDir = path.join(cfg.outputDir, "screenshots");
  const diffsDir = path.join(cfg.outputDir, "diffs");
  fs.mkdirSync(shotsDir, { recursive: true });

  const allFindings: Finding[] = [];
  const pages: PageScanSummary[] = [];
  const visualDiffs: VisualDiffResult[] = [];

  try {
    for (const viewport of cfg.viewports) {
      const vp = VIEWPORT_PRESETS[viewport];
      for (const locale of cfg.locales) {
        for (const theme of cfg.themes) {
          const context = await browser.newContext({
            viewport: { width: vp.width, height: vp.height },
            locale: locale === "fa" ? "fa-IR" : "en-US",
            colorScheme: theme,
          });
          const page = await context.newPage();

          for (const route of cfg.routes) {
            const targetUrl = new URL(route, cfg.baseUrl);
            if (!targetUrl.searchParams.has("lang")) {
              targetUrl.searchParams.set("lang", locale);
            }
            if (!targetUrl.searchParams.has("theme")) {
              targetUrl.searchParams.set("theme", theme);
            }
            const fullUrl = targetUrl.toString();

            await page.goto(fullUrl, { waitUntil: "networkidle", timeout: 20_000 });
            await page.evaluate(() => document.fonts.ready);

            const key = slugKey(route, locale, theme, viewport);
            const shotPath = path.join(shotsDir, `${key}.png`);
            await page.screenshot({ path: shotPath, fullPage: true });

            const ctx: ScanContext = {
              url: fullUrl,
              locale,
              theme,
              viewport,
              screenshotRef: shotPath,
            };

            const res = await inspectSinglePage(page, ctx, opts.includeA11y ?? true);
            allFindings.push(...res.findings);

            pages.push({
              url: fullUrl,
              locale,
              theme,
              viewport,
              screenshotPath: shotPath,
              htmlDir: res.htmlDir,
              htmlLang: res.htmlLang,
              loadedFonts: res.loadedFonts,
              findingsCount: res.findings.length,
            });

            const baselinePath = path.join(cfg.baselineDir, `${key}.png`);
            if (opts.updateBaselines) {
              updateBaselineFromActual(shotPath, baselinePath);
            } else if (opts.compareVisuals) {
              const diffPath = path.join(diffsDir, `${key}.diff.png`);
              const diffRes = compareScreenshots(
                key,
                baselinePath,
                shotPath,
                diffPath,
                cfg.pixelThreshold,
                cfg.maxDiffRatio
              );
              visualDiffs.push(diffRes);
              if (!diffRes.passed) {
                allFindings.push({
                  ruleId: "visual/screenshot-regression",
                  category: "visual",
                  severity: "error",
                  confidence: "high",
                  url: fullUrl,
                  locale,
                  theme,
                  viewport,
                  selector: "html",
                  screenshotRef: diffRes.diffPath || shotPath,
                  explanation: `Visual diff ${(diffRes.diffRatio * 100).toFixed(2)}% exceeds threshold ${(cfg.maxDiffRatio * 100).toFixed(2)}% (${diffRes.diffPixels} pixels changed).`,
                  suggestedFix: `Inspect diff image or run 'rtlguard baseline update' if the visual change is intentional.`,
                });
              }
            }
          }

          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }

  const { active, suppressedCount } = applySuppressions(allFindings, cfg);
  const summary = summarizeFindings(active, 0);

  return {
    tool: "rtlguard",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
    baseUrl: cfg.baseUrl,
    pages,
    findings: active,
    suppressedCount,
    visualDiffs,
    summary,
  };
}
