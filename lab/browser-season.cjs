// Run from lab. No existing browser profile or extension. All non-loopback traffic is aborted.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path");
const { fixture } = require("./publication.cjs");
const origin = "http://127.0.0.1:3227";

const { local } = require("./chain.cjs");
const { install, insect } = require("./season.cjs");
const { restore, unpack } = require("./restore.cjs");
async function main() {
  const artifacts = require("./compile-season.cjs").cached();
  const {
    raw,
    provider,
    accounts: [deployer, admin, artist, fund, collab],
  } = await local();
  let browser, proc, page;
  try {
    const { registry, bugs, members } = await install(artifacts, deployer, admin, {
      treasury: fund.address,
      artist: collab.address,
      relay: deployer.address,
    });
    const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
    await insect(bugs, "egg", "Test", "Test", gif);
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
    env.RESCOE_TEST_CHAIN = "31337";
    env.RESCOE_TEST_REGISTRY = registry.target;
    proc = spawn(
      process.execPath,
      [require.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", "3227"],
      {
        cwd: path.resolve("../isolated-build/after"),
        env,
        windowsHide: true,
        stdio: ["ignore", "ignore", "inherit"],
      },
    );

    for (let i = 0; i < 60; i++) {
      if (proc.exitCode !== null) throw Error("Next start failed");
      if (
        await fetch(origin + "/saison")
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
    page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    page.setDefaultTimeout(15000);

    let wrong = true,
      sends = 0,
      moralis = 0;
    await page.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (u.hostname.includes("moralis")) moralis++;
      if (u.origin !== origin) return route.abort();
      if (u.pathname.startsWith("/api/"))
        return route.fulfill({ json: u.pathname.includes("insects") ? [] : {} });
      return route.continue();
    });
    page.on("pageerror", (err) => console.log(err.message.slice(0, 130)));
    await page.exposeFunction("testRPC", async ({ method, params = [] }) => {
      if (["eth_accounts", "eth_requestAccounts"].includes(method)) return [artist.address];
      if (method === "eth_chainId" && wrong) return "0x2105";
      if (method === "eth_sendTransaction") {
        assert.equal(params[0].from.toLowerCase(), artist.address.toLowerCase());
        sends++;
      } else if (
        !/^eth_(chainId|get[A-Za-z]+|call|estimateGas|blockNumber|gasPrice|feeHistory|maxPriorityFeePerGas)$/.test(
          method,
        ) &&
        method !== "net_version"
      )
        throw Error(method);
      return raw.request({ method, params });
    });
    await page.addInitScript(() => {
      window.ethereum = {
        isMetaMask: true,
        request: (arg) => window.testRPC(arg),
        on() {
          return this;
        },
        removeListener() {
          return this;
        },
      };
    });
    const el = (s) => page.locator("main").last().locator(s);
    const click = (label) => page.getByRole("button", { name: label, exact: true }).click();
    const done = async () => {
      await page.waitForFunction(() => document.querySelector("main fieldset:not([disabled])"), undefined, {
        timeout: 120000,
      });
      const status = await el("[role=status]").innerText();
      if (!status.startsWith("Confirmée · 0x")) throw Error(status);
    };
    await page.goto(origin + "/saison", { waitUntil: "domcontentloaded" });
    for (let n = 0; n < 3; n++) {
      await page.getByRole("button", { name: "Connecter mon compte" }).waitFor();
      console.log(
        "load ms",
        await page.evaluate(() => {
          const nav = performance.getEntriesByType("navigation")[0];
          return [nav.responseStart, nav.domContentLoadedEventEnd, document.documentElement.scrollWidth];
        }),
      );
      if (n < 2) await page.reload({ waitUntil: "domcontentloaded" });
    }
    await click("Connecter mon compte");
    await click("Actualiser mon compte");
    await page.getByText(/Réseau incorrect/).waitFor();
    wrong = false;
    await click("Actualiser mon compte");
    await page.getByText(/Une adhésion payée/).waitFor();
    assert.equal(await el("[name=kind]").count(), 0);
    assert.equal(sends, 0);
    console.log(
      "navigation",
      await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0];
        return [
          n.responseStart,
          n.domContentLoadedEventEnd,
          performance.getEntriesByType("resource").reduce((a, r) => a + r.transferSize, 0),
        ];
      }),
    );
    await el("fieldset input").first().fill("egg");
    await el("[name=pseudo]").fill("Test");
    await el("[name=mode]").selectOption("1");
    await click("Payer mon adhésion de test");
    await done();
    assert.equal(await members.paid(0), true);
    const text = await fixture();
    for (const [i, kind] of ["Art", "Poesie", "Generative"].entries()) {
      await el("[name=kind]").selectOption(kind);
      await el("[name=name]").fill(kind);
      await click("Créer ma collection");
      await done();
      const address = (await registry.getCollection(i))[4];
      await el("fieldset:last-of-type select:not([name])").selectOption(address);
      if (i === 0) await el("[name=title]").fill("Image");
      if (i !== 2) await el("[name=text]").fill("Essai");
      if (i !== 1)
        await el("[name=media]").setInputFiles(
          i === 0
            ? {
                name: "a.png",
                mimeType: "image/png",
                buffer: Buffer.from(JSON.parse(text).work.preview.split(",")[1], "base64"),
              }
            : { name: "a.json", mimeType: "application/json", buffer: Buffer.from(text) },
        );
      await el("input[type=checkbox]").check();
      await click("Publier mon œuvre");
      await done();
      const token = new (require("ethers").Contract)(
        address,
        ["function ownerOf(uint256) view returns(address)"],
        provider,
      );
      assert.equal(await token.ownerOf(i === 1 ? 0 : 1), artist.address);
      if (i === 2) assert.equal(unpack(await restore(provider, address, 1)), text);
      console.log(kind, sends);
    }
    assert.equal(moralis, 0);
    console.log("browser OK");
  } catch (e) {
    if (page) console.log((await page.locator("body").innerText()).slice(-800));
    throw e;
  } finally {
    await browser?.close();
    proc?.kill();
    await raw.disconnect();
  }
}
main().catch((e) => {
  console.error(
    String(e).slice(0, 300),
    e.stack
      ?.split("\n")
      .filter((l) => l.includes("browser-season"))
      .join(""),
  );
  process.exitCode = 1;
});
