const fs = require("node:fs"),
  path = require("node:path");
function inputs() {
  const sources = {};
  for (const file of fs.readdirSync("season").filter((f) => f.endsWith(".sol")))
    sources[file] = { content: fs.readFileSync("season/" + file, "utf8") };
  sources["RescoeFileStore.sol"] = {
    content: fs.readFileSync("../../Neo-Rescoe/contracts/src/RescoeFileStore.sol", "utf8"),
  };
  const input = {
    language: "Solidity",
    sources,
    settings: {
      optimizer: { enabled: true, runs: 1 },
      viaIR: true,
      evmVersion: "shanghai",
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"] } },
    },
  };

  return { sources, input };
}
function hash(input) {
  return require("node:crypto")
    .createHash("sha256")
    .update(
      JSON.stringify([
        require("solc").version(),
        require("@openzeppelin/contracts/package.json").version,
        input,
      ]),
    )
    .digest("hex");
}
function cached() {
  const manifest = JSON.parse(fs.readFileSync("build-season/manifest.json", "utf8"));
  if (hash(inputs().input) !== manifest.hash) throw Error("Recompile season first");
  return Object.fromEntries(manifest.names.map((n) => [n, require("./build-season/" + n + ".json")]));
}
function compile() {
  const { sources, input } = inputs();
  const out = JSON.parse(
    require("solc").compile(JSON.stringify(input), {
      import: (p) => ({ contents: fs.readFileSync(require.resolve(p), "utf8") }),
    }),
  );
  const failures = (out.errors ?? []).filter((e) => e.severity === "error");
  if (failures.length) throw Error(failures.map((e) => e.formattedMessage).join("\n"));
  const artifacts = {};
  fs.mkdirSync("build-season", { recursive: true });
  for (const name in sources)
    for (const [id, a] of Object.entries(out.contracts[name])) {
      const length = a.evm.deployedBytecode.object.length / 2;
      if (!length) continue;
      console.log(id, length);
      if (length > 24576) console.error(id + " over EIP-170");
      artifacts[id] = a;
      fs.writeFileSync(path.join("build-season", id + ".json"), JSON.stringify(a));
    }
  if (Object.values(artifacts).some((a) => a.evm.deployedBytecode.object.length / 2 > 24576))
    throw Error("EIP-170");
  fs.writeFileSync(
    "build-season/manifest.json",
    JSON.stringify({ hash: hash(input), names: Object.keys(artifacts) }),
  );
  return artifacts;
}
module.exports = { compile, cached };
if (require.main === module) compile();
