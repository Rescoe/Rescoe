const { Contract, JsonRpcProvider, keccak256, getBytes } = require("ethers");
const fs = require("node:fs");
async function restore(provider, address, id) {
  const nft = new Contract(
    address,
    ["function files() view returns(address)", "function content(uint256) view returns(bytes32)"],
    provider,
  );
  const store = new Contract(await nft.files(), ["function readFile(bytes32) view returns(bytes)"], provider);
  const digest = await nft.content(id);
  const data = await store.readFile(digest);
  if (keccak256(data) !== digest) throw Error("Empreinte invalide");
  return Buffer.from(getBytes(data));
}
function unpack(data) {
  if (data.subarray(0, 4).toString() !== "RPG1") throw Error("Format inconnu");
  const end = 8 + data.readUInt32BE(4);
  const result = JSON.parse(
    require("node:zlib").gunzipSync(data.subarray(end), { maxOutputLength: 1510000 }).toString(),
  );
  result.work.engine = data.subarray(8, end).toString("base64");
  const hash = require("node:crypto").createHash("sha256").update(JSON.stringify(result.work)).digest("hex");
  if (hash !== result.sha256) throw Error("Paquet incohérent");
  return JSON.stringify(result);
}
if (require.main === module) {
  const [url, address, id, out] = process.argv.slice(2);
  restore(new JsonRpcProvider(url), address, id)
    .then((data) => fs.writeFileSync(out, unpack(data), { flag: "wx" }))
    .catch(() => {
      console.error("Lecture impossible ou fichier existant");
      process.exitCode = 1;
    });
}
module.exports = { restore, unpack };
