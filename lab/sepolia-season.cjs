// Default mode uses only the public address. Never load a signer during a preflight.
const { JsonRpcProvider, formatEther, getAddress } = require("ethers");
const fs = require("node:fs");
const { guard, local } = require("./chain.cjs");
const { install, insect } = require("./season.cjs");
const address = "0x81919b8c62719B288D106946D4F3036A1f79C8d1";
const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
async function run() {
  const [flag, artist, relay] = process.argv.slice(2);
  if (![undefined, "--check", "--local", "--deploy-84532"].includes(flag)) throw Error("Option refusée");
  const dry = flag === "--local";
  const lab = dry ? await local() : null;
  const provider = dry
    ? lab.provider
    : new JsonRpcProvider("https://sepolia.base.org", 84532, { batchMaxCount: 1 });
  const mode = dry ? "local" : "sepolia";
  const owner = dry ? lab.accounts[0].address : address;
  try {
    guard(BigInt(await provider.send("eth_chainId", [])), mode);
    const [balance, fee, block] = await Promise.all([
      provider.getBalance(owner),
      provider.getFeeData(),
      provider.getBlockNumber(),
    ]);
    const ceiling = fee.maxFeePerGas || fee.gasPrice;
    if (!ceiling) throw Error("Tarif inconnu");
    const budget = 32000000n * ceiling;
    console.log(
      mode,
      block,
      owner,
      "ETH test",
      formatEther(balance),
      "32M gas hors frais L1",
      formatEther(budget),
    );
    if (!dry && flag !== "--deploy-84532") return;
    if (balance < budget) throw Error("Solde de test insuffisant");
    const roles = {
      treasury: owner,
      artist: dry ? lab.accounts[1].address : getAddress(artist),
      relay: dry ? lab.accounts[2].address : getAddress(relay),
    };
    if (new Set(Object.values(roles)).size !== 3) throw Error("Rôles de recette distincts requis");
    for (const role of Object.values(roles)) {
      if (BigInt(role) === 0n || (await provider.getCode(role)) !== "0x")
        throw Error("Compte de test simple requis");
    }
    const journal = "private/season-84532.jsonl";
    if (!dry && fs.existsSync(journal))
      throw Error("Journal existant. Vérifier les reçus avant toute reprise.");
    const artifacts = dry
      ? require("./compile-season.cjs").cached()
      : require("./compile-season.cjs").compile();
    const signer = dry ? lab.accounts[0] : require("./sepolia.cjs").account().connect(provider);
    if (signer.address !== owner) throw Error("Compte de déploiement incorrect");
    const log = (entry) => {
      if (!dry) fs.appendFileSync(journal, JSON.stringify(entry) + "\n");
      console.log(entry);
    };
    if (!dry) fs.writeFileSync(journal, JSON.stringify({ block, roles }) + "\n", { flag: "wx" });
    const record = (name, r) =>
      log({ name, hash: r.hash, block: r.blockNumber, contract: r.contractAddress, gas: String(r.gasUsed) });
    if (!dry) {
      let remaining = 2000000000000000n;
      const submit = signer.sendTransaction.bind(signer);
      signer.sendTransaction = async (tx) => {
        guard(BigInt(await provider.send("eth_chainId", [])), "sepolia");
        const gasLimit = ((await signer.estimateGas(tx)) * 12n) / 10n;
        const fees = await provider.getFeeData();
        if (!fees.maxFeePerGas || tx.value || gasLimit > 8000000n) throw Error("Unexpected payment");
        remaining -= gasLimit * fees.maxFeePerGas;
        if (remaining < 0n) throw Error("Test gas budget");
        const sent = await submit({
          ...tx,
          chainId: 84532,
          gasLimit,
          maxFeePerGas: fees.maxFeePerGas,
          maxPriorityFeePerGas: fees.maxPriorityFeePerGas,
        });
        log({ pending: sent.hash, nonce: sent.nonce });
        return sent;
      };
    }
    const contracts = await install(artifacts, signer, signer, roles, mode, record);
    for (const c of Object.values(contracts))
      if ((await provider.getCode(c.target)) === "0x") throw Error("Code manquant");
    for (const key of ["egg", "wing"]) {
      await insect(contracts.bugs, key, "Test " + key, "Fixture", gif, mode);
      if (!(await contracts.bugs.isInsectRegistered(key))) throw Error("Clé absente");
      log({ registered: key });
    }
    log({ registry: contracts.registry.target, chain: dry ? 31337 : 84532 });
  } finally {
    provider.destroy();
    if (lab) await lab.raw.disconnect();
  }
}
run().catch((e) => {
  console.error(e.shortMessage || e.code || e.message.slice(0, 120));
  process.exitCode = 1;
});
