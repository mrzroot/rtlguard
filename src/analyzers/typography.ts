import type { Page } from "playwright";
import type { Finding } from "../types.js";
import type { ScanContext } from "./rtl.js";

export async function analyzeTypography(
  page: Page,
  ctx: ScanContext
): Promise<{ findings: Finding[]; loadedFonts: string[] }> {
  const data = await page.evaluate(async () => {
    await document.fonts.ready;
    const loadedFonts: string[] = [];
    const failedFonts: string[] = [];
    document.fonts.forEach((f) => {
      if (f.status === "loaded") {
        if (!loadedFonts.includes(f.family)) loadedFonts.push(f.family);
      } else if (f.status === "error") {
        failedFonts.push(f.family);
      }
    });

    const bodyText = document.body?.innerText || "";
    const hasPersian = /[\u0600-\u06FF]/.test(bodyText);
    const hasArabicYehOrKaf = /[\u064A\u0643]/.test(bodyText); // ي or ك
    const hasLatinDigits = /[0-9]/.test(bodyText);
    const hasPersianDigits = /[۰-۹]/.test(bodyText);

    // Check for raw spaces where Persian ZWNJ is typically required (e.g. "می شود", "های ")
    const brokenZwnjMatches = bodyText.match(/(^|\s)(می|نمی)\s+[آ-ی]+/g) || [];

    // Inspect font-family fallback on Persian text nodes
    const bodyFont = getComputedStyle(document.body).fontFamily || "";

    return {
      loadedFonts,
      failedFonts,
      hasPersian,
      hasArabicYehOrKaf,
      hasMixedNumerals: hasPersian && hasLatinDigits && hasPersianDigits,
      brokenZwnjCount: brokenZwnjMatches.length,
      brokenZwnjSample: brokenZwnjMatches[0]?.trim() || "",
      bodyFont,
    };
  });

  const findings: Finding[] = [];

  for (const ff of data.failedFonts) {
    findings.push({
      ruleId: "typography/font-load-failed",
      category: "typography",
      severity: "error",
      confidence: "high",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: "body",
      screenshotRef: ctx.screenshotRef,
      explanation: `Web font '${ff}' failed to load, causing browser fallback rendering.`,
      suggestedFix: `Self-host '${ff}' WOFF2 files (e.g. @fontsource/vazirmatn) or fix the font URL.`,
    });
  }

  if (data.hasPersian && data.hasArabicYehOrKaf) {
    findings.push({
      ruleId: "typography/arabic-yeh-kaf",
      category: "typography",
      severity: "warning",
      confidence: "high",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: "body",
      screenshotRef: ctx.screenshotRef,
      explanation: `Found non-Persian Arabic characters (ي / ك) in Persian UI copy.`,
      suggestedFix: `Normalize Arabic 'ي'/'ك' to standard Persian 'ی'/'ک' across templates and content.`,
    });
  }

  if (data.hasPersian && data.brokenZwnjCount > 0) {
    findings.push({
      ruleId: "typography/missing-zwnj",
      category: "typography",
      severity: "info",
      confidence: "medium",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: "body",
      screenshotRef: ctx.screenshotRef,
      explanation: `Detected ${data.brokenZwnjCount} prefix(es) separated by space instead of ZWNJ (e.g. "${data.brokenZwnjSample}").`,
      suggestedFix: `Use Zero-Width Non-Joiner (\\u200c) for prefixes like «می‌شود» and «نمی‌کند».`,
    });
  }

  if (ctx.locale === "fa" && data.hasMixedNumerals) {
    findings.push({
      ruleId: "typography/mixed-numeral-systems",
      category: "typography",
      severity: "info",
      confidence: "low",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: "body",
      screenshotRef: ctx.screenshotRef,
      explanation: `Page mixes Persian digits (۰-۹) and ASCII digits (0-9) in Persian locale.`,
      suggestedFix: `Keep code/URLs in ASCII digits inside <code dir="ltr"> and localize prose numbers consistently.`,
    });
  }

  return { findings, loadedFonts: data.loadedFonts };
}
