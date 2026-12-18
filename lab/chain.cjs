const fs = require("node:fs");
const { BrowserProvider, ContractFactory } = require("ethers");
function guard(chain, mode) {
  if (!((mode === "local" && chain === 31337n) || (mode === "sepolia" && chain === 84532n)))
    throw Error("Réseau refusé");
}
function compile() {
  const sources = {};
  for (const [name, path] of Object.entries({
    Playground: "Playground.sol",
    RescoeFileStore: "../../Neo-Rescoe/contracts/src/RescoeFileStore.sol",
    AdhesionRescoe: "../../HardhatRescoe/contracts/AdhesionRescoe.sol",
    IReward: "../../HardhatRescoe/contracts/IReward.sol",
  }))
    sources[name + ".sol"] = { content: fs.readFileSync(path, "utf8") };
  const input = {
    language: "Solidity",
    sources,
    settings: {
      optimizer: { enabled: true, runs: 1 },
      viaIR: true,
      evmVersion: "shanghai",
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
    },
  };
  const out = JSON.parse(
    require("solc").compile(JSON.stringify(input), {
      import: (p) => ({ contents: fs.readFileSync(require.resolve(p), "utf8") }),
    }),
  );
  for (const e of out.errors ?? []) if (e.severity === "error") throw Error(e.formattedMessage);
  return Object.assign({}, ...Object.values(out.contracts));
}
async function local() {
  const raw = require("ganache").provider({
    logging: { quiet: true },
    chain: { chainId: 31337, hardfork: "shanghai" },
  });
  const provider = new BrowserProvider(raw, undefined, { cacheTimeout: -1, pollingInterval: 20 });
  guard((await provider.getNetwork()).chainId, "local");
  return { raw, provider, accounts: await provider.listAccounts() };
}
async function deploy(artifacts, name, signer, args = [], mode = "local") {
  guard((await signer.provider.getNetwork()).chainId, mode);
  const artifact = artifacts[name];
  const c = await new ContractFactory(artifact.abi, artifact.evm.bytecode.object, signer).deploy(...args);
  const receipt = await c.deploymentTransaction().wait();
  console.log(name, String(receipt.gasUsed));
  return c;
}
module.exports = { guard, compile, local, deploy };
