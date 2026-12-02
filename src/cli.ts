#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { Command } from "commander";
import { runScan } from "./browser/runner.js";
import { defaultConfig, loadConfig } from "./config.js";
import { writeHtmlReport } from "./reporters/html.js";
import { writeJsonReport } from "./reporters/json.js";
import { writeSarifReport } from "./reporters/sarif.js";
import { ScanHistoryStore } from "./storage/history.js";
import type { LocaleCode, ScanReport, ThemeMode, ViewportName } from "./types.js";

const program = new Command();

program
  .name("rtlguard")
  .description("RTLGUARD — The Automated Persian Web Quality Engine")
  .version("0.1.0");

program
  .command("init")
  .description("Create a starter rtlguard.config.ts file")
  .option("-o, --output <path>", "Config path", "rtlguard.config.ts")
  .action((opts: { output: string }) => {
    const content = `export default {
  baseUrl: "http://localhost:3000",
  routes: ["/"],
  locales: ["fa", "en"],
  themes: ["light", "dark"],
  viewports: ["desktop", "mobile"],
  outputDir: ".rtlguard/reports",
  baselineDir: ".rtlguard/baselines",
  pixelThreshold: 0.12,
  maxDiffRatio: 0.01,
  disabledRules: [],
  suppressions: []
};
`;
    fs.writeFileSync(opts.output, content, "utf8");
    console.log(`Initialized ${opts.output}`);
  });

program
  .command("scan")
  .description("Scan target web pages in real Chromium and detect Persian/RTL/layout/typography defects")
  .option("-u, --url <url>", "Target base URL")
  .option("-c, --config <path>", "Path to rtlguard.config.ts or .json")
  .option("-l, --locales <list>", "Comma-separated locales (fa,en)")
  .option("-v, --viewports <list>", "Comma-separated viewports (mobile,desktop)")
  .option("-t, --themes <list>", "Comma-separated themes (light,dark)")
  .option("-r, --routes <list>", "Comma-separated routes")
  .option("-o, --output <dir>", "Output directory")
  .option("--compare", "Compare screenshots against baselines", false)
  .action(async (opts: {
    url?: string;
    config?: string;
    locales?: string;
    viewports?: string;
    themes?: string;
    routes?: string;
    output?: string;
    compare?: boolean;
  }) => {
    const cfg = opts.config ? await loadConfig(opts.config) : defaultConfig(opts.url || "http://localhost:3000");
    if (opts.url) cfg.baseUrl = opts.url;
    if (opts.locales) cfg.locales = opts.locales.split(",") as LocaleCode[];
    if (opts.viewports) cfg.viewports = opts.viewports.split(",") as ViewportName[];
    if (opts.themes) cfg.themes = opts.themes.split(",") as ThemeMode[];
    if (opts.routes) cfg.routes = opts.routes.split(",");
    if (opts.output) cfg.outputDir = opts.output;

    const report = await runScan(cfg, { compareVisuals: opts.compare });
    const jsonOut = writeJsonReport(report, path.join(cfg.outputDir, "report.json"));
    const sarifOut = writeSarifReport(report, path.join(cfg.outputDir, "report.sarif"));
    const htmlOut = writeHtmlReport(report, path.join(cfg.outputDir, "report.html"));

    const hist = new ScanHistoryStore(path.join(cfg.outputDir, "history.db"));
    hist.record(report);
    hist.close();

    console.log(
      `RTLGUARD scan complete: pages=${report.pages.length} errors=${report.summary.errors} warnings=${report.summary.warnings} infos=${report.summary.infos}`
    );
    console.log(`Reports: ${jsonOut}, ${sarifOut}, ${htmlOut}`);
    if (!report.summary.passed) {
      process.exitCode = 1;
    }
  });

const baselineCmd = program.command("baseline").description("Manage visual regression screenshot baselines");

baselineCmd
  .command("update")
  .description("Capture and update baseline screenshots from current app")
  .option("-u, --url <url>", "Target base URL")
  .option("-c, --config <path>", "Config path")
  .action(async (opts: { url?: string; config?: string }) => {
    const cfg = await loadConfig(opts.config);
    if (opts.url) cfg.baseUrl = opts.url;
    const report = await runScan(cfg, { updateBaselines: true });
    writeJsonReport(report, path.join(cfg.outputDir, "report.json"));
    console.log(`Updated ${report.pages.length} baseline screenshot(s) in ${cfg.baselineDir}`);
  });

program
  .command("compare")
  .description("Run scan and compare screenshots against saved baselines")
  .option("-u, --url <url>", "Target base URL")
  .option("-c, --config <path>", "Config path")
  .action(async (opts: { url?: string; config?: string }) => {
    const cfg = await loadConfig(opts.config);
    if (opts.url) cfg.baseUrl = opts.url;
    const report = await runScan(cfg, { compareVisuals: true });
    writeJsonReport(report, path.join(cfg.outputDir, "report.json"));
    writeHtmlReport(report, path.join(cfg.outputDir, "report.html"));
    const failed = report.visualDiffs.filter((d) => !d.passed).length;
    console.log(`Compared ${report.visualDiffs.length} screenshot(s): ${failed} regression(s)`);
    if (failed > 0) process.exitCode = 1;
  });

program
  .command("report")
  .description("Render HTML, JSON, or SARIF report from the latest scan")
  .option("-f, --format <fmt>", "html | json | sarif", "html")
  .option("-i, --input <path>", "Input JSON report path", ".rtlguard/reports/report.json")
  .option("-o, --output <path>", "Output report file path")
  .action((opts: { format: string; input: string; output?: string }) => {
    if (!fs.existsSync(opts.input)) {
      console.error(`Report not found: ${opts.input}`);
      process.exit(1);
    }
    const report = JSON.parse(fs.readFileSync(opts.input, "utf8")) as ScanReport;
    const fmt = opts.format.toLowerCase();
    const out = opts.output || path.join(path.dirname(opts.input), `report.${fmt}`);
    if (fmt === "html") writeHtmlReport(report, out);
    else if (fmt === "sarif") writeSarifReport(report, out);
    else writeJsonReport(report, out);
    console.log(`Wrote ${fmt.toUpperCase()} report to ${out}`);
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(err);
  process.exit(1);
});
