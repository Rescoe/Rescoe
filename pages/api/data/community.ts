import type { NextApiRequest, NextApiResponse } from "next";
import { Interface } from "ethers";
import { isSeason, registryReads } from "@/lib/season";
import { getServerProvider } from "@/server/rpc";
import { multicall } from "@/server/multicall";
const iface = new Interface([
  ...registryReads,
  "function getActiveAdhesion() view returns(address)",
  "function getTotalMinted() view returns(uint256)",
  "function ownerOf(uint256) view returns(address)",
  "function members(address) view returns(uint256,bool,uint256,bool)",
  "function getUserInfo(address) view returns(bool,string,string)",
  "function getLastMintedTokenId() view returns(uint256)",
  "function totalSupply() view returns(uint256)",
]);
const call = (target: string, fn: string, ...args: unknown[]) => ({ target, iface, fn, args });
type Row = {
  name: string;
  creator: string;
  collectionType: string;
  collectionAddress: string;
  isActive: boolean;
};
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  const registry = process.env.NEXT_PUBLIC_RESCOLLECTIONS_CONTRACT;
  if (!isSeason() || !registry || req.method !== "GET") return res.status(404).end();
  const rpc = getServerProvider();
  try {
    const [active, n] = await multicall(rpc, [
      call(registry, "getActiveAdhesion"),
      call(registry, "getTotalCollectionsMinted"),
    ]);
    if (!active.ok || !n.ok) throw Error();
    const target = String(active.value),
      count = Number(n.value);
    const [total, rows] = await multicall(rpc, [
      call(target, "getTotalMinted"),
      ...(count ? [call(registry, "getCollectionsPaginated", 0, Math.min(count, 80))] : []),
    ]);
    if (!total.ok || (count && !rows?.ok)) throw Error();
    const collections = ((rows?.value || []) as Row[])
      .filter((r) => r.isActive)
      .map((r) => ({
        name: r.name,
        creator: r.creator.toLowerCase(),
        kind: r.collectionType,
        address: r.collectionAddress,
      }));
    const nb = Number(total.value);
    let partial = count > 80 || nb > 500;
    const owners = await multicall(
      rpc,
      Array.from({ length: Math.min(nb, 500) }, (_, i) => call(target, "ownerOf", nb - 1 - i)),
    );
    const addresses = [...new Set(owners.filter((r) => r.ok).map((r) => String(r.value).toLowerCase()))];
    const [names, sizes] = await Promise.all([
      multicall(
        rpc,
        addresses.flatMap((a) => [call(target, "members", a), call(target, "getUserInfo", a)]),
      ),
      multicall(
        rpc,
        collections.map((c) => call(c.address, c.kind === "Poesie" ? "getLastMintedTokenId" : "totalSupply")),
      ),
    ]);
    const members = addresses.flatMap((address, i) => {
      const meta = names[2 * i].value as [bigint, boolean],
        info = names[2 * i + 1].value as [boolean, string, string];
      if (!meta || !info) {
        partial = true;
        return [];
      }
      return meta[1] && info[0] ? [{ address, role: Number(meta[0]), name: info[1], bio: info[2] }] : [];
    });
    const tokens = collections.flatMap((c, i) => {
      const verse = c.kind === "Poesie";
      if (!sizes[i].ok) {
        partial = true;
        return [];
      }
      const length = Number(sizes[i].value) + (verse ? 1 : 0);
      if (length > 100) partial = true;
      return Array.from({ length: Math.min(100, length) }, (_, j) => ({
        address: c.address,
        token: length - j - (verse ? 1 : 0),
      }));
    });
    if (tokens.length > 1000) {
      tokens.length = 1000;
      partial = true;
    }
    const held = await multicall(
      rpc,
      tokens.map((t) => call(t.address, "ownerOf", t.token)),
    );
    const works = tokens.flatMap((t, i) => {
      if (!held[i].ok) {
        partial = true;
        return [];
      }
      return [{ ...t, owner: String(held[i].value).toLowerCase() }];
    });
    return res.status(200).json({ members, collections, works, partial });
  } catch {
    return res.status(503).json({ error: "Lecture du registre indisponible." });
  } finally {
    rpc.destroy();
  }
}
