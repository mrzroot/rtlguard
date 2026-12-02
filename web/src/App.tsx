import React, { useEffect, useState } from "react";
import {
  Eye,
  FileJson,
  Languages,
  ScanSearch,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { dict, Lang } from "./i18n";
import { InspectionLab } from "./InspectionLab";

interface FindingItem {
  ruleId: string;
  category: string;
  severity: "error" | "warning" | "info";
  confidence: string;
  url: string;
  locale: string;
  theme: string;
  viewport: string;
  selector: string;
  explanation: string;
  suggestedFix: string;
}

const findingTextFields = [
  "ruleId", "category", "confidence", "url", "locale", "theme", "viewport",
  "selector", "explanation", "suggestedFix",
] as const;

function isFinding(value: unknown): value is FindingItem {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  return findingTextFields.every((field) => typeof entry[field] === "string") &&
    typeof entry.severity === "string" && ["error", "warning", "info"].includes(entry.severity);
}

const SAMPLE_FINDINGS: FindingItem[] = [
  {
    ruleId: "rtl/missing-html-dir",
    category: "rtl",
    severity: "error",
    confidence: "high",
    url: "http://localhost:3000/checkout?lang=fa",
    locale: "fa",
    theme: "light",
    viewport: "mobile",
    selector: "html",
    explanation: 'Persian content detected, but <html dir="ltr"> is not set to "rtl".',
    suggestedFix: 'Set <html lang="fa" dir="rtl"> on the root document element.',
  },
  {
    ruleId: "rtl/physical-css-property",
    category: "rtl",
    severity: "warning",
    confidence: "high",
    url: "http://localhost:3000/checkout?lang=fa",
    locale: "fa",
    theme: "light",
    viewport: "desktop",
    selector: ".sidebar-badge",
    explanation: "Physical CSS property 'margin-left: 24px' does not mirror automatically in RTL layouts.",
    suggestedFix: "Replace 'margin-left' with logical property 'margin-inline-start'.",
  },
  {
    ruleId: "layout/clipped-content",
    category: "layout",
    severity: "error",
    confidence: "high",
    url: "http://localhost:3000/checkout?lang=fa",
    locale: "fa",
    theme: "dark",
    viewport: "mobile",
    selector: ".price-pill",
    explanation: "Content inside '.price-pill' is clipped (scrollWidth=148px > clientWidth=92px).",
    suggestedFix: "Allow width to grow or remove fixed width / overflow: hidden.",
  },
  {
    ruleId: "typography/arabic-yeh-kaf",
    category: "typography",
    severity: "warning",
    confidence: "high",
    url: "http://localhost:3000/checkout?lang=fa",
    locale: "fa",
    theme: "light",
    viewport: "desktop",
    selector: "body",
    explanation: "Found non-Persian Arabic characters (ي / ك) in Persian UI copy.",
    suggestedFix: "Normalize Arabic 'ي'/'ك' to standard Persian 'ی'/'ک'.",
  },
];

function RtlguardLogo() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="30" height="30" rx="8" fill="#082f49" stroke="#0284c7" strokeWidth="2" />
      <path d="M9 12h18M15 18h12M11 24h16" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="10" cy="18" r="2.5" fill="#e11d48" />
    </svg>
  );
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = document.documentElement.lang;
    if (saved === "fa" || saved === "en") return saved;
    return /^fa/i.test(navigator.language || "") ? "fa" : "en";
  });
  const [theme, setTheme] = useState<"auto" | "light" | "dark">(() => {
    const value = document.documentElement.dataset.theme;
    return value === "light" || value === "dark" ? value : "auto";
  });
  const [view, setView] = useState<"intro" | "app">("intro");
  const [findings, setFindings] = useState<FindingItem[]>(SAMPLE_FINDINGS);
  const [catFilter, setCatFilter] = useState<string>("all");
  const [reportName, setReportName] = useState("");
  const [reportError, setReportError] = useState(false);

  const t = dict[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    try { localStorage.setItem("mrz-lang", lang); } catch { /* browser storage unavailable */ }
    const url = new URL(window.location.href);
    if (url.searchParams.get("lang") && url.searchParams.get("lang") !== lang) {
      url.searchParams.set("lang", lang);
      history.replaceState(history.state, "", url);
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("mrz-theme", theme === "auto" ? "system" : theme); } catch { /* browser storage unavailable */ }
  }, [theme]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReportError(false);
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !("findings" in parsed) ||
          !Array.isArray(parsed.findings) || !parsed.findings.every(isFinding)) {
        setReportError(true);
        return;
      }
      setFindings(parsed.findings);
      setReportName(file.name);
      setCatFilter("all");
    } catch {
      setReportError(true);
    } finally {
      e.target.value = "";
    }
  };

  const filtered = catFilter === "all" ? findings : findings.filter((f) => f.category === catFilter);

  return (
    <div className="rg-shell">
      <nav className="rg-nav">
        <div className="rg-brand">
          <RtlguardLogo />
          <div>
            <div>{t.brand}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 400 }}>{t.tagline}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button className={`rg-btn ${view === "intro" ? "rg-btn-primary" : ""}`} onClick={() => setView("intro")}>
            <Eye size={16} /> {t.navIntro}
          </button>
          <button className={`rg-btn ${view === "app" ? "rg-btn-primary" : ""}`} onClick={() => setView("app")}>
            <ScanSearch size={16} /> {t.navApp}
          </button>
          <a className="rg-btn" href="https://github.com/mrzroot/rtlguard" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <button className="rg-btn" onClick={() => setTheme(theme === "auto" ? "light" : theme === "light" ? "dark" : "auto")} aria-label={lang === "fa" ? "تغییر پوسته" : "Toggle theme"}>
            {lang === "fa" ? { auto: "سیستم", light: "روشن", dark: "تیره" }[theme] : { auto: "System", light: "Light", dark: "Dark" }[theme]}
          </button>
          <button className="rg-btn" dir="auto" onClick={() => setLang(lang === "fa" ? "en" : "fa")} aria-label={lang === "fa" ? "تغییر زبان به انگلیسی" : "Switch language to Persian"}>
            <Languages size={16} /> <bdi dir="auto">{lang === "fa" ? "English" : "فارسی"}</bdi>
          </button>
        </div>
      </nav>

      {view === "intro" ? (
        <>
          <section className="rg-hero">
            <div>
              <span className="sev sev-info" style={{ fontSize: "0.82rem", padding: "4px 12px" }}>{t.heroBadge}</span>
              <h1 style={{ fontSize: "clamp(1.85rem, 3.4vw, 2.65rem)", lineHeight: 1.35, margin: "14px 0" }}>
                {t.heroTitle}
              </h1>
              <p style={{ color: "var(--muted)", fontSize: "1.02rem", marginBottom: 20 }}>{t.heroDesc}</p>
              <button className="rg-btn rg-btn-primary" onClick={() => setView("app")}>
                <ScanSearch size={16} /> {t.openInspector}
              </button>
            </div>


          </section>

          <InspectionLab lang={lang} />

          <section style={{ marginBottom: 28 }}>
            <h2>{t.enginesTitle}</h2>
            <div className="grid-4">
              {t.engines.map((eng) => (
                <div className="rg-card" key={eng.title}>
                  <h4 style={{ marginTop: 0, color: "var(--cyan)" }}>{eng.title}</h4>
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--muted)" }}>{eng.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rg-card">
            <h2 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <Terminal size={19} /> {t.installTitle}
            </h2>
            <p><a href="https://github.com/mrzroot/rtlguard/blob/main/docs/USER_GUIDE.md">{lang === "fa" ? "راهنمای کار با CLI و Playwright" : "CLI and Playwright user guide"}</a></p>
            <pre className="code-block" tabIndex={0} aria-label={t.installTitle}>
{`git clone https://github.com/mrzroot/rtlguard.git
cd rtlguard
npm ci
npm run build
npx playwright install chromium

node dist/cli.js init
node dist/cli.js scan --url http://localhost:3000 --locales fa,en --viewports mobile,desktop
node dist/cli.js baseline update --url http://localhost:3000
node dist/cli.js compare --url http://localhost:3000
node dist/cli.js report --format html`}
            </pre>
          </section>
        </>
      ) : (
        <main style={{ paddingTop: 24 }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 18 }}>
            <h1 style={{ margin: 0, fontSize: "1.6rem" }}>{t.inspectorTitle}</h1>
            <label className="rg-btn rg-btn-primary">
              <FileJson size={16} /> {t.uploadJson}
              <input type="file" accept="application/json" onChange={handleFileUpload} className="report-file" />
            </label>
          </div>

          <p role="status">{reportName
            ? <bdi>{reportName}</bdi>
            : lang === "fa" ? "گزارش نمونه. برای بررسی داده‌های خود، گزارش JSON را انتخاب کنید." : "Sample report. Select your JSON report to inspect your own findings."}</p>
          {reportError && <p role="alert" className="report-error">{lang === "fa" ? "ساختار گزارش JSON معتبر نیست." : "This file is not a valid JSON findings report."}</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {["all", "rtl", "layout", "typography", "a11y", "visual"].map((cat) => (
              <button
                key={cat}
                className={`rg-btn ${catFilter === cat ? "rg-btn-primary" : ""}`}
                aria-pressed={catFilter === cat}
                onClick={() => setCatFilter(cat)}
              >
                {cat === "all" ? t.filterAll : cat.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="rg-table-wrap" tabIndex={0} role="region" aria-label={t.inspectorTitle}>
            <table>
              <thead>
                <tr>
                  <th>{t.colSeverity}</th>
                  <th>{t.colRule}</th>
                  <th>{t.colSelector}</th>
                  <th>{t.colMatrix}</th>
                  <th>{t.colDetails}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f, i) => (
                  <tr key={`${f.ruleId}-${i}`}>
                    <td><span className={`sev sev-${f.severity}`}>{f.severity}</span></td>
                    <td className="mono">{f.ruleId}</td>
                    <td className="mono">{f.selector}</td>
                    <td className="mono">{f.locale} · {f.viewport} · {f.theme}</td>
                    <td>
                      <div>{f.explanation}</div>
                      <div style={{ color: "var(--emerald)", fontSize: "0.82rem", marginTop: 4 }}>
                        <ShieldCheck size={13} style={{ verticalAlign: "middle" }} /> {f.suggestedFix}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      )}
    </div>
  );
}
