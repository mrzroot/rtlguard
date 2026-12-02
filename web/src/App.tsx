import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileJson,
  Languages,
  ScanSearch,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { dict, Lang } from "./i18n";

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
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "fa" || q === "en") return q;
    const saved = localStorage.getItem("rtlguard_lang");
    if (saved === "fa" || saved === "en") return saved;
    return /^fa/i.test(navigator.language || "") ? "fa" : "en";
  });
  const [theme, setTheme] = useState<"auto" | "light" | "dark">(() => {
    const t = localStorage.getItem("rtlguard_theme");
    return t === "light" || t === "dark" || t === "auto" ? t : "auto";
  });
  const [view, setView] = useState<"intro" | "app">("intro");
  const [simFixed, setSimFixed] = useState(false);
  const [findings, setFindings] = useState<FindingItem[]>(SAMPLE_FINDINGS);
  const [catFilter, setCatFilter] = useState<string>("all");

  const t = dict[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    localStorage.setItem("rtlguard_lang", lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("rtlguard_theme", theme);
  }, [theme]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.findings)) {
        setFindings(parsed.findings);
      }
    } catch {
      // ignore invalid JSON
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
          <button className="rg-btn" onClick={() => setTheme(theme === "auto" ? "light" : theme === "light" ? "dark" : "auto")} aria-label="Toggle theme">
            {theme}
          </button>
          <button className="rg-btn" dir="auto" onClick={() => setLang(lang === "fa" ? "en" : "fa")} aria-label="Toggle language">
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

            <div className="rg-card">
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <strong>{t.simTitle}</strong>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className={`rg-btn ${!simFixed ? "rg-btn-danger" : ""}`} onClick={() => setSimFixed(false)}>
                    <AlertTriangle size={14} /> {t.modeBroken}
                  </button>
                  <button className={`rg-btn ${simFixed ? "rg-btn-ok" : ""}`} onClick={() => setSimFixed(true)}>
                    <CheckCircle2 size={14} /> {t.modeFixed}
                  </button>
                </div>
              </div>

              <div className="rg-viewport-frame">
                <div className="rg-viewport-bar mono">
                  <span>Chromium 390×844 • locale=fa</span>
                  <span>{simFixed ? "PASS (0 errors)" : "FAIL (4 findings)"}</span>
                </div>
                <div style={{ padding: 14, color: "#0f172a" }}>
                  {!simFixed ? (
                    <div className="defect-box" dir="ltr" style={{ textAlign: "left" }}>
                      <div style={{ fontSize: "0.75rem", color: "#be123c", fontWeight: 700, marginBottom: 4 }}>
                        [rtl/persian-in-ltr-container + typography/arabic-yeh-kaf + missing-zwnj]
                      </div>
                      <div>سفارش شما با كد React-19/beta ثبت مي شود — 250000 تومان</div>
                      <div style={{ marginTop: 8, width: 120, overflow: "hidden", whiteSpace: "nowrap", border: "1px solid #e11d48", padding: "2px 6px", fontSize: "0.82rem" }}>
                        بریدگی متن دکمه پرداخت آنلاین
                      </div>
                    </div>
                  ) : (
                    <div className="clean-box" dir="rtl" style={{ textAlign: "start" }}>
                      <div style={{ fontSize: "0.75rem", color: "#059669", fontWeight: 700, marginBottom: 4 }}>
                        [dir=&quot;rtl&quot; · &lt;bdi&gt; isolated · margin-inline-start · ZWNJ OK]
                      </div>
                      <div>
                        سفارش شما با کد <bdi dir="ltr" className="mono">React-19/beta</bdi> ثبت می‌شود — ۲۵۰٬۰۰۰ تومان
                      </div>
                      <div style={{ marginTop: 8, display: "inline-block", border: "1px solid #059669", borderRadius: 6, padding: "4px 12px", fontSize: "0.84rem" }}>
                        پرداخت آنلاین امن
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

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
            <pre className="code-block">
{`npx rtlguard init
npx rtlguard scan --url http://localhost:3000 --locales fa,en --viewports mobile,desktop
npx rtlguard baseline update
npx rtlguard compare
npx rtlguard report --format html

# In Playwright test suites:
import { assertRtlGuard } from "rtlguard/playwright";
await assertRtlGuard(page, { locale: "fa", viewport: "mobile" });`}
            </pre>
          </section>
        </>
      ) : (
        <main style={{ paddingTop: 24 }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 18 }}>
            <h1 style={{ margin: 0, fontSize: "1.6rem" }}>{t.inspectorTitle}</h1>
            <label className="rg-btn rg-btn-primary">
              <FileJson size={16} /> {t.uploadJson}
              <input type="file" accept="application/json" onChange={handleFileUpload} style={{ display: "none" }} />
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {["all", "rtl", "layout", "typography", "a11y", "visual"].map((cat) => (
              <button
                key={cat}
                className={`rg-btn ${catFilter === cat ? "rg-btn-primary" : ""}`}
                onClick={() => setCatFilter(cat)}
              >
                {cat === "all" ? t.filterAll : cat.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="rg-table-wrap">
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
