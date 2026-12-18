const ganache = require("ganache");
const { BrowserProvider, Contract, keccak256 } = require("ethers");
const fs = require("node:fs");
async function run() {
  const address = ["../.env.local", "../.env"]
    .map(
      (f) =>
        fs.existsSync(f) &&
        fs
          .readFileSync(f, "utf8")
          .match(/^NEXT_PUBLIC_RESCOE_ADHERENTS\s*=\s*["']?(0x[a-fA-F0-9]{40})\b/m)?.[1],
    )
    .find(Boolean);
  if (!address) throw Error("configuration");
  const blockNumber = require("./inventory.json").blockTag;
  const local = ganache.provider({
    chain: { chainId: 31337 },
    logging: { quiet: true },
    fork: { url: "https://mainnet.base.org", blockNumber },
  });
  const provider = new BrowserProvider(local);
  if ((await provider.getNetwork()).chainId !== 31337n) throw Error("chain");
  const signer = await provider.getSigner(4);
  const c = new Contract(address, require("../src/components/ABI/ABIAdhesion.json"), signer);
  const code = await provider.getCode(address);
  console.log("runtime", keccak256(code), "length", (code.length - 2) / 2);
  const rates = new Contract(
    address,
    ["trialPrice", "annualPrice", "autoPrice"].map((n) => "function " + n + "() view returns(uint256)"),
    provider,
  );
  const [trial, annualPrice, autoPrice] = await Promise.all([
    rates.trialPrice(),
    rates.annualPrice(),
    rates.autoPrice(),
  ]);
  console.log("trial annual auto", String(trial), String(annualPrice), String(autoPrice));
  console.log("test account funded", (await provider.getBalance(signer.address)) > autoPrice);
  for (const name of ["owner", "artist", "relayer"]) {
    if (!c[name]) continue;
    const destination = await c[name]().catch(() => null);
    if (!destination) continue;
    const target = await provider.getCode(destination);
    console.log(
      name,
      target === "0x" ? "no code" : target.startsWith("0xef0100") ? "delegation" : "contract",
    );
  }
  const price = await c.mintPrice();
  console.log("price", String(price));
  for (const [annual, auto, value] of [
    [false, false, trial],
    [true, true, autoPrice],
    [false, false, price / 2n],
    [false, false, price],
    [true, false, price],
    [true, true, price],
    [false, true, price],
  ]) {
    try {
      await c.safeMint.staticCall("test", "test", "test", 0, "Test", "", annual, auto, { value });
      console.log(annual, auto, String(value), "ok");
    } catch (e) {
      if (e.code !== "CALL_EXCEPTION") throw e;
      console.log(annual, auto, String(value), e.revert?.name || "revert");
    }
  }
}
run().catch((e) => {
  console.error(e.code || e.name);
  process.exitCode = 1;
});
