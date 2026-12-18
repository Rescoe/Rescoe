// Reads public receipts only. No account or signing API.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { JsonRpcProvider, formatEther, Contract, Interface } = require("ethers");
const provider = new JsonRpcProvider("https://sepolia.base.org", 84532, { batchMaxCount: 1 });
const read = (file) =>
  fs
    .readFileSync("private/" + file + "-84532.jsonl", "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
async function audit() {
  assert.equal(BigInt(await provider.send("eth_chainId", [])), 84532n);
  const deploy = read("season"),
    recipe = read("recipe");
  const transactions = deploy
    .filter((x) => x.pending)
    .map((x) => ({
      hash: x.pending,
      step:
        deploy.find((y) => y.hash === x.pending)?.name ||
        ["image", "finalisation", "egg", "wing"][x.nonce - 14],
    }));
  for (const item of recipe.filter((x) => x.block)) transactions.push({ step: item.step, hash: item.hash });
  assert.equal(new Set(transactions.map((x) => x.hash)).size, transactions.length);
  assert(recipe.every((r) => transactions.some((x) => x.hash === r.hash)));
  const profile = require("./profile-season.cjs");
  const artifacts = require("./compile-season.cjs").cached();
  const member = new Contract(profile.NEXT_PUBLIC_RESCOE_ADHERENTS, artifacts.AdhesionRescoe.abi, provider);
  const reg = new Contract(profile.RESCOE_TEST_REGISTRY, artifacts.ResCoellectionManager.abi, provider);
  const roles = deploy[0].roles;
  const found = await reg.getCollectionsByUser(roles.artist);
  const contracts = Object.fromEntries(deploy.filter((x) => x.contract).map((x) => [x.name, x.contract]));
  contracts.activeStorage = await member.insectStorage();
  for (const row of found) contracts[row.collectionType] = row.collectionAddress;
  for (const target of Object.values(contracts)) assert.notEqual(await provider.getCode(target), "0x");
  assert.equal(await reg.getActiveAdhesion(), member.target);
  assert.equal(await member.levelDurations(0), 2592000n);
  const api = new Interface(artifacts.ArtNFTV2.abi);
  let l1 = 0n,
    l2 = 0n,
    gas = 0n;
  for (const tx of transactions) {
    const receipt = await provider.send("eth_getTransactionReceipt", [tx.hash]);
    assert(receipt && receipt.status === "0x1" && receipt.transactionHash === tx.hash, tx.step);
    assert(
      Object.values(roles)
        .map((a) => a.toLowerCase())
        .includes(receipt.from),
    );
    tx.block = Number(receipt.blockNumber);
    tx.gas = Number(receipt.gasUsed);
    tx.l1Wei = BigInt(receipt.l1Fee).toString();
    tx.l2Wei = (BigInt(receipt.gasUsed) * BigInt(receipt.effectiveGasPrice)).toString();
    l1 += BigInt(tx.l1Wei);
    l2 += BigInt(tx.l2Wei);
    gas += BigInt(tx.gas);
    if (receipt.contractAddress) tx.created = receipt.contractAddress;
    if (/^buy-[02]-/.test(tx.step)) {
      const event = receipt.logs
        .filter((log) => log.address === receipt.to)
        .map((log) => api.parseLog(log))
        .find((e) => e?.name === "SaleSplit");
      const primary = tx.step.endsWith("-1");
      assert.equal(event.args.association, (event.args.price * (primary ? 10n : 3n)) / 100n);
      assert.equal(event.args.artistNet, (event.args.price * (primary ? 90n : 7n)) / 100n);
      assert.equal(event.args.sellerNet, (event.args.price * (primary ? 0n : 90n)) / 100n);
    }
  }
  const balances = {};
  for (const [role, a] of Object.entries(roles)) balances[role] = formatEther(await provider.getBalance(a));
  const evidence = {
    chainId: 84532,
    registry: reg.target,
    contracts,
    roles,
    balances,
    block: await provider.getBlockNumber(),
    gas: String(gas),
    l1ETH: formatEther(l1),
    l2ETH: formatEther(l2),
    totalFeesETH: formatEther(l1 + l2),
    transactions,
  };
  console.log(transactions.length, evidence.totalFeesETH, balances, contracts.activeStorage);
  fs.writeFileSync("../docs/RECEIPTS_84532_2027.json", JSON.stringify(evidence, null, 2) + "\n");
}
audit()
  .catch((e) => {
    console.error(e.code, e.message.slice(0, 150));
    process.exitCode = 1;
  })
  .finally(() => provider.destroy());
