// No signer, no dotenv. Only public contract addresses from the neighbouring manifest.
const fs = require("node:fs"),
  { JsonRpcProvider, Contract, Interface, keccak256 } = require("ethers");
const root = "../../HardhatRescoe/";
const dir = root + "artifacts/build-info/";
const builds = fs.readdirSync(dir).map((f) => JSON.parse(fs.readFileSync(dir + f)));
const p = new JsonRpcProvider("https://mainnet.base.org", 8453, { batchMaxCount: 1 });
async function run() {
  const blockTag = await p.getBlockNumber();
  const report = {
    blockTag,
    compilers: builds.map((b) => [
      b.solcLongVersion,
      b.input.settings.optimizer,
      b.input.settings.viaIR,
      b.input.settings.evmVersion,
    ]),
    contracts: [],
    collections: [],
  };
  for (const { name, address, network } of require(root + "deployed.json").contracts) {
    if (network !== "base") continue;
    const code = await p.getCode(address, blockTag);
    const artifact = builds
      .flatMap((b) => Object.values(b.output.contracts))
      .map((x) => x[name])
      .find(Boolean);
    const row = {
      name,
      address,
      hash: keccak256(code),
      bytes: (code.length - 2) / 2,
      exact: artifact ? "0x" + artifact.evm.deployedBytecode.object === code : null,
    };
    const slot = await p.getStorage(
      address,
      "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc",
      blockTag,
    );
    if (BigInt(slot)) row.implementation = slot;
    report.contracts.push(row);
    if (!["ResCoellectionManager", "AdhesionRescoe"].includes(name)) continue;
    const abi = require(
      "../src/components/ABI/" + (name === "AdhesionRescoe" ? "ABIAdhesion" : "ABI_Collections") + ".json",
    );
    const c = new Contract(address, abi, p);
    row.absentSelectors = [];
    new Interface(abi).forEachFunction((f) => {
      if (!code.includes(f.selector.slice(2))) row.absentSelectors.push(f.format());
    });
    for (const key of [
      "owner",
      "admin",
      "rewardRelayer",
      "mintPrice",
      "annualDuration",
      "maxMintsPerYear",
      "getTotalCollectionsMinted",
      "adhesionContractCount",
    ]) {
      if (c[key])
        row[key] = await c[key]({ blockTag })
          .then(String)
          .catch(() => null);
    }
    for (let i = 0; i < Math.min(50, Number(row.adhesionContractCount)); i++)
      (row.memberships ??= []).push(await c.adhesionContracts(i, { blockTag }));
    for (let i = 0; i < Math.min(500, Number(row.getTotalCollectionsMinted)); i += 20) {
      const list = await c.getCollectionsPaginated(i, 20, { blockTag });
      for (const item of list) {
        const uri = await c.getCollectionURI(item.id, { blockTag }).catch(() => null);
        const token = new Contract(
          item.collectionAddress,
          [
            "function owner() view returns(address)",
            "function totalSupply() view returns(uint256)",
            "function tokenURI(uint256) view returns(string)",
          ],
          p,
        );
        const read = async (fn, ...args) =>
          token[fn](...args, { blockTag })
            .then(String)
            .catch(() => null);
        const classify = (u) =>
          u?.startsWith("ipfs://") || u?.includes("/ipfs/")
            ? "ipfs"
            : u?.startsWith("data:")
              ? "data"
              : u
                ? "external"
                : "unknown";
        report.collections.push({
          id: String(item.id),
          contract: item.collectionAddress,
          creator: item.creator,
          owner: await read("owner"),
          supply: await read("totalSupply"),
          cover: classify(uri),
          token1: classify(await read("tokenURI", 1)),
        });
      }
    }
  }
  fs.writeFileSync("inventory.json", JSON.stringify(report, null, 2) + "\n");
  console.log(blockTag, report.contracts.length, report.collections.length);
}
run()
  .catch((e) => {
    console.error(e.code || e.name, e.error?.code, e.payload?.method, e.error?.message?.slice(0, 100));
    process.exitCode = 1;
  })
  .finally(() => p.destroy());
