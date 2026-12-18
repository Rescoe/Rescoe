// Browser checks with a read-only address. No private key, no broadcast.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { JsonRpcProvider, parseEther, Interface } = require("ethers");
const { roles, contracts } = require("../docs/RECEIPTS_84532_2027.json");
const origin = "http://127.0.0.1:" + (process.argv.includes("--preview") ? "3229" : "3228");
const p = new JsonRpcProvider("https://sepolia.base.org", 84532, { batchMaxCount: 1 });
async function run() {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--disable-extensions", "--disable-background-networking"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 1000 }, serviceWorkers: "block" });
    page.setDefaultTimeout(13000);
    const errors = [];
    const moralis = [];
    let wrong = false;
    const requests = [];
    page.on("pageerror", (err) => {
      errors.push(err.message.slice(0, 120));
      console.log("error", errors.at(-1));
    });
    await page.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.hostname.includes("moralis")) moralis.push(u.hostname);
      if (u.origin === origin || u.origin === "https://sepolia.base.org") return r.continue();
      return r.abort();
    });
    await page.exposeFunction("rpc", async ({ method, params = [] }) => {
      if (method === "eth_accounts" || method === "eth_requestAccounts") return [roles.treasury];
      if (wrong && method === "eth_chainId") return "0x2105";
      if (method === "eth_sendTransaction") {
        requests.push(params[0]);
        return "REJECT";
      }
      if (
        ![
          "eth_call",
          "eth_estimateGas",
          "eth_chainId",
          "eth_getCode",
          "eth_blockNumber",
          "eth_getBalance",
          "eth_getTransactionCount",
          "eth_gasPrice",
        ].includes(method)
      )
        throw Error(method);
      return p.send(method, params);
    });
    await page.addInitScript(() => {
      window.ethereum = {
        isMetaMask: true,
        on() {
          return this;
        },
        removeListener() {
          return this;
        },
        async request(args) {
          const r = await window.rpc(args);
          if (r === "REJECT") throw Object.assign(Error("Rejected"), { code: 4001 });
          return r;
        },
      };
    });
    const shot = async (label) => {
      await page.screenshot({ path: "private/" + label + ".png" });
    };
    const go = async (path) => {
      const r = await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 45000 });
      assert.equal(r.status(), 200);
      await page.locator("main").first().waitFor();
      await page.waitForTimeout(650);
      console.log(
        path,
        await page.evaluate(() => [
          innerWidth,
          document.documentElement.scrollWidth,
          document.body.innerText.slice(0, 68),
        ]),
      );
    };
    await go("/editions");
    await shot("editions-wide");
    const cards = page.locator("main article");
    await cards
      .first()
      .getByText(/Acheter|Indisponible|Dans votre portefeuille/)
      .waitFor();
    await shot("editions-wide");
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("editions-small");
    await page.getByLabel("Ouvrir le menu de navigation").click();
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    let attempts = 0;
    for (const [index, target] of [contracts.Art, contracts.Poesie, contracts.Generative].entries()) {
      const card = cards.nth(index);
      await card
        .getByText(/Acheter|Indisponible|Dans votre portefeuille/)
        .first()
        .waitFor();
      if (!(await card.getByText(/Acheter/).count())) {
        console.log("Déjà vendue", target);
        continue;
      }
      await card.getByText(/Acheter/).click();
      if (!attempts) {
        await card.getByText("Connecter mon portefeuille").click();
        wrong = true;
        await card.getByText("Confirmer dans mon portefeuille").click();
        await card.getByText(/Sélectionnez Base Sepolia/).waitFor();
        assert.equal(requests.length, 0);
        wrong = false;
      }
      await card.getByText("Confirmer dans mon portefeuille").click();
      await card.getByText(/Signature refusée/).waitFor();
      assert.equal(requests.length, ++attempts);
      const req = requests.at(-1);
      assert.equal(req.to.toLowerCase(), target.toLowerCase());
      assert.equal(BigInt(req.value), parseEther("0.00001"));
      const method = index === 1 ? "buyEdition" : "buyNFT";
      assert.equal(
        req.data,
        new Interface(["function " + method + "(uint256) payable"]).encodeFunctionData(method, [
          index === 1 ? 1 : 2,
        ]),
      );
      console.log("rejected without broadcast", target);
    }
    for (const path of [
      "/saison",
      "/",
      "/playground",
      "/association/rescoe",
      "/galerie/art",
      "/galerie/poesie",
      "/galerie/generative",
      "/association/faq",
      "/cgu",
      "/adhesion",
    ]) {
      await go(path);
      if (path === "/saison") {
        if (!attempts) await page.getByText("Connecter mon compte").click();
        await page.getByText("Compte actualisé.").waitFor({ timeout: 30000 });
      }
      if (path === "/adhesion" && new URL(page.url()).pathname !== "/adhesion") throw Error("/adhesion ne doit plus être redirigée");
      const slug = {
        "/": "seuil",
        "/galerie/art": "seuil",
        "/galerie/poesie": "sel",
        "/galerie/generative": "gyre",
      }[path];
      if (slug)
        await page
          .locator('a[href="/editions#' + slug + '"]')
          .first()
          .waitFor({ timeout: 30000 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, path);
      await page.waitForTimeout(650);
      await shot("mobile" + path.replaceAll("/", "-"));
    }
    console.log("moralis", moralis.length, "errors", errors.length);
    assert.equal(moralis.length, 0);
    assert.equal(errors.length, 0);
  } finally {
    await browser.close();
  }
}
run()
  .catch((e) => {
    console.error(
      e.message.slice(0, 320),
      e.stack.split("\n").filter((l) => l.includes("check-design")),
    );
    process.exitCode = 1;
  })
  .finally(() => p.destroy());
