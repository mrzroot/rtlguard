# RTLGUARD (گارد راست‌به‌چپ) — رابط راست‌به‌چپ شما؛ آزمایش‌شده پیش از هر انتشار

[صفحهٔ معرفی پروژه](https://mrzroot.github.io/rtlguard/?lang=fa)

[English README](./README.md)

**RTLGUARD** یک چارچوب تست خودکار مرورگر (بر پایهٔ TypeScript و Playwright) است که صفحات واقعی وب را در Chromium باز کرده و ایرادات رابط فارسی و راست‌به‌چپ را پیش از انتشار کشف می‌کند.

## قابلیت‌های کلیدی
- بررسی `dir` و `lang`، متن فارسی داخل باکس `LTR`، و جداسازی متن‌های ترکیبی فارسی و انگلیسی (`Bidi`).
- تحلیل فایل‌های CSS با **PostCSS** و پیشنهاد تبدیل خواص فیزیکی (`margin-left`) به منطقی (`margin-inline-start`).
- کشف سرریز افقی، بریدگی متن، همپوشانی عناصر و مشکلات چیدمان موبایل.
- راستی‌آزمایی لود فونت (`document.fonts`)، کشف کاراکترهای عربی `ي`/`ك` و نبود نیم‌فاصله (`ZWNJ`).
- مقایسهٔ پیکسلی اسکرین‌شات‌ها با `pixelmatch` و گزارش‌های HTML، JSON و SARIF 2.1.0.

## شروع سریع
```bash
rtlguard init
rtlguard scan --url http://localhost:3000 --locales fa,en --viewports mobile,desktop
rtlguard baseline update
rtlguard compare
rtlguard report --format html
```
