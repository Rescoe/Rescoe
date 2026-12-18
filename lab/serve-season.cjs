// Run from lab. No existing browser profile or extension. All non-loopback traffic is aborted.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path");

const preview=process.argv.includes("--preview");const port=process.argv.includes("--editor")?"3238":process.argv.includes("--workshop")?"3237":process.argv.includes("--paper")?"3236":process.argv.includes("--origin")?"3233":preview?"3229":"3228";const origin="http://127.0.0.1:"+port;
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
  Object.assign(env, require("./profile-season.cjs"), {
    NEXTAUTH_URL: origin,
    NEXTAUTH_SECRET: require("crypto").randomBytes(32).toString("hex"),
  });
  const proc = spawn(
    process.execPath,
    [require.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", port],
    { cwd: path.resolve(process.argv.includes("--editor")?"../isolated-build/editor":process.argv.includes("--workshop")?"../isolated-build/workshop":process.argv.includes("--paper")?"../isolated-build/paper":process.argv.includes("--origin")?"../isolated-build/origin":process.argv.includes("--candidate")?"../isolated-build/candidate":preview?"../isolated-build/preview":"../isolated-build/sepolia"), env, windowsHide: true, stdio: "inherit" },
  );

  if (!process.argv.includes("--check")) {
    console.log(origin + "/saison");
    process.on("SIGINT", () => proc.kill());
    process.on("SIGTERM", () => proc.kill());
    proc.on("exit", (code) => {
      process.exitCode = code || 0;
    });
    return;
  }
  let browser;
  try {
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
    const { contracts, roles } = require("../docs/RECEIPTS_84532_2027.json");
    const tokenPaths = ["insect-image", "adhesion-state", "adhesion-metadata"].map(
      (route) => "/api/token/" + route + "?tokenId=0",
    );
    tokenPaths.push("/api/token/insects?address=" + roles.artist);
    for (const target of [contracts.Art, contracts.Generative])
      for (const route of ["art-metadata", "art-state"])
        tokenPaths.push("/api/token/" + route + "?tokenId=1&contract=" + target);
    for (const path of [
      ...tokenPaths,
      "/saison",
      "/api/data/members",
      "/api/data/insects",
      "/api/data/collections",
    ]) {
      for (const pass of [1, 2]) {
        const t = Date.now();
        const r = await fetch(origin + path);
        const data = await r.text();
        console.log(path, pass, r.status, Date.now() - t, data.length, r.headers.get("x-cache"));
        assert.equal(r.status, 200);
        if (path === "/saison") {
          assert(data.includes("84532"));
          continue;
        }
        if (path.includes("insect-image")) {
          assert(data.startsWith("GIF"));
          continue;
        }
        const d = JSON.parse(data);
        if (path.includes("adhesion-state")) assert.equal(d.membershipInfo.level, 1);
        if (path.includes("/token/insects?")) assert.equal(d.length, 1);
        if (path.includes("art-metadata")) assert(d.image.startsWith("data:image/png;base64,"));
        if (path.includes("art-state")) assert.equal(d.owner, roles.treasury);
        if (d.collections) {
          console.log(
            d.collections.map((c) => [c.collectionType, c.nfts.length, c.haikus.length, c.imageUrl.length]),
          );
          assert.equal(d.collections.filter((c) => c.nfts.length >= 1).length, 2);
          assert(d.collections.some((c) => c.haikus[0]?.poemText[6]?.includes("papier")));
        }
        if (d.insects) assert(d.insects.length >= 3);
        if (d.lastFour) assert(d.totalMembersCount >= 2);
      }
    }
    browser = await chromium.launch({
      channel: "chrome",
      headless: true,
      args: ["--disable-extensions", "--disable-background-networking"],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const { JsonRpcProvider } = require("ethers");
    const p = new JsonRpcProvider("https://sepolia.base.org", 84532, { batchMaxCount: 1 });
    try {
      let moralis = 0;
      await page.route("**/*", (route) => {
        const u = new URL(route.request().url());
        if (u.hostname.includes("moralis")) moralis++;
        return u.origin === origin ? route.continue() : route.abort();
      });
      await page.exposeFunction("publicRPC", async ({ method, params = [] }) => {
        if (["eth_accounts", "eth_requestAccounts"].includes(method))
          return ["0x32388dDD3A6fbE0C9F31e7e68568A99295dFB34C"];
        if (!["eth_chainId", "eth_call", "eth_getCode", "eth_blockNumber", "eth_getBalance"].includes(method))
          throw Error("Read only");
        return p.send(method, params);
      });
      await page.addInitScript(() => {
        window.ethereum = {
          isMetaMask: true,
          request: (arg) => window.publicRPC(arg),
          on() {
            return this;
          },
          removeListener() {
            return this;
          },
        };
      });
      await page.goto(origin + "/saison");
      await page.getByText("Connecter mon compte").click();
      const t = Date.now();
      await page.getByText("Actualiser mon compte").click();
      await page.getByText("Compte actualisé.").waitFor({ timeout: 30000 });
      console.log("account ms", Date.now() - t);
      await page.getByText(/adhésion payée active/).waitFor();
      assert.equal(await page.getByText("Payer mon adhésion de test").isVisible(),false);
      assert.equal(moralis, 0);
      console.log("browser read OK");
    } finally {
      p.destroy();
    }
  } finally {
    await browser?.close();
    proc.kill();
  }
}
main().catch((e) => {
  console.error(e.message.slice(0, 200));
  process.exitCode = 1;
});
