// Run from lab. No existing browser profile or extension. All non-loopback traffic is aborted.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path");
const { fixture } = require("./publication.cjs");
const origin = "http://127.0.0.1:3210";
async function main() {
  const env = { NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: "production" };
  for (const key of [
    "SYSTEMROOT",
    "PATH",
    "TEMP",
    "TMP",
    "USERPROFILE",
    "ComSpec",
    "PATHEXT",
    "LOCALAPPDATA",
    "APPDATA",
    "WINDIR",
  ])
    env[key] = process.env[key];
  const proc = spawn(
    process.execPath,
    [require.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", "3210"],
    { cwd: path.resolve("../isolated-build/after"), env, windowsHide: true, stdio: "ignore" },
  );
  let browser, lab;
  try {
    for (let i = 0; i < 60; i++) {
      if (proc.exitCode !== null) throw Error("Next start failed");
      if (
        await fetch(origin)
          .then((r) => r.ok)
          .catch(() => false)
      )
        break;
      await new Promise((resolve) => {
        setTimeout(resolve, 500);
      });
    }
    browser = await chromium.launch({
      channel: "chrome",
      headless: true,
      args: ["--disable-extensions", "--disable-background-networking"],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    page.setDefaultTimeout(15000);
    const contract = "0x" + "1".repeat(40);
    const nfts = Array.from({ length: 14 }, (_, i) => ({
      id: String(i),
      name: "Estampe " + i,
      mintContractAddress: contract,
      artist: "Test local",
      image: "",
    }));
    let requests = 0;
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1" || !["3210", "3211"].includes(url.port)) return route.abort();
      if (url.pathname === "/api/data/collections") {
        requests++;
        return route.fulfill({ json: { collections: [{ id: "0", nfts: [...nfts, nfts[0]], haikus: [] }] } });
      }
      if (url.pathname === "/api/token/art-state")
        return route.fulfill({
          json: {
            owner: contract,
            transactions: [],
            priceHistory: [],
            price: "0",
            forsale: false,
            collectionId: "0",
          },
        });
      if (url.pathname === "/api/token/art-metadata")
        return route.fulfill({
          json: { name: "Fiche six", description: "Détails du test", artist: contract, image: "" },
        });
      if (url.pathname.startsWith("/api/"))
        return route.fulfill({ json: url.pathname.includes("session") ? {} : [] });
      return route.continue();
    });
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("Failed to load resource"))
        console.log(m.text().slice(0, 440));
    });
    page.on("pageerror", (err) => console.log("pageerror", err.name, err.message.slice(0, 95)));
    if (!process.argv.includes("--bridge")) {
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      console.log("home");
      const first = page.getByRole("link", { name: /Estampe 0 / });
      await first.waitFor();
      assert.equal(await page.locator("article a").count(), 6);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const next = page.getByRole("button", { name: "Voir davantage d’œuvres" });
      await next.focus();
      await page.keyboard.press("Enter");
      const target = page.getByRole("link", { name: /Estampe 6 / });
      await target.waitFor();
      await target.focus();
      await page.waitForTimeout(500);
      const offset = await target.evaluate((el) => el.getBoundingClientRect().top);
      await Promise.all([page.waitForURL("**/oeuvresId/**/6"), page.keyboard.press("Enter")]);
      await page
        .getByRole("heading", { name: /Fiche six/ })
        .waitFor()
        .catch(async (e) => {
          console.log((await page.locator("body").innerText()).slice(0, 480));
          throw e;
        });
      console.log("detail", offset, await page.evaluate(() => sessionStorage.getItem("rescoe:feed-return")));
      await page.goBack({ waitUntil: "domcontentloaded" });
      await target.waitFor();
      await page.waitForTimeout(600);
      const delta = (await target.evaluate((el) => el.getBoundingClientRect().top)) - offset;
      console.log(
        "return",
        delta,
        await page.evaluate(() => [window.scrollY, document.activeElement?.textContent?.slice(0, 30)]),
      );
      assert.ok(Math.abs(delta) < 40, "position " + delta);
      await page.setViewportSize({ width: 1280, height: 840 });
      await page.locator("article a").last().scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelectorAll("article a").length === 14);
      assert.equal(await next.count(), 0);
      assert.equal(requests, 1);
      console.log(
        "feed: mobile, keyboard, detail route, return delta",
        delta,
        "desktop, 14 unique, requests",
        requests,
      );
    }
    await page.goto(origin + "/playground");
    const text = process.argv.includes("--atelier")
      ? await require("./atelier.cjs").exportWork()
      : await fixture();
    const title = JSON.parse(text).work.title;
    const upload = (data) =>
      page.locator("input[type=file]").setInputFiles({
        name: "oeuvre.playground.json",
        mimeType: "application/json",
        buffer: Buffer.from(data),
      });
    await upload(text.replace(title, "Altération"));
    await page.getByText(/Import refusé/).waitFor();
    await upload(text);
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    await page.reload();
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    console.log("draft: integrity, import and reload");
    lab = await require("./studio.cjs").start();
    const click = (name) => page.getByRole("button", { name }).click();
    await click("Vérifier le statut");
    await page.getByRole("checkbox").check();
    const confirmation = page.waitForResponse((r) => r.url() === "http://127.0.0.1:3211/publish", {
      timeout: 125000,
    });
    await click("Publier une édition locale");
    const proof = await (await confirmation).json();
    assert.equal(proof.chain, 31337);
    assert.equal(proof.state, "confirmed");
    assert.ok(proof.block > 0 && BigInt(proof.feeWei) > 0n);
    assert.match(proof.blockHash, /^0x[0-9a-f]{64}$/);
    await page.getByText("Édition confirmée").waitFor({ timeout: 125000 });
    assert.equal(await lab.read(1), text);
    await page.reload();
    const resumed = page.waitForResponse((r) => r.url() === "http://127.0.0.1:3211/status");
    await click("Vérifier le statut");
    assert.deepEqual(await (await resumed).json(), proof);
    await click("Proposer à la curation en simulation");
    await page.getByText("Proposée à la curation").waitFor();
    await lab.decide(1, true);
    await click("Vérifier le statut");
    await page.getByText("Acceptée en simulation").waitFor();
    console.log("confirmed, restored, status after reload, submitted, accepted");
  } finally {
    if (lab) await lab.close();
    if (browser) await browser.close();
    proc.kill();
  }
}
main().catch((e) => {
  console.error(e.message.slice(0, 460));
  process.exitCode = 1;
});
