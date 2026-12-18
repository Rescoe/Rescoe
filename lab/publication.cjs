const { keccak256, ZeroAddress } = require("ethers");
const { guard } = require("./chain.cjs");
const { gzipSync } = require("node:zlib");
const fs = require("node:fs");

async function fixture() {
  const { playgroundPackage } = await import("../../Neo-Rescoe/src/modules/atelier/playground.ts");
  const vendor = (name) =>
    fs.readFileSync("../../Neo-Rescoe/public/vendor/onchain/" + name + ".b64", "utf8").trim();
  return playgroundPackage(
    {
      title: "Point de départ",
      credits: "Fixture locale",
      license: "CC0 (code de test)",
      code: "function setup(){createCanvas(1,1);background(0);noLoop()}",
      seed: "test",
      params: "{}",
      preview:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      engine: vendor("engine"),
      runtime: vendor("runtime"),
    },
    true,
  );
}
async function archive(text) {
  const { verifyPackage } = await import("../src/lib/playground.ts");
  const verified = await verifyPackage(text);
  // The stable engine goes first so every work reuses its data contracts.
  const engine = Buffer.from(verified.work.engine, "base64");
  verified.work.engine = "";
  const header = Buffer.alloc(8);
  header.write("RPG1");
  header.writeUInt32BE(engine.length, 4);
  return Buffer.concat([header, engine, gzipSync(JSON.stringify(verified), { level: 9 })]);
}
async function storeFile(store, data) {
  guard((await store.runner.provider.getNetwork()).chainId, "local");
  const hash = keccak256(data),
    chunks = [];
  let gas = 0n;
  if (!(await store.exists(hash))) {
    const engineEnd = data.subarray(0, 4).toString() === "RPG1" ? 8 + data.readUInt32BE(4) : 0;
    for (let i = 0; i < data.length; ) {
      const end = Math.min(i + 24000, i < engineEnd ? engineEnd : data.length);
      const part = data.subarray(i, end),
        digest = keccak256(part);
      i = end;
      if ((await store.chunkPointer(digest)) === ZeroAddress) {
        const receipt = await (await store.writeChunk(part, { gasLimit: 6500000 })).wait();
        gas += receipt.gasUsed;
      }
      chunks.push(digest);
    }
    gas += (await (await store.createFile(chunks, { gasLimit: 10000000 })).wait()).gasUsed;
  }
  if (!(await store.exists(hash))) throw Error("Empreinte invalide");
  console.log("storage", data.length, chunks.length, String(gas));
  return hash;
}
async function publish(nft, hash) {
  guard((await nft.runner.provider.getNetwork()).chainId, "local");
  const prior = await nft.edition(hash);
  if (prior) {
    if ((await nft.author(prior)) !== (await nft.runner.getAddress())) throw Error("Attribution différente");
    return prior;
  }
  const tx = await nft.publish(hash);
  const receipt = await tx.wait();
  if (receipt.status !== 1) throw Error("Échec de publication");
  console.log("publish", String(receipt.gasUsed));
  return nft.edition(hash);
}
module.exports = { fixture, archive, storeFile, publish };
