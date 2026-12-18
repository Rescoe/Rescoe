// Recette locale du parcours /adhesion historique : choix d'insecte, image stockée par le relais,
// un seul safeMint payé par l'adhérent. Chaîne Ganache locale uniquement, aucun réseau public.
// Lancer depuis lab : node check-adhesion.cjs   (port 8545 pour la chaîne, 3057 pour le site)
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path");
const { JsonRpcProvider, Wallet, Contract } = require("ethers");
const { install } = require("./season.cjs");
const origin = "http://127.0.0.1:3057";
const rpc = "http://127.0.0.1:8545";

async function main() {
  const artifacts = require("./compile-season.cjs").cached();
  const server = require("ganache").server({
    logging: { quiet: true },
    chain: { chainId: 31337, hardfork: "shanghai" },
    wallet: { deterministic: true },
  });
  await server.listen(8545);
  const keys = Object.values(server.provider.getInitialAccounts()).map((a) => a.secretKey);
  const provider = new JsonRpcProvider(rpc, 31337, { staticNetwork: true, cacheTimeout: -1 });
  const [deployer, admin, , fund, collab, relayer, member] = keys.map((k) => new Wallet(k, provider));
  let browser, proc;
  const log = [];
  try {
    const { bugs, members } = await install(artifacts, deployer, admin, {
      treasury: fund.address,
      artist: collab.address,
      relay: relayer.address,
    });
    await (await bugs.setUploader(relayer.address)).wait();
    const env = {
      NEXT_TELEMETRY_DISABLED: "1",
      NODE_ENV: "development",
      NEXT_PUBLIC_CHAIN_ID: "31337",
      NEXT_PUBLIC_RESCOE_ADHERENTS: await members.getAddress(),
      NEXT_PUBLIC_INSECT_STORAGE_V3: await bugs.getAddress(),
      RELAYER_PK: relayer.privateKey,
      RELAYER_RPC_URL: rpc,
      RESCOE_SPONSORSHIP: "enabled",
      WALLET_SESSION_SECRET: "x".repeat(40),
    };
    for (const key of ["SYSTEMROOT", "PATH", "TEMP", "TMP", "USERPROFILE", "ComSpec", "PATHEXT", "LOCALAPPDATA", "APPDATA", "WINDIR"])
      env[key] = process.env[key];
    proc = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "-H", "127.0.0.1", "-p", "3057"], {
      cwd: path.resolve(".."),
      env,
      windowsHide: true,
      stdio: ["ignore", "ignore", "inherit"],
    });
    for (let i = 0; i < 120; i++) {
      if (proc.exitCode !== null) throw Error("next dev a échoué");
      if (await fetch(origin + "/adhesion").then((r) => r.ok).catch(() => false)) break;
      await new Promise((r) => setTimeout(r, 1000));
    }

    browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-extensions"] });
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, serviceWorkers: "block" });
    page.setDefaultTimeout(60000);
    const blocked = new Set();
    let moralis = 0,
      sends = 0;
    await page.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (u.hostname.includes("moralis")) moralis++;
      if (u.origin !== origin && u.origin !== rpc) { blocked.add(u.host); return route.abort(); }
      return route.continue();
    });
    page.on("pageerror", (e) => log.push("pageerror " + e.message.slice(0, 160)));
    page.on("console", (m) => m.type() === "error" && log.push("console " + m.text().slice(0, 160)));
    await page.exposeFunction("testRPC", async ({ method, params = [] }) => {
      if (["eth_accounts", "eth_requestAccounts"].includes(method)) return [member.address];
      if (method === "personal_sign") {
        const hex = params[0];
        return member.signMessage(Buffer.from(hex.slice(2), "hex"));
      }
      if (method === "eth_sendTransaction") {
        assert.equal(params[0].from.toLowerCase(), member.address.toLowerCase());
        sends++;
        // Un vrai portefeuille estime le gas ; Ganache applique sinon 90 000.
        if (!params[0].gas) {
          const est = BigInt(await provider.send("eth_estimateGas", [params[0]]));
          params[0].gas = "0x" + ((est * 13n) / 10n).toString(16);
        }
      }
      return provider.send(method, params);
    });
    await page.addInitScript(() => {
      window.ethereum = {
        isMetaMask: true,
        request: (arg) => window.testRPC(arg),
        on() { return this; },
        removeListener() { return this; },
      };
    });

    const t0 = Date.now();
    await page.addInitScript(() => { const st = document.createElement("style"); st.textContent = "nextjs-portal{display:none!important}"; document.addEventListener("DOMContentLoaded", () => document.head.appendChild(st)); });
    await page.goto(origin + "/adhesion", { waitUntil: "domcontentloaded" });
    assert.equal(new URL(page.url()).pathname, "/adhesion", "pas de redirection");
    console.log("adhesion chargée en", Date.now() - t0, "ms");
    await page.screenshot({ path: "private/adhesion-1.png" });
    await page.getByRole("button", { name: /se connecter|connect/i }).first().click();
    await page.getByText("MetaMask / Wallet").first().click();
    await page.getByText("Connectez votre wallet").waitFor({ state: "detached" }).catch(() => {});
    await page.waitForTimeout(4000);
    await page.screenshot({ path: "private/adhesion-2.png", fullPage: true });
    const body = page.locator("main, #__next").first();
    await page.getByRole("combobox").first().selectOption({ label: "Artiste" }).catch(async () => {
      await page.locator("select").first().selectOption({ index: 1 });
    });
    await page.getByPlaceholder("Votre nom d'adhérent").fill("Test Local");
    await page.getByPlaceholder("Décrivez votre parcours...").fill("Bio de recette locale.");
    console.log("overlay:", await page.evaluate(() => document.querySelector("nextjs-portal")?.shadowRoot?.textContent?.slice(0, 900) || "aucun"));
    await page.screenshot({ path: "private/adhesion-2b.png" });
    await page.getByText("Révéler mes 3 options").click();
    await page.getByText(/Choisir|choisir ce badge|Sélectionner/i).first().waitFor({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "private/adhesion-3.png", fullPage: true });
    console.log((await body.innerText()).slice(0, 2500));
    console.log(log.join("\n"));
    // choix d'un insecte (première carte), puis adhésion
    const card = page.getByText(/^KorvusSpecRON \| Korvus$/).last();
    await card.click();
    await page.getByText(/Votre insecte|badge choisi|enregistr/i).first().waitFor({ timeout: 5000 }).catch(() => {});
    await page.screenshot({ path: "private/adhesion-4.png", fullPage: true });
    await page.getByRole("button", { name: /Adhérer \(/ }).click();
    await page.getByText("J'accepte les CGU et adhère à ResCoe").click();
    await page.getByRole("button", { name: /Accepter et adhérer/ }).click();
    await page.waitForFunction(() => /Bienvenue|félicitations|redirig/i.test(document.body.innerText) || location.pathname !== "/adhesion", null, { timeout: 180000 }).catch(() => {});
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "private/adhesion-5.png", fullPage: true });
    console.log("dialogue:", (await page.locator("[role=alert], [role=status], .chakra-alert, [role=dialog]").allInnerTexts()).join(" | ").slice(0, 600));
    const head = await provider.getBlockNumber();
    for (let n = Math.max(0, head - 6); n <= head; n++) {
      const b = await provider.getBlock(n, true);
      for (const tx of b.prefetchedTransactions) {
        const r = await provider.getTransactionReceipt(tx.hash);
        console.log("bloc", n, tx.from.slice(0, 8), "->", (tx.to || "").slice(0, 8), "statut", r.status, "gaz", String(r.gasUsed), "valeur", String(tx.value));
      }
    }
    console.log("totalMinted", String(await members.getTotalMinted()), "solde membre", String(await members.balanceOf(member.address)));
    const owned = await members.getTokensByOwner(member.address);
    console.log("tokens du membre:", owned.map(String), "envois signés par l'adhérent:", sends);
    assert.equal(owned.length, 1, "un token minté");
    assert.equal(sends, 1, "une seule transaction signée par l'adhérent");
    const info = await members.membershipInfo(owned[0]);
    console.log("niveau", String(info.level), "annuel", info.isAnnual, "expire", new Date(Number(info.expirationTimestamp) * 1000).toISOString());
    assert.equal(await members.paid(owned[0]), true);
    assert.equal(await bugs.isInsectRegistered("KorvusSpecRON"), true, "insecte enregistré par le relais");
    const uri = await members.tokenURI(owned[0]);
    const meta = JSON.parse(Buffer.from(uri.split(",")[1], "base64").toString());
    assert.match(meta.image, /^data:image\/gif;base64,/, "image GIF restituée on-chain");
    console.log("tokenURI on-chain :", meta.name, "| image", Math.round(meta.image.length / 1024), "Ko");
    console.log("ADHÉSION COMPLÈTE OK");
    console.log(log.filter((l) => !/ERR_FAILED|balances/.test(l)).join("\n"));
    console.log("hôtes bloqués:", [...blocked].join(", "));
    assert.equal(moralis, 0);
    console.log("étape 1 OK, envois", sends);
  } finally {
    await browser?.close();
    proc?.kill();
    await server.close();
  }
}
main().catch((e) => {
  console.error(String(e.stack || e).slice(0, 800));
  process.exitCode = 1;
});
