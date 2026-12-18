// Windows DPAPI, CurrentUser. Never print a key or put it in arguments/environment.
const fs = require("node:fs");
const cp = require("node:child_process");
const { Wallet, JsonRpcProvider, ContractFactory } = require("ethers");
const { guard, compile } = require("./chain.cjs");

function protect(bytes, action) {
  if (process.platform !== "win32" || !["Protect", "Unprotect"].includes(action)) throw Error();
  const cmd =
    "Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::ReadLine()); [Console]::Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::" +
    action +
    "($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))";
  const r = cp.spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", cmd], {
    windowsHide: true,
    input: bytes.toString("base64") + "\n",
    encoding: "utf8",
  });
  if (r.status !== 0 || !r.stdout || r.stderr) throw Error();
  return Buffer.from(r.stdout, "base64");
}
function account(role="sepolia") {
  if(!["sepolia","season-artist","season-relay","season-buyer"].includes(role))throw Error("Role")
  const file="private/"+role+".dpapi";
  if (process.cwd() !== __dirname || cp.spawnSync("git", ["check-ignore", "-q", file]).status !== 0)
    throw Error();
  fs.mkdirSync("private", { recursive: true });
  if (!fs.existsSync(file)) {
    const key = Buffer.from(Wallet.createRandom().privateKey.slice(2), "hex");
    fs.writeFileSync(file, protect(key, "Protect"), { flag: "wx", mode: 0o600 });
    key.fill(0);
  }
  const key = protect(fs.readFileSync(file), "Unprotect");
  const wallet = new Wallet("0x" + key.toString("hex"));
  key.fill(0);
  return wallet;
}
async function run() {
  const wallet = account();
  console.log("Base Sepolia only", wallet.address);
  if (!process.argv.includes("--estimate") && !process.argv.includes("--deploy-store")) return;
  const provider = new JsonRpcProvider("https://sepolia.base.org", 84532);
  try {
    guard((await provider.getNetwork()).chainId, "sepolia");
    const a = compile().RescoeFileStore;
    const factory = new ContractFactory(a.abi, a.evm.bytecode.object, wallet.connect(provider));
    const tx = await factory.getDeployTransaction();
    const gas = await provider.estimateGas({ ...tx, from: wallet.address });
    const balance = await provider.getBalance(wallet.address);
    console.log("FileStore gas", String(gas), "test wei", String(balance));
    if (process.argv.includes("--deploy-store")) {
      guard(BigInt(await provider.send("eth_chainId", [])), "sepolia");
      if (!balance || gas > 800000n) throw Error();
      const contract = await factory.deploy({ chainId: 84532, gasLimit: 800000n });
      console.log("pending", contract.deploymentTransaction().hash);
      await contract.waitForDeployment();
      console.log("confirmed", contract.target);
    }
  } finally {
    provider.destroy();
  }
}
module.exports={account}
if(require.main===module)run().catch(() => {
  console.error("Opération refusée ou indisponible. Vérifier DPAPI, réseau et solde de test.");
  process.exitCode = 1;
});
