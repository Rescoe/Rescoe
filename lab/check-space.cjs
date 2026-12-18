// Browser checks with a read-only address. No private key, no broadcast.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { JsonRpcProvider, parseEther, Interface } = require("ethers");
const { roles, contracts } = require("../docs/RECEIPTS_84532_2027.json");
const origin = "http://127.0.0.1:" + (process.argv.includes("--workshop")?"3237":process.argv.includes("--paper") ? "3236" : process.argv.includes("--preview") ? "3229" : "3228");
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
    let wrong = false,
      user = roles.relay,
      prompts = 0;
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
      if (method === "eth_requestAccounts") prompts++;
      if (method === "eth_accounts" || method === "eth_requestAccounts") return [user];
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
          "eth_getStorageAt",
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
      const changes = new Set();
      window.ethereum = {
        emitChange() {
          changes.forEach((cb) => cb([]));
        },
        isMetaMask: true,
        on(event, cb) {
          if (event === "accountsChanged") changes.add(cb);
          return this;
        },
        removeListener(event, cb) {
          if (event === "accountsChanged") changes.delete(cb);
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
      await page.screenshot({ path: "private/" + (process.argv.includes("--paper")?"paper-":"") + label + ".png" });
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
    const main = page.locator("main");
    const has = async (text) => main.getByText(text).first().waitFor({ timeout: 40000 });
    const fit = async (label) => {
      await page.waitForTimeout(300);
      await shot("private-" + label);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, label);
    };
    await go("/u/admin");
    await has("Connecter mon portefeuille");
    assert.equal(prompts, 0);
    await main.getByText("Connecter mon portefeuille").click();
    await has("Accès réservé à l’administration du registre.");
    await go("/u/dashboard");
    await has("Mon adhésion");
    await fit("visitor");
    await go("/mint/mintart");
    await has("Une adhésion payée et active est nécessaire pour publier.");
    assert.equal(await main.locator("form").count(), 0);
    wrong = true;
    await go("/u/createCollection");
    await has(/Sélectionnez Base Sepolia/);
    wrong = false;
    user = roles.artist;
    await go("/u/dashboard");
    await has(/Adhésion active/);
    await has(/Collections créées · 3/);
    await fit("artist");
    await page.setViewportSize({ width: 390, height: 844 });
    await fit("artist-mobile");
    await page.evaluate(() => window.ethereum.emitChange());
    await has(/Compte ou réseau modifié/);
    assert.equal(await main.locator(".profile-id").count(), 0);
    if (process.argv.includes("--resume")) {
      const { Contract } = require("ethers");
      user = await new Contract(
        contracts.Generative,
        ["function ownerOf(uint256) view returns(address)"],
        p,
      ).ownerOf(2);
      await go("/association/adherent");
      const person = main.locator('a[href="/u/' + user.toLowerCase() + '"]');
      await person.waitFor({ timeout: 30000 });
      assert.match(await person.innerText(), /Vous/);
      await fit("directory");
      await person.click();
      await has(/Gyre · nº 2/);
      await fit("profile");
      await go("/u/dashboard");
      await has(/Gyre · nº 2/);
      await fit("buyer");
      await main.getByText("Économie").click();
      await has(/ETH de test/);
      await has(/15 points crédités/);
      await main.getByText("Acheter des points de test").click();
      await main.getByText("Vérifier le montant").click();
      await has(/0,?\.?0005 ETH de test/);
      await has("Confirmer dans le portefeuille");
      await fit("economy");
      await main.getByText(/Collections créées/).click();
      await has(/Créer une collection →/);
      await go("/saison");
      await has("Adhésion active");
      assert.equal(await main.getByText("Payer mon adhésion de test").isVisible(), false);
      await fit("active");
      await go("/u/createCollection?kind=Generative&name=TEST&description=TEST%20gen&supply=10");
      await has(/quota restant/);
      assert.equal(await main.locator("select[name=kind]").inputValue(), "Generative");
      assert.equal(await main.locator("input[name=name]").inputValue(), "TEST");
      assert.equal(await main.locator("textarea[name=description]").inputValue(), "TEST gen");
      assert.equal(await main.locator("input[name=supply]").inputValue(), "10");
      await main.getByText("Vérifier la collection").click();
      await has("Finaliser la création");
      await fit("resume");
      assert.equal(requests.length, 0);
    }
    user = roles.artist;
    for (const [path, name, input] of [
      ["mintart", "art", 'input[accept="image/png,image/jpeg"]'],
      ["poesie", "verse", 'textarea[name="text"]'],
      ["art-generatif", "code", 'input[accept=".json"]'],
    ]) {
      await go("/mint/" + path);
      const select = main.locator("select");
      await select.waitFor({ timeout: 35000 });
      assert.equal(await select.locator("option").count(), 2);
      await select.selectOption({ index: 1 });
      await main.locator(input).waitFor();
      if (name==="verse" && (process.argv.includes("--paper") || process.argv.includes("--workshop"))) {
        const poem="Une aile de papier\ntraverse le jour";
        await main.locator(input).fill(poem);
        if(process.argv.includes("--workshop")) {await main.locator('[data-layout="plain"]').waitFor();await main.getByText("Pliage",{exact:false}).first().click()}
        await main.locator('[data-layout="fold"]').waitFor();
        assert.equal(await main.locator(input).inputValue(),poem);
        await main.locator(process.argv.includes("--workshop")?"form:has(textarea) [class*=desk]":".verse-editor").screenshot({path:"private/verse-writing.png"});
      }
      await has(/a atteint son plafond/);
      await main.locator('input[type="checkbox"]').check();
      assert.equal(await main.getByText("Publier mon œuvre").isDisabled(), true);
      await fit(name);
    }
    await go("/u/createCollection");
    await has(/quota de collections|Créer une collection/);
    await fit("quota");
    user = roles.treasury;
    await go("/u/admin");
    await has(/Collections du registre/);
    await main.locator(".studio-row button").first().click();
    await has("Confirmer dans le portefeuille");
    await main.getByText("Annuler").click();
    await fit("admin");
    await go("/u/createCollection");
    await has(/quota de collections|Créer une collection/);
    await fit("new");
    const theme = page.getByRole("button", { name: "Mode sombre" });
    await theme.first().click();
    await page.locator("body.chakra-ui-dark").waitFor();
    await fit("dark");
    await main.locator("select[name=kind]").selectOption("Generative");
    assert.equal(await main.locator("select[name=kind]").inputValue(), "Generative");
    await go("/association/faq");
    await main.locator("summary").first().click();
    await main.locator("details[open] p").first().waitFor();
    await fit("faq");
    await go("/cgu");
    const pdf = await page.request.get(origin + "/CGU_Rescoe_17032026.pdf");
    assert.equal((await pdf.body()).subarray(0, 4).toString(), "%PDF");
    await fit("terms");
    for (const path of [
      "association/contact",
      "association/adherent",
      "association/formations",
      "actus",
      "projets/projets",
      "residents",
    ]) {
      await go("/" + path);
      if (path === "projets/projets") await has(/Découvrir les trois éditions/);
      await fit(path.replaceAll("/", "-"));
    }
    await go("/u/dashboard");
    await has("Voir mon profil public ↗");
    await main.getByText("Déconnexion").click();
    await has("Connecter mon portefeuille");
    assert.equal(await main.locator(".profile-id").count(), 0);
    assert.equal(requests.length, 0);
    console.log("signatures", requests.length);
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
      e.stack.split("\n").filter((l) => l.includes("check-space")),
    );
    process.exitCode = 1;
  })
  .finally(() => p.destroy());
