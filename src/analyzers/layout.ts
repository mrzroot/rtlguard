import type { Page } from "playwright";
import type { Finding } from "../types.js";
import type { ScanContext } from "./rtl.js";

export async function analyzeLayout(page: Page, ctx: ScanContext): Promise<Finding[]> {
  const metrics = await page.evaluate(() => {
    const docEl = document.documentElement;
    const vw = window.innerWidth;
    const overflowPx = Math.max(0, docEl.scrollWidth - docEl.clientWidth);

    const clipped: { selector: string; detail: string }[] = [];
    const offscreen: { selector: string; detail: string }[] = [];
    const overlaps: { selector: string; detail: string }[] = [];

    const elements = Array.from(new Set(document.querySelectorAll("h1, h2, h3, p, button, a, input, label, td, th, div, span")));
    const boxes: { selector: string; rect: DOMRect; el: Element }[] = [];

    for (const el of elements) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const cls = Array.from(el.classList).slice(0, 2).join(".");
      const sel = el.id ? `#${el.id}` : cls ? `${el.tagName.toLowerCase()}.${cls}` : el.tagName.toLowerCase();

      if (el.tagName.toLowerCase() !== "div" || el.children.length === 0) {
        boxes.push({ selector: sel, rect: r, el });
      }

      // Text / horizontal or vertical clipping detection
      if (
        (cs.overflowX === "hidden" || cs.overflowX === "clip") &&
        el.scrollWidth > el.clientWidth + 2 &&
        clipped.length < 15
      ) {
        clipped.push({
          selector: sel,
          detail: `scrollWidth=${el.scrollWidth}px > clientWidth=${el.clientWidth}px`,
        });
      }
      if (
        (cs.overflowY === "hidden" || cs.overflowY === "clip") &&
        el.scrollHeight > el.clientHeight + 3 &&
        clipped.length < 15
      ) {
        clipped.push({
          selector: sel,
          detail: `scrollHeight=${el.scrollHeight}px > clientHeight=${el.clientHeight}px`,
        });
      }

      // Off-screen check
      if ((r.right > vw + 4 || r.left < -4) && offscreen.length < 15) {
        offscreen.push({
          selector: sel,
          detail: `bounds [${Math.round(r.left)}, ${Math.round(r.right)}] exceed viewport width ${vw}px`,
        });
      }
    }

    // Sibling overlap check (only for interactive/leaf elements that are siblings, avoiding parent-child containment)
    for (let i = 0; i < Math.min(boxes.length, 60); i++) {
      for (let j = i + 1; j < Math.min(boxes.length, 60); j++) {
        const a = boxes[i];
        const b = boxes[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const xOverlap = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const yOverlap = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (xOverlap > 6 && yOverlap > 6 && overlaps.length < 10) {
          overlaps.push({
            selector: `${a.selector} <> ${b.selector}`,
            detail: `overlap ${Math.round(xOverlap)}x${Math.round(yOverlap)}px`,
          });
        }
      }
    }

    return { overflowPx, vw, clipped, offscreen, overlaps };
  });

  const findings: Finding[] = [];

  if (metrics.overflowPx > 2) {
    findings.push({
      ruleId: "layout/horizontal-overflow",
      category: "layout",
      severity: "error",
      confidence: "high",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: "html",
      screenshotRef: ctx.screenshotRef,
      explanation: `Document overflows horizontally by ${metrics.overflowPx}px at viewport width ${metrics.vw}px.`,
      suggestedFix: `Use responsive containers, flex-wrap, or max-width: 100% and fix fixed-width RTL offsets.`,
    });
  }

  for (const c of metrics.clipped) {
    findings.push({
      ruleId: "layout/clipped-content",
      category: "layout",
      severity: "error",
      confidence: "high",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: c.selector,
      screenshotRef: ctx.screenshotRef,
      explanation: `Content inside '${c.selector}' is clipped (${c.detail}).`,
      suggestedFix: `Allow height/width to grow or remove restrictive overflow: hidden on '${c.selector}'.`,
    });
  }

  for (const o of metrics.offscreen) {
    findings.push({
      ruleId: "layout/offscreen-element",
      category: "layout",
      severity: "warning",
      confidence: "medium",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: o.selector,
      screenshotRef: ctx.screenshotRef,
      explanation: `Element '${o.selector}' extends outside viewport (${o.detail}).`,
      suggestedFix: `Check physical positioning or negative RTL margins on '${o.selector}'.`,
    });
  }

  for (const ov of metrics.overlaps) {
    findings.push({
      ruleId: "layout/element-overlap",
      category: "layout",
      severity: "error",
      confidence: "medium",
      url: ctx.url,
      locale: ctx.locale,
      theme: ctx.theme,
      viewport: ctx.viewport,
      selector: ov.selector,
      screenshotRef: ctx.screenshotRef,
      explanation: `Sibling elements overlap visually (${ov.detail}).`,
      suggestedFix: `Adjust spacing/flex/grid alignment so elements do not collide in ${ctx.viewport} view.`,
    });
  }

  return findings;
}
