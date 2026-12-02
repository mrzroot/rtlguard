import fs from "node:fs";
import path from "node:path";
import type { ScanReport } from "../types.js";

function esc(s: string): string {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function imgDataUri(filePath?: string): string {
  if (!filePath || !fs.existsSync(filePath)) return "";
  const b64 = fs.readFileSync(filePath).toString("base64");
  return `data:image/png;base64,${b64}`;
}

export function renderHtmlReport(report: ScanReport): string {
  const rows = report.findings
    .map(
      (f) => `
      <tr>
        <td><span class="sev sev-${esc(f.severity)}">${esc(f.severity)}</span></td>
        <td class="mono">${esc(f.ruleId)}</td>
        <td class="mono">${esc(f.selector)}</td>
        <td>${esc(f.locale)} / ${esc(f.viewport)} / ${esc(f.theme)}</td>
        <td>${esc(f.explanation)}<br><small style="color:#0f766e">${esc(f.suggestedFix)}</small></td>
      </tr>`
    )
    .join("");

  const gallery = report.pages
    .map((p) => {
      const uri = imgDataUri(p.screenshotPath);
      return `
      <div class="shot">
        <div><strong>${esc(p.url)}</strong> (${esc(p.locale)} · ${esc(p.viewport)} · ${esc(p.theme)})</div>
        <div class="mono" style="font-size:12px;color:#475569">dir=${esc(p.htmlDir)} lang=${esc(p.htmlLang)} findings=${p.findingsCount}</div>
        ${uri ? `<img src="${uri}" alt="${esc(p.url)}" />` : ""}
      </div>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>RTLGUARD Scan Report</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; background: #f8fafc; color: #0f172a; }
    .cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin: 18px 0; }
    .card { background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; }
    table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #cbd5e1; }
    th, td { padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 13px; vertical-align: top; }
    th { background: #f1f5f9; }
    .mono { font-family: ui-monospace, monospace; }
    .sev { padding: 2px 8px; border-radius: 999px; font-weight: 600; font-size: 11px; text-transform: uppercase; }
    .sev-error { background: #fee2e2; color: #b91c1c; }
    .sev-warning { background: #fef3c7; color: #b45309; }
    .sev-info { background: #e0f2fe; color: #0369a1; }
    .shot { background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; margin-bottom: 14px; }
    .shot img { max-width: 100%; border: 1px solid #e2e8f0; margin-top: 8px; border-radius: 6px; }
  </style>
</head>
<body>
  <h1>RTLGUARD Inspection Report</h1>
  <p>Base URL: <code class="mono">${esc(report.baseUrl)}</code> · Generated: ${esc(report.timestamp)}</p>
  <div class="cards">
    <div class="card"><div>Errors</div><h2>${report.summary.errors}</h2></div>
    <div class="card"><div>Warnings</div><h2>${report.summary.warnings}</h2></div>
    <div class="card"><div>Infos</div><h2>${report.summary.infos}</h2></div>
    <div class="card"><div>Pages Scanned</div><h2>${report.pages.length}</h2></div>
  </div>
  <h2>Findings (${report.findings.length})</h2>
  <table>
    <thead><tr><th>Severity</th><th>Rule</th><th>Selector</th><th>Matrix</th><th>Explanation & Fix</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5">Zero findings detected.</td></tr>'}</tbody>
  </table>
  <h2>Captured Screenshots</h2>
  ${gallery}
</body>
</html>`;
}

export function writeHtmlReport(report: ScanReport, outPath: string): string {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, renderHtmlReport(report), "utf8");
  return outPath;
}
