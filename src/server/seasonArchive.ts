import { gunzipSync } from "node:zlib";
import { Contract, getAddress, getBytes, keccak256, type Provider } from "ethers";
import { verifyPackage } from "@/lib/playground";
import { isSeason } from "@/lib/season";

// Only display the static preview. No code, HTML or external URL is executed.
export async function archiveMetadata(uri: string, provider: Provider) {
  const match = /^rescoe:1:(0x[0-9a-f]{40}):(0x[0-9a-f]{64})$/.exec(uri);
  if (!match || !isSeason()) throw Error("Unexpected archive");
  const registry = new Contract(
    process.env.NEXT_PUBLIC_RESCOLLECTIONS_CONTRACT!,
    ["function factoryContractAddress() view returns(address)"],
    provider,
  );
  const master = new Contract(
    await registry.factoryContractAddress(),
    ["function archive() view returns(address)"],
    provider,
  );
  if ((await master.archive()) !== getAddress(match[1])) throw Error("Unknown store");
  const store = new Contract(match[1], ["function readFile(bytes32) view returns(bytes)"], provider);
  const raw = Buffer.from(getBytes(await store.readFile(match[2])));
  if (raw.length > 1510000 || raw.toString("ascii", 0, 4) !== "RPG1" || keccak256(raw) !== match[2])
    throw Error("Invalid archive");
  const end = 8 + raw.readUInt32BE(4);
  if (end >= raw.length) throw Error("Truncated archive");
  const pack = JSON.parse(gunzipSync(raw.subarray(end), { maxOutputLength: 1510000 }).toString());
  pack.work.engine = raw.subarray(8, end).toString("base64");
  const { work } = await verifyPackage(JSON.stringify(pack));
  return { name: work.title, image: work.preview, artist: work.credits, description: work.license };
}
