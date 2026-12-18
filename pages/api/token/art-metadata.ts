import { archiveMetadata } from '@/server/seasonArchive';
/** Métadonnées publiques. Le pointeur tokenURI peut changer, même si le CID est immuable. */

import type { NextApiRequest, NextApiResponse } from "next";
import { ethers } from "ethers";
import ABI from "@/components/ABI/ABI_ART.json";
import { getServerProvider } from "@/server/rpc";

// ─── Helpers IPFS ─────────────────────────────────────────────────────────────

function extractCID(uri: string): string | null {
  if (!uri) return null;
  if (uri.startsWith("ipfs://")) return uri.slice(7);
  const m = uri.match(/\/ipfs\/(.+)/);
  return m ? m[1] : null;
}

function serverIPFS(uri: string): string | null {
  const cid = extractCID(uri);
  if (cid) return `https://ipfs.io/ipfs/${cid}`;
  return null;
}

function browserIPFS(uri: string): string {
  if (!uri) return "";
  const cid = extractCID(uri);
  if (cid) return `/api/ipfs/${cid}`;
  if (uri.startsWith("http")) return uri;
  return uri;
}

// ─── Types ────────────────────────────────────────────────────────────────────

import type { ArtTokenMetadata } from "@/types/token";

// ─── Cache serveur module-level ───────────────────────────────────────────────

/** Map "contract_tokenId" → { data, ts } */
const metaCache = new Map<string, { data: ArtTokenMetadata; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

// ─── Handler ──────────────────────────────────────────────────────────────────

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const contract = String(req.query.contract ?? "").trim();
  const tokenId = String(req.query.tokenId ?? "").trim();

  if (!contract || !ethers.isAddress(contract)) {
    return res.status(400).json({ error: "contract invalide" });
  }
  if (!/^\d{1,78}$/.test(tokenId) || BigInt(tokenId) >= (1n << 256n)) {
    return res.status(400).json({ error: "tokenId invalide" });
  }


  const cacheKey = `${contract}_${tokenId}`;

  // 1. Cache serveur frais ?
  const cached = metaCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.setHeader("CDN-Cache-Control", "public, max-age=300");
    res.setHeader("X-Cache", "HIT");
    return res.status(200).json(cached.data);
  }

  // 2. Fetch on-chain (1 appel tokenURI) + IPFS (1 fetch)
  try {
    const provider = getServerProvider();
    const artContract = new ethers.Contract(contract, ABI, provider);

    const tokenURI: string = await artContract.tokenURI(BigInt(tokenId));

    let meta: Record<string, unknown> = {};
    const ipfsUrl = serverIPFS(tokenURI);
    if (tokenURI.startsWith("data:application/json;base64,")) {
      meta = JSON.parse(Buffer.from(tokenURI.split(",")[1], "base64").toString("utf8"));
    } else if (tokenURI.startsWith("rescoe:1:")) {
      meta = await archiveMetadata(tokenURI,provider);
    } else if (ipfsUrl) {
      try {
        const r = await fetch(ipfsUrl, { redirect: "error", signal: AbortSignal.timeout(8000) });
        if (r.ok) meta = await r.json();
      } catch {}
    }

    const data: ArtTokenMetadata = {
      image: browserIPFS(String(meta.image ?? "")),
      name: String(meta.name ?? ""),
      description: String(meta.description ?? ""),
      artist: String(meta.artist ?? ""),
    };

    if (!Object.keys(meta).length) throw Error("metadata");
    if(metaCache.size>=500)metaCache.delete(metaCache.keys().next().value!);
    metaCache.set(cacheKey, { data, ts: Date.now() });

    res.setHeader("Cache-Control", "public, max-age=300");
    res.setHeader("CDN-Cache-Control", "public, max-age=300");
    res.setHeader("X-Cache", "MISS");
    return res.status(200).json(data);
  } catch (e) {
    console.error("[/api/token/art-metadata] indisponible");

    if (cached) {
      res.setHeader("Cache-Control", "public, max-age=300");
      res.setHeader("CDN-Cache-Control", "public, max-age=300");
      res.setHeader("X-Cache", "STALE");
      return res.status(200).json(cached.data);
    }

    return res.status(500).json({ error: "Impossible de charger les métadonnées" });
  }
}
