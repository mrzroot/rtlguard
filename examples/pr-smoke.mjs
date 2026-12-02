import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";

const server = createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  const persian = url.searchParams.get("lang") === "fa";
  const page = persian
    ? { lang: "fa", dir: "rtl", title: "صفحهٔ آزمایشی", text: "نتیجهٔ بررسی صفحه نمایش داده می‌شود." }
    : { lang: "en", dir: "ltr", title: "Fixture page", text: "Scan results are shown here." };

  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.end(`<!doctype html>
<html lang="${page.lang}" dir="${page.dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${page.title}</title></head>
<body><main><h1>${page.title}</h1><p>${page.text}</p></main></body>
</html>`);
});

server.listen(0, "127.0.0.1");
await once(server, "listening");

try {
  const { port } = server.address();
  const scan = spawn(process.execPath, [
    "dist/cli.js", "scan", "--url", `http://127.0.0.1:${port}`,
    "--locales", "fa,en", "--themes", "light,dark", "--viewports", "mobile,desktop",
    "--output", ".rtlguard/reports",
  ], { stdio: "inherit" });
  const [code] = await once(scan, "exit");
  process.exitCode = code ?? 1;
} finally {
  await new Promise((resolve) => server.close(resolve));
}
