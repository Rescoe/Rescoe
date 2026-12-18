// Isolated in-memory chain. No local or remote wallet, no forwarded RPC.
const http = require("node:http");
const { ZeroAddress, keccak256 } = require("ethers");
const { local, deploy, compile } = require("./chain.cjs");
const { archive, storeFile, publish } = require("./publication.cjs");
const { restore, unpack } = require("./restore.cjs");
async function start() {
  const artifacts = compile();
  const {
    raw,
    provider,
    accounts: [deployer, admin, artist, , treasury, curator, issuer],
  } = await local();
  const store = await deploy(artifacts, "RescoeFileStore", deployer);
  const members = await deploy(artifacts, "AdhesionRescoe", deployer, [
    admin.address,
    ZeroAddress,
    ZeroAddress,
  ]);
  const nft = await deploy(artifacts, "Playground", deployer, [
    admin.address,
    store.target,
    members.target,
    treasury.address,
    curator.address,
    issuer.address,
    100,
  ]);
  const art = nft.connect(artist);
  await (
    await members
      .connect(artist)
      .safeMint("local", "Local", "Test", 0, "Test", "", true, false, { value: await members.mintPrice() })
  ).wait();
  let busy = false;
  const origin = "http://127.0.0.1:3210";
  const server = http.createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    const reply = (status, data) => {
      res.writeHead(status);
      res.end(JSON.stringify(data));
    };
    if (req.headers.origin !== origin || req.headers.host !== "127.0.0.1:3211") return reply(403, {});
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "POST");
    if (req.method === "OPTIONS") return reply(204, {});
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json" ||
      !["/status", "/publish", "/submit"].includes(req.url)
    )
      return reply(400, {});
    if (busy) return reply(409, {});
    busy = true;
    try {
      const buffers = [];
      let size = 0;
      for await (const chunk of req) {
        if ((size += chunk.length) > 1510000) return reply(413, {});
        buffers.push(chunk);
      }
      const data = await archive(Buffer.concat(buffers).toString());
      const hash = keccak256(data);
      if (req.url === "/publish") {
        await storeFile(store.connect(artist), data);
        await publish(art, hash);
      }
      const id = await art.edition(hash);
      if (!id) return reply(200, { state: "draft", bytes: data.length });
      if ((await art.author(id)) !== artist.address) throw Error();
      const events = await art.queryFilter(art.filters.Published(id, artist.address, hash), 0, "latest");
      if (events.length !== 1) throw Error("Publication ambiguë");
      const [event] = events;
      const receipt = await event.getTransactionReceipt();
      if (
        receipt.status !== 1 ||
        receipt.blockHash !== event.blockHash ||
        receipt.from !== artist.address ||
        receipt.to !== nft.target ||
        (await provider.getBlock(receipt.blockNumber))?.hash !== receipt.blockHash ||
        (await art.content(id)) !== hash
      )
        throw Error("Provenance non confirmée");
      if (req.url === "/submit" && (await art.review(id)) === 0n) await (await art.submit(id)).wait();
      reply(200, {
        state: ["confirmed", "submitted", "accepted", "declined"][Number(await art.review(id))],
        chain: 31337,
        contract: nft.target,
        author: artist.address,
        token: String(id),
        transaction: event.transactionHash,
        block: receipt.blockNumber,
        blockHash: receipt.blockHash,
        feeWei: receipt.fee.toString(),
        hash,
        bytes: data.length,
      });
    } catch {
      reply(422, {});
    } finally {
      busy = false;
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject).listen(3211, "127.0.0.1", resolve);
  });
  async function decide(id, yes) {
    await (await nft.connect(curator).decide(id, yes)).wait();
  }
  return {
    server,
    decide,
    read: async (id) => unpack(await restore(provider, nft.target, id)),
    close: async () => {
      server.close();
      await raw.disconnect();
    },
  };
}
if (require.main === module)
  start()
    .then((lab) => {
      console.log("Prêt sur http://127.0.0.1:3210/playground · décision locale : oui 1 ou non 1");
      require("node:readline")
        .createInterface({ input: process.stdin })
        .on("line", async (line) => {
          const match = /^(oui|non) ([1-9][0-9]*)$/.exec(line);
          if (!match) return;
          try {
            await lab.decide(match[2], match[1] === "oui");
            console.log("Décision enregistrée");
          } catch {
            console.log("Proposition indisponible");
          }
        });
    })
    .catch(() => {
      console.error("Démarrage impossible");
      process.exitCode = 1;
    });
module.exports = { start };
