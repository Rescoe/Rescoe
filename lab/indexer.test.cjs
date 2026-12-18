const { test } = require("node:test");
const assert = require("node:assert/strict");
const { events, sync, sales, salesCsv } = require("./indexer.cjs");
test("pagination, confirmations, reprise, panne, rejeu, réorganisation", async () => {
  const contract = "0x" + "1".repeat(40);
  const args = { contract, first: 2, span: 3, limit: 1, confirmations: 2 };
  const encoded = events.encodeEventLog("Sold", [4, contract, contract, contract, 101, 17]);
  let head = 9,
    branch = 0,
    calls = 0,
    down = false,
    disk;
  const persist = (s) => (disk = structuredClone(s));
  const hash = (n) => "block" + n + (n >= 5 ? branch : 0);
  const p = {
    getNetwork: async () => ({ chainId: 31337n }),
    getBlockNumber: async () => head,
    getBlock: async (n) => ({ hash: hash(n), timestamp: 1000 + n }),
    getLogs: async ({ fromBlock, toBlock }) => {
      calls++;
      if (down) throw Error("offline");
      assert.ok(toBlock - fromBlock < 3);
      const log = {
        ...encoded,
        index: 0,
        transactionHash: "tx" + branch,
        blockNumber: 6,
        blockHash: hash(6),
      };
      return fromBlock <= 6 && toBlock >= 6 ? [log, log] : [];
    },
  };
  assert.equal((await sync(p, args, null, persist)).caughtUp, false);
  down = true;
  await assert.rejects(sync(p, args, disk, persist));
  assert.equal(disk.batches.length, 1);
  down = false;
  assert.equal((await sync(p, args, disk, persist)).cursor, 8);
  assert.equal(sales(disk).length, 1);
  assert.equal(sales(disk)[0].netWei, "84");
  assert.match(salesCsv(disk), /"101";"17";"84"/);
  assert.equal(salesCsv(disk).trim().split("\n").length, 2);
  await sync(p, args, disk, persist);
  assert.equal(calls, 3);
  branch++;
  await sync(p, args, disk, persist);
  assert.equal(sales(disk)[0].transactionHash, "tx1");
  head = 6;
  await sync(p, args, disk, persist);
  assert.equal(sales(disk).length, 0);
});
