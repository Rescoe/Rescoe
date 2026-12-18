// Incremental, reconstructible ledger. One file per chain, contract and deployment block.
const fs = require("node:fs");
const { Interface, JsonRpcProvider, getAddress } = require("ethers");
const events = new Interface([
  "event Published(uint256 indexed token,address indexed creator,bytes32 indexed file)",
  "event Reviewed(uint256 indexed token,uint8 state,address actor)",
  "event Sold(uint256 indexed token,address indexed seller,address indexed buyer,address recipient,uint256 gross,uint256 fee)",
  "event Paid(address indexed recipient,uint256 amount)",
  "event Transfer(address indexed from,address indexed to,uint256 indexed token)",
]);
const key = (log) => log.transactionHash + ":" + log.index;
async function sync(
  provider,
  { contract, first, confirmations = 12, span = 500, limit = 8 },
  previous,
  persist = () => {},
) {
  contract = getAddress(contract);
  if (
    ![first, confirmations, span, limit].every(Number.isSafeInteger) ||
    first < 0 ||
    confirmations < 0 ||
    span < 1 ||
    span > 2000 ||
    limit < 1 ||
    limit > 50
  )
    throw Error("Bornes invalides");
  const chain = String((await provider.getNetwork()).chainId);
  const state = previous ? structuredClone(previous) : { contract, chain, first, batches: [] };
  if (state.chain !== chain || state.contract !== contract || state.first !== first)
    throw Error("Index incompatible");
  const tip = (await provider.getBlockNumber()) - confirmations;
  const block = async (n) => {
    const b = await provider.getBlock(n);
    if (!b?.hash) throw Error("Bloc indisponible");
    return b;
  };
  while (state.batches.length) {
    const last = state.batches.at(-1);
    if (last.end <= tip && last.hash === (await block(last.end)).hash) break;
    state.batches.pop();
  }
  const seen = new Set(state.batches.flatMap((b) => b.rows.map(key)));
  let cursor = state.batches.length ? state.batches.at(-1).end + 1 : first;
  for (let count = 0; count < limit && cursor <= tip; count++) {
    const end = Math.min(tip, cursor + span - 1);
    const head = await block(end);
    const logs = await provider.getLogs({ address: contract, fromBlock: cursor, toBlock: end });
    const rows = [];
    for (const log of logs) {
      if (log.removed || seen.has(key(log))) continue;
      const parsed = events.parseLog(log);
      if (!parsed) continue;
      const args = parsed.fragment.inputs.map((input, i) => [input.name, String(parsed.args[i])]);
      const b = await block(log.blockNumber);
      if (b.hash !== log.blockHash) throw Error("Réorganisation");
      rows.push({
        transactionHash: log.transactionHash,
        index: log.index,
        block: log.blockNumber,
        date: new Date(b.timestamp * 1000).toISOString(),
        name: parsed.name,
        ...Object.fromEntries(args),
      });
      seen.add(key(log));
    }
    if (
      (await block(end)).hash !== head.hash ||
      (state.batches.length && (await block(cursor - 1)).hash !== state.batches.at(-1).hash)
    )
      throw Error("Réorganisation");
    state.batches.push({ end, hash: head.hash, rows });
    cursor = end + 1;
    persist(state);
  }
  persist(state);
  return { state, cursor, tip, caughtUp: cursor > tip };
}
function sales(state) {
  // Only Sold is revenue evidence. Transfer and Paid cannot add a second sale.
  return state.batches
    .flatMap((b) => b.rows)
    .filter((row) => row.name === "Sold")
    .map((r) => ({
      ...r,
      chain: state.chain,
      contract: state.contract,
      netWei: String(BigInt(r.gross) - BigInt(r.fee)),
    }));
}
function salesCsv(state) {
  const fields = [
    "chain",
    "contract",
    "block",
    "date",
    "transactionHash",
    "index",
    "token",
    "seller",
    "buyer",
    "recipient",
    "gross",
    "fee",
    "netWei",
  ];
  const cell = (value) => {
    const text = String(value);
    if (!text || value == null || /^[s]*[-+=@]/.test(text)) throw Error("Champ invalide");
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return (
    [
      fields.map((k) => (k === "gross" ? "grossWei" : k === "fee" ? "feeWei" : k)).join(";"),
      ...sales(state).map((row) => fields.map((k) => cell(row[k])).join(";")),
    ].join("\r\n") + "\r\n"
  );
}
if (require.main === module) {
  const [url, contract, start, file, csv] = process.argv.slice(2);
  const provider = new JsonRpcProvider(url);
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  const persist = (state) => {
    const tmp = file + "." + process.pid + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(state), { flag: "wx" });
    fs.renameSync(tmp, file);
  };
  sync(provider, { contract, first: Number(start) }, previous, persist)
    .then(({ state, cursor, tip, caughtUp }) => {
      if (csv && caughtUp) fs.writeFileSync(csv, salesCsv(state), { flag: "wx" });
      console.log({ cursor, tip, caughtUp, sales: sales(state).length });
    })
    .catch(() => {
      console.error("Reprise requise depuis le dernier lot.");
      process.exitCode = 1;
    })
    .finally(() => provider.destroy());
}
module.exports = { events, sync, sales, salesCsv };
