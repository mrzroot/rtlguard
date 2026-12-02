import { chromium } from "playwright";
import { assertRtlGuard } from "rtlguard/playwright";

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("http://localhost:3000");
  await assertRtlGuard(page, { locale: "fa", viewport: "mobile" });
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
