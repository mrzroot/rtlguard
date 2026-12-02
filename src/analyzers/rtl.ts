import postcss from "postcss";
import type { Page } from "playwright";
import type { Finding, LocaleCode, ThemeMode, ViewportName } from "../types.js";

const PHYSICAL_PROP_MAP: Record<string, string> = {
  "margin-left": "margin-inline-start",
  "margin-right": "margin-inline-end",
  "padding-left": "padding-inline-start",
  "padding-right": "padding-inline-end",
  "border-left": "border-inline-start",
  "border-right": "border-inline-end",
  left: "inset-inline-start",
  right: "inset-inline-end",
};

export interface ScanContext {
  url: string;
  locale: LocaleCode;
  theme: ThemeMode;
  viewport: ViewportName;
  screenshotRef?: string;
}

export function analyzeCssTextWithPostCSS(cssText: string, ctx: ScanContext): Finding[] {
  const findings: Finding[] = [];
  if (!cssText.trim()) return findings;

  let root: postcss.Root;
  try {
    root = postcss.parse(cssText);
  } catch {
    return findings;
  }

  root.walkRules((rule) => {
    rule.walkDecls((decl) => {
      const prop = decl.prop.toLowerCase();
      if (prop in PHYSICAL_PROP_MAP && decl.value !== "0" && decl.value !== "0px" && decl.value !== "auto") {
        findings.push({
          ruleId: "rtl/physical-css-property",
          category: "rtl",
          severity: "warning",
          confidence: "high",
          url: ctx.url,
          locale: ctx.locale,
          theme: ctx.theme,
          viewport: ctx.viewport,
          selector: rule.selector,
          screenshotRef: ctx.screenshotRef,
          explanation: `Physical CSS property '${prop}: ${decl.value}' does not mirror automatically in RTL layouts.`,
          suggestedFix: `Replace '${prop}' with logical property '${PHYSICAL_PROP_MAP[prop]}'.`,
        });
      }
      if (prop === "text-align" && (decl.value === "left" || decl.value === "right")) {
        findings.push({
          ruleId: "rtl/physical-text-align",
          category: "rtl",
          severity: "warning",
          confidence: "medium",
          url: ctx.url,
          locale: ctx.locale,
          theme: ctx.theme,
          viewport: ctx.viewport,
          selector: rule.selector,
          screenshotRef: ctx.screenshotRef,
          explanation: `Physical 'text-align: ${decl.value}' may misalign Persian or English text when switching direction.`,
          suggestedFix: `Use logical 'text-align: start' or 'text-align: end'.`,
        });
      }
    });
  });
  return findings;
}

export async function analyzeRtlDom(page: Page, ctx: ScanContext): Promise<{ findings: Finding[]; htmlDir: string; htmlLang: string }> {
  const domData = await page.evaluate(() => {
    const html = document.documentElement;
    const htmlDir = (html.getAttribute("dir") || getComputedStyle(html).direction || "").toLowerCase();
    const htmlLang = (html.getAttribute("lang") || "").toLowerCase();
    const bodyText = document.body?.innerText || "";
    const hasPersian = /[\u0600-\u06FF]/.test(bodyText);

    // Collect inline styles & style tag text for PostCSS physical-property analysis
    const styleTags = Array.from(document.querySelectorAll("style"))
      .map((s) => s.textContent || "")
      .join("\n");

    // Check blocks containing Persian text whose computed direction is LTR, and mixed-script bidi containers
    const persianWrongDir: { selector: string; sample: string }[] = [];
    const bidiUnisolated: { selector: string; sample: string }[] = [];

    const candidates = document.querySelectorAll("p, h1, h2, h3, h4, span, a, button, label, li, td, th, div");
    for (const el of Array.from(candidates)) {
      if (el.children.length > 0 && el.tagName.toLowerCase() === "div") continue;
      const text = (el.textContent || "").trim();
      if (!text) continue;
      const cs = getComputedStyle(el);
      const hasFa = /[\u0600-\u06FF]/.test(text);
      const hasLat = /[A-Za-z]{2,}/.test(text);
      const cls = Array.from(el.classList).slice(0, 2).join(".");
      const sel = el.id ? `#${el.id}` : cls ? `${el.tagName.toLowerCase()}.${cls}` : el.tagName.toLowerCase();

      if (hasFa && cs.direction === "ltr" && persianWrongDir.length < 15) {
        persianWrongDir.push({ selector: sel, sample: text.slice(0, 50) });
      }
      if (
        hasFa &&
        hasLat &&
        /[+\-/:()0-9]/.test(text) &&
        el.getAttribute("dir") !== "auto" &&
        !el.querySelector("[dir], bdi") &&
        bidiUnisolated.length < 15
      ) {
        bidiUnisolated.push({ selector: sel, sample: text.slice(0, 60) });
      }
    }

    return { htmlDir, htmlLang, hasPersian, styleTags, persianWrongDir, bidiUnisolated };
  });

  const findings: Finding[] = [];

  if (ctx.locale === "fa" || (domData.hasPersian && !domData.htmlLang.startsWith("en"))) {
    if (domData.htmlDir !== "rtl") {
      findings.push({
        ruleId: "rtl/missing-html-dir",
        category: "rtl",
        severity: "error",
        confidence: "high",
        url: ctx.url,
        locale: ctx.locale,
        theme: ctx.theme,
        viewport: ctx.viewport,
        selector: "html",
        screenshotRef: ctx.screenshotRef,
        explanation: `Persian content detected, but <html dir="${domData.htmlDir || "unset"}"> is not set to "rtl".`,
        suggestedFix: `Set <html lang="fa" dir="rtl"> on the root document element.`,
      });
    }
    if (!domData.htmlLang.startsWith("fa")) {
      findings.push({
        ruleId: "rtl/missing-html-lang",
        category: "rtl",
        severity: "warning",
        confidence: "high",
        url: ctx.url,
        locale: ctx.locale,
        theme: ctx.theme,
        viewport: ctx.viewport,
        selector: "html",
        screenshotRef: ctx.screenshotRef,
        explanation: `Expected Persian locale lang="fa", found lang="${domData.htmlLang || "unset"}".`,
        suggestedFix: `Set lang="fa" on <html> when rendering Persian UI.`,
      });
    }
  }

  for (const item of domData.persianWrongDir) {
    findings.push({
      ruleId: "rtl/persian-in-ltr-container",
      category: "rtl",
      severity: "error",
      confidence: "high",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: item.selector,
      screenshotRef: ctx.screenshotRef,
      explanation: `Persian text "${item.sample}" is rendered inside a container with computed direction: ltr.`,
      suggestedFix: `Add dir="rtl" or dir="auto" (or inherit RTL from root) on '${item.selector}'.`,
    });
  }

  for (const item of domData.bidiUnisolated) {
    findings.push({
      ruleId: "rtl/unisolated-mixed-bidi",
      category: "rtl",
      severity: "info",
      confidence: "medium",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: item.selector,
      screenshotRef: ctx.screenshotRef,
      explanation: `Mixed Persian/Latin text with punctuation/numbers ("${item.sample}") lacks bidi isolation.`,
      suggestedFix: `Wrap embedded LTR tokens in <bdi> or apply 'unicode-bidi: isolate' / dir="auto".`,
    });
  }

  findings.push(...analyzeCssTextWithPostCSS(domData.styleTags, ctx));
  return { findings, htmlDir: domData.htmlDir, htmlLang: domData.htmlLang };
}
