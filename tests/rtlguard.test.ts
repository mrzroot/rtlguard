import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  assertRtlGuard,
  checkRtlGuard,
  defaultConfig,
  findChromiumExecutable,
  runScan,
  ScanHistoryStore,
  toSarif,
  writeHtmlReport,
  writeJsonReport,
  writeSarifReport,
} from "../src/index.js";

let server: http.Server;
let baseUrl = "";
let shiftBrokenBanner = false;

function cleanPersianHtml(lang: string, theme: string): string {
  const dir = lang === "fa" ? "rtl" : "ltr";
  const bg = theme === "dark" ? "#0f172a" : "#ffffff";
  const fg = theme === "dark" ? "#f8fafc" : "#0f172a";
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>Clean RTL Fixture</title>
  <style>
    body { margin: 0; padding: 24px; background: ${bg}; color: ${fg}; font-family: system-ui, sans-serif; }
    .nav { display: flex; gap: 16px; margin-block-end: 16px; }
    .card { padding-inline-start: 16px; border-inline-start: 4px solid #0284c7; text-align: start; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    td, th { padding: 8px; border: 1px solid #cbd5e1; text-align: start; }
  </style>
</head>
<body>
  <nav class="nav">
    <a href="/">${lang === "fa" ? "خانه" : "Home"}</a>
    <a href="/clean">${lang === "fa" ? "گزارش" : "Reports"}</a>
  </nav>
  <main>
    <h1>${lang === "fa" ? "سامانه آزمایشی تمیز فارسی" : "Clean English Fixture"}</h1>
    <div class="card">
      <p>${lang === "fa" ? "این متن به‌درستی با نیم‌فاصله می‌نویسد و جهت‌دهی استاندارد دارد." : "All logical properties are properly configured."}</p>
      <p dir="auto">${lang === "fa" ? 'نسخهٔ <bdi dir="ltr">v1.4.2</bdi> با موفقیت آزمایش شد.' : "Version v1.4.2 verified."}</p>
    </div>
    <form>
      <label for="nameInput">${lang === "fa" ? "نام کاربری" : "Username"}</label>
      <input id="nameInput" type="text" />
      <button type="submit">${lang === "fa" ? "ثبت" : "Submit"}</button>
    </form>
    <table>
      <thead><tr><th>${lang === "fa" ? "عنوان" : "Plan"}</th><th>${lang === "fa" ? "مبلغ" : "Price"}</th></tr></thead>
      <tbody><tr><td>${lang === "fa" ? "اشتراک پایه" : "Basic Plan"}</td><td>${lang === "fa" ? "۲۵۰٬۰۰۰ تومان" : "$10.00"}</td></tr></tbody>
    </table>
  </main>
</body>
</html>`;
}

function brokenRtlHtml(): string {
  const bannerBg = shiftBrokenBanner ? "#1e293b" : "#bae6fd";
  const bannerHeight = shiftBrokenBanner ? "260px" : "50px";
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Broken RTL Fixture</title>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; }
    .broken-box { margin-left: 24px; padding-right: 12px; text-align: left; }
    .overflow-box { width: 1400px; background: #fee2e2; height: 40px; }
    .clipped-text { width: 90px; height: 22px; overflow: hidden; white-space: nowrap; }
    .overlap-a { position: absolute; top: 20px; left: 20px; width: 420px; height: ${bannerHeight}; background: ${bannerBg}; }
    .overlap-b { position: absolute; top: 30px; left: 40px; width: 160px; height: 50px; background: #fecaca; }
  </style>
</head>
<body>
  <div class="broken-box" style="direction: ltr;">سلام دنیا — اين متن عربي و كد فارسی دارد و می شود تست شد با قیمت 1200 و ۲۵۰ تومان</div>
  <p>پروژه React-19/beta روی پورت 3000 اجرا می شود</p>
  <div class="clipped-text">این متن بسیار طولانی برای آزمایش بریدگی افقی است</div>
  <div class="overflow-box">عریض‌تر از صفحه موبایل و دسکتاپ</div>
  <div class="overlap-a">باکس اول</div>
  <div class="overlap-b">باکس دوم همپوشان</div>
  <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" />
</body>
</html>`;
}

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const u = new URL(req.url || "/", "http://127.0.0.1");
    const lang = u.searchParams.get("lang") || "fa";
    const theme = u.searchParams.get("theme") || "light";
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (u.pathname === "/broken") {
      res.end(brokenRtlHtml());
      return;
    }
    res.end(cleanPersianHtml(lang, theme));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address();
  if (addr && typeof addr === "object") {
    baseUrl = `http://127.0.0.1:${addr.port}`;
  }
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe("RTLGUARD Real Browser Analysis Engine", () => {
  it("passes cleanly on properly constructed RTL/LTR light/dark pages with zero false positives", async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "rtlguard-clean-"));
    const cfg = defaultConfig(baseUrl);
    cfg.routes = ["/"];
    cfg.locales = ["fa", "en"];
    cfg.themes = ["light", "dark"];
    cfg.viewports = ["desktop", "mobile"];
    cfg.outputDir = outDir;
    cfg.baselineDir = path.join(outDir, "baselines");

    const report = await runScan(cfg);
    expect(report.pages.length).toBe(8);
    expect(report.summary.errors).toBe(0);
    expect(report.summary.passed).toBe(true);
    fs.rmSync(outDir, { recursive: true, force: true });
  }, 30_000);

  it("detects RTL, PostCSS physical properties, overflow, clipping, overlap, Arabic chars, ZWNJ, and a11y defects", async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "rtlguard-broken-"));
    const cfg = defaultConfig(baseUrl);
    cfg.routes = ["/broken"];
    cfg.locales = ["fa"];
    cfg.themes = ["light"];
    cfg.viewports = ["mobile"];
    cfg.outputDir = outDir;
    cfg.baselineDir = path.join(outDir, "baselines");

    const report = await runScan(cfg);
    const rules = new Set(report.findings.map((f) => f.ruleId));

    expect(rules.has("rtl/missing-html-dir")).toBe(true);
    expect(rules.has("rtl/persian-in-ltr-container")).toBe(true);
    expect(rules.has("rtl/physical-css-property")).toBe(true);
    expect(rules.has("rtl/physical-text-align")).toBe(true);
    expect(rules.has("rtl/unisolated-mixed-bidi")).toBe(true);
    expect(rules.has("layout/horizontal-overflow")).toBe(true);
    expect(rules.has("layout/clipped-content")).toBe(true);
    expect(rules.has("layout/element-overlap")).toBe(true);
    expect(rules.has("typography/arabic-yeh-kaf")).toBe(true);
    expect(rules.has("typography/missing-zwnj")).toBe(true);
    expect(rules.has("typography/mixed-numeral-systems")).toBe(true);
    expect(rules.has("a11y/image-alt")).toBe(true);
    expect(report.summary.passed).toBe(false);

    // Verify HTML, JSON, SARIF outputs and SQLite history
    const jsonP = writeJsonReport(report, path.join(outDir, "report.json"));
    const sarifP = writeSarifReport(report, path.join(outDir, "report.sarif"));
    const htmlP = writeHtmlReport(report, path.join(outDir, "report.html"));
    expect(fs.existsSync(jsonP)).toBe(true);
    expect(toSarif(report).version).toBe("2.1.0");
    expect(fs.readFileSync(sarifP, "utf8")).toContain("rtl/missing-html-dir");
    expect(fs.readFileSync(htmlP, "utf8")).toContain("RTLGUARD Inspection Report");

    const hist = new ScanHistoryStore(path.join(outDir, "history.db"));
    hist.record(report);
    expect(hist.list().length).toBe(1);
    hist.close();

    // Test suppression rules
    cfg.suppressions = [
      { ruleId: "layout/horizontal-overflow" },
      { ruleId: "a11y/image-alt" },
    ];
    const suppressedReport = await runScan(cfg);
    expect(suppressedReport.suppressedCount).toBeGreaterThanOrEqual(2);
    expect(suppressedReport.findings.some((f) => f.ruleId === "layout/horizontal-overflow")).toBe(false);

    fs.rmSync(outDir, { recursive: true, force: true });
  }, 30_000);

  it("captures baselines and detects pixel regressions via pixelmatch", async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "rtlguard-vis-"));
    const cfg = defaultConfig(baseUrl);
    cfg.routes = ["/broken"];
    cfg.locales = ["fa"];
    cfg.themes = ["light"];
    cfg.viewports = ["desktop"];
    cfg.outputDir = outDir;
    cfg.baselineDir = path.join(outDir, "baselines");

    shiftBrokenBanner = false;
    await runScan(cfg, { updateBaselines: true, includeA11y: false });

    const cleanCompare = await runScan(cfg, { compareVisuals: true, includeA11y: false });
    expect(cleanCompare.visualDiffs[0]?.passed).toBe(true);

    shiftBrokenBanner = true;
    const regressed = await runScan(cfg, { compareVisuals: true, includeA11y: false });
    shiftBrokenBanner = false;
    expect(regressed.visualDiffs[0]?.passed).toBe(false);
    expect(regressed.visualDiffs[0]?.diffPixels).toBeGreaterThan(0);

    fs.rmSync(outDir, { recursive: true, force: true });
  }, 30_000);

  it("integrates directly into Playwright tests via checkRtlGuard and assertRtlGuard", async () => {
    const executablePath = findChromiumExecutable();
    const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

    await page.goto(`${baseUrl}/?lang=fa&theme=light`);
    const cleanFindings = await assertRtlGuard(page, { locale: "fa", viewport: "desktop" });
    expect(cleanFindings.filter((f) => f.severity === "error")).toHaveLength(0);

    await page.goto(`${baseUrl}/broken`);
    const brokenRes = await checkRtlGuard(page, { locale: "fa", viewport: "desktop" });
    expect(brokenRes.passed).toBe(false);
    await expect(assertRtlGuard(page, { locale: "fa", viewport: "desktop" })).rejects.toThrow(/RTLGUARD failed/);

    await browser.close();
  }, 30_000);
});
