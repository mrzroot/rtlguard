import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { RtlGuardConfig, ViewportName, ViewportSpec } from "./types.js";

export const VIEWPORT_PRESETS: Record<ViewportName, ViewportSpec> = {
  mobile: { name: "mobile", width: 390, height: 844 },
  desktop: { name: "desktop", width: 1280, height: 800 },
};

export function defaultConfig(baseUrl = "http://localhost:3000"): RtlGuardConfig {
  return {
    baseUrl,
    routes: ["/"],
    locales: ["fa"],
    themes: ["light"],
    viewports: ["desktop", "mobile"],
    outputDir: ".rtlguard/reports",
    baselineDir: ".rtlguard/baselines",
    pixelThreshold: 0.12,
    maxDiffRatio: 0.01,
    disabledRules: [],
    suppressions: [],
  };
}

export async function loadConfig(configPath?: string): Promise<RtlGuardConfig> {
  if (!configPath) {
    const candidates = ["rtlguard.config.ts", "rtlguard.config.mjs", "rtlguard.config.json"];
    for (const c of candidates) {
      if (fs.existsSync(c)) {
        configPath = c;
        break;
      }
    }
  }
  if (!configPath) {
    return defaultConfig();
  }
  const abs = path.resolve(configPath);
  if (abs.endsWith(".json")) {
    const raw = JSON.parse(fs.readFileSync(abs, "utf8")) as Partial<RtlGuardConfig>;
    return { ...defaultConfig(raw.baseUrl), ...raw };
  }
  // Support .mjs/.js and TypeScript config via tsx/import
  const mod = (await import(pathToFileURL(abs).href)) as { default?: Partial<RtlGuardConfig> };
  const raw = mod.default ?? {};
  return { ...defaultConfig(raw.baseUrl), ...raw };
}
