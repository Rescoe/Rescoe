// Mount the real anonymous Atelier with its own sandbox. No accounts or database.
// Server-only actions are unavailable in this test and fail on any invocation.
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
async function exportWork() {
  const root = path.resolve("../../Neo-Rescoe");
  const { startSandbox } = await import("../../Neo-Rescoe/sandbox/server.mjs");
  const app = "http://localhost:3212",
    sandbox = "http://127.0.0.1:3213";
  const build = await require("esbuild").build({
    absWorkingDir: root,
    tsconfig: "tsconfig.json",
    bundle: true,
    write: false,
    outfile: "atelier.js",
    jsx: "automatic",
    stdin: {
      resolveDir: root,
      loader: "tsx",
      contents: `import {createRoot} from 'react-dom/client'
 import {Atelier} from './src/app/atelier/Atelier'
 createRoot(document.querySelector('main')).render(<Atelier engine="p5.js 1.11.13" sandboxOrigin="${sandbox}" />)`,
    },
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "no-member-actions",
        setup(b) {
          b.onResolve({ filter: /^\.\/actions$/ }, () => ({ path: "actions", namespace: "disabled" }));
          b.onLoad({ filter: /.*/, namespace: "disabled" }, () => ({
            contents:
              'export function publishVariant(){throw Error("no account")} export const syncAtelierProject=publishVariant',
          }));
        },
      },
    ],
  });
  const server = await startSandbox({
    port: 3213,
    host: "127.0.0.1",
    publicOrigin: sandbox,
    parentOrigins: [app],
  });
  const host = require("node:http").createServer((req, res) => {
    const url = new URL(req.url, app);
    const send = (type, body) => {
      res.setHeader("Content-Type", type);
      res.end(body);
    };
    if (req.headers.host !== "localhost:3212") {
      res.writeHead(403);
      res.end();
      return;
    }
    if (url.pathname === "/")
      return send(
        "text/html; charset=utf-8",
        '<!doctype html><link rel="stylesheet" href="/atelier.css"><main></main><script src="/atelier.js"></script>',
      );
    const file = build.outputFiles.find((f) => path.basename(f.path) === url.pathname.slice(1));
    if (file) return send(file.path.endsWith("css") ? "text/css" : "text/javascript", file.contents);
    if (/^\/vendor\/[a-zA-Z0-9._/-]+$/.test(url.pathname) && !url.pathname.includes("..")) {
      const p = path.join(root, "public", url.pathname);
      if (fs.existsSync(p) && fs.statSync(p).isFile())
        return send(
          p.endsWith(".js")
            ? "text/javascript"
            : p.endsWith(".css")
              ? "text/css"
              : "application/octet-stream",
          fs.readFileSync(p),
        );
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((ok, fail) => {
    host.once("error", fail).listen(3212, "127.0.0.1", ok);
  });
  let browser;
  try {
    browser = await chromium.launch({
      channel: "chrome",
      headless: true,
      args: ["--disable-extensions", "--disable-background-networking"],
    });
    const page = await browser.newPage({ viewport: { width: 1450, height: 950 }, serviceWorkers: "block" });
    page.setDefaultTimeout(60000);
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 170));
    });
    page.on("requestfailed", (r) => console.log("failed", r.url().slice(0, 88), r.failure()?.errorText));
    page.on("response", (r) => {
      if (r.url().startsWith(sandbox)) console.log("runtime", new URL(r.url()).pathname, r.status());
    });
    page.on("pageerror", (err) => console.log("Atelier", err.message.slice(0, 125)));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin === app || url.origin === sandbox) return route.continue();
      return route.abort();
    });
    await page.goto(app, { waitUntil: "domcontentloaded" });
    console.log("atelier chargé");
    await page.locator(".monaco-editor").first().waitFor({ state: "attached" });
    console.log("éditeur prêt");
    await page
      .getByRole("button", { name: /^Projet/ })
      .first()
      .click();
    page.on("dialog", async (d) =>
      d.accept(
        d.type() === "prompt"
          ? d.message().startsWith("Crédits")
            ? "Essai local"
            : "Test local sans diffusion"
          : undefined,
      ),
    );
    console.log("menu projet");
    const download = page.waitForEvent("download", { timeout: 24000 });
    await page.getByText("Publier sur RESCOE Playground", { exact: true }).click();
    const file = await download.catch(async (err) => {
      console.log((await page.locator("body").innerText()).slice(-870));
      throw err;
    });
    const text = fs.readFileSync(await file.path(), "utf8");
    const { verifyPackage } = await import("../src/lib/playground.ts");
    const { work } = await verifyPackage(text);
    console.log("Atelier export vérifié", work.title, work.code.length, work.preview.length);
    return text;
  } finally {
    if (browser) await browser.close();
    server.close();
    host.close();
  }
}
if (require.main === module)
  exportWork().catch((e) => {
    console.error(e.message.slice(0, 350));
    process.exitCode = 1;
  });
module.exports = { exportWork };
