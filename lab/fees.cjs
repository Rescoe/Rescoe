// Read-only quote. No account, signer or artwork is sent to the RPC.
const { Contract, JsonRpcProvider, formatEther } = require("ethers");
const rpc = new JsonRpcProvider("https://mainnet.base.org", 8453, { batchMaxCount: 1 });
async function run() {
  const blockTag = await rpc.getBlockNumber();
  const price = BigInt(await rpc.send("eth_gasPrice", []));
  const oracle = new Contract(
    "0x420000000000000000000000000000000000000f",
    ["function getL1FeeUpperBound(uint256) view returns(uint256)"],
    rpc,
  );
  const fees = {};
  for (const size of [512, 1024, 3072, 12288, 24576, 32768])
    fees[size] = await oracle.getL1FeeUpperBound(size, { blockTag });
  console.log(blockTag, "wei/gas", String(price), "L1 wei", fees);
  // Each row is [measured gas for operation, upper size in bytes, number of transactions].
  const operations = {
    store: [572067n, 3072, 1],
    membership: [5715222n, 32768, 1],
    playground: [2100072n, 12288, 1],
    annual: [370709n, 1024, 1],
    chunksAndFile: [57262015n, 24576, 13],
    publish: [244736n, 512, 1],
    submit: [48658n, 512, 1],
    decision: [33398n, 512, 1],
    list: [46191n, 512, 1],
    buy: [87800n, 512, 1],
    withdraw: [32373n, 512, 1],
  };
  let total = 0n;
  for (const [name, [gas, size, count]] of Object.entries(operations)) {
    const l2 = gas * price,
      l1 = fees[size] * BigInt(count);
    total += l2 + l1;
    console.log(name, String(l2), String(l1), formatEther(l2 + l1));
  }
  console.log("gas ETH", formatEther(total), "30% margin", formatEther((total * 13n) / 10n));
}
run()
  .catch((e) => {
    console.error(e.code || e.name);
    process.exitCode = 1;
  })
  .finally(() => rpc.destroy());
