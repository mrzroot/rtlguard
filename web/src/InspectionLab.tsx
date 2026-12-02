import { useState } from "react";
import { AlertTriangle, CheckCircle2, Monitor, ScanLine, Smartphone } from "lucide-react";
import type { Lang } from "./i18n";

const copy = {
  fa: {
    title: "یک صفحه، دو نتیجه",
    description: "نمونهٔ تعاملی با نقص‌های عمدی. اسکن واقعی در CLI اجرا می‌شود.",
    before: "قبل از اصلاح",
    after: "پس از اصلاح",
    mobile: "موبایل",
    desktop: "دسکتاپ",
    viewport: "اندازهٔ نمایشگر نمونه",
    review: "بازبینی سفارش",
    clipped: "پرداخت آنلاین و ثبت سفارش",
    issues: "تراز، فونت و برش متن",
    fixed: "چیدمان منطقی و متن خوانا",
  },
  en: {
    title: "One page, two outcomes",
    description: "An interactive fixture with intentional defects. Run the CLI to scan a real page.",
    before: "Before",
    after: "After",
    mobile: "Mobile",
    desktop: "Desktop",
    viewport: "Fixture viewport",
    review: "Review order",
    clipped: "Pay online and place order",
    issues: "Alignment, typography, clipping",
    fixed: "Logical layout and readable text",
  },
};

export function InspectionLab({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const [viewport, setViewport] = useState<"mobile" | "desktop">("mobile");
  const [fixtureLang, setFixtureLang] = useState<Lang>("fa");

  return (
    <section className="inspection-lab" aria-labelledby="inspection-title">
      <header className="inspection-heading">
        <div>
          <ScanLine size={28} aria-hidden="true" />
          <h2 id="inspection-title">{t.title}</h2>
          <p>{t.description}</p>
        </div>
        <div className="inspection-controls">
          <div className="inspection-control-group" role="group" aria-label={t.viewport}>
            <button type="button" className="rg-btn" aria-pressed={viewport === "mobile"} onClick={() => setViewport("mobile")}><Smartphone size={16} aria-hidden="true" /> {t.mobile}</button>
            <button type="button" className="rg-btn" aria-pressed={viewport === "desktop"} onClick={() => setViewport("desktop")}><Monitor size={16} aria-hidden="true" /> {t.desktop}</button>
          </div>
          <div className="inspection-control-group" role="group" aria-label={lang === "fa" ? "زبان صفحهٔ نمونه" : "Fixture language"}>
            <button type="button" className="rg-btn" lang="fa" aria-pressed={fixtureLang === "fa"} onClick={() => setFixtureLang("fa")}>فارسی</button>
            <button type="button" className="rg-btn" lang="en" aria-pressed={fixtureLang === "en"} onClick={() => setFixtureLang("en")}>English</button>
          </div>
        </div>
      </header>
      <div className="inspection-panes" data-viewport={viewport}>
        {[false, true].map((fixed) => (
          <figure key={String(fixed)} className="inspection-pane" data-fixed={fixed}>
            <figcaption>
              {fixed ? <CheckCircle2 size={17} aria-hidden="true" /> : <AlertTriangle size={17} aria-hidden="true" />}
              <strong>{fixed ? t.after : t.before}</strong>
              <bdi className="mono" dir="ltr">{viewport === "mobile" ? "390 × 844" : "1440 × 900"} · {fixtureLang}</bdi>
            </figcaption>
            <div className="inspection-frame">
              <div className="inspection-fixture" lang={fixtureLang} dir={fixed && fixtureLang === "fa" ? "rtl" : "ltr"}>
                <strong>{copy[fixtureLang].review}</strong>
                <p>{fixtureLang === "fa"
                  ? fixed
                    ? <>سفارش <bdi dir="ltr">MRZ-28/B</bdi> ثبت می‌شود. مبلغ ۲۵۰٬۰۰۰ تومان</>
                    : "سفارش MRZ-28/B با كد ثبت مي شود. مبلغ 250000 تومان"
                  : <>Order <bdi dir="ltr">MRZ-28/B</bdi> · {fixed ? "$250.00" : "$ 250 . 00"}</>}</p>
                <span className="inspection-payment">{copy[fixtureLang].clipped}</span>
              </div>
            </div>
            <p className="inspection-caption">{fixed ? t.fixed : t.issues}</p>
          </figure>
        ))}
      </div>
    </section>
  );
}
