import { networkRpc, seasonChain } from "@/lib/season";

const MAINNET_FALLBACKS = ["https://base.llamarpc.com", "https://1rpc.io/base", "https://mainnet.base.org"];

/**
 * RPC utilisables par le relais. Les secours publics ne servent QUE sur Base mainnet :
 * sur Base Sepolia ou une chaîne locale, retomber sur un RPC mainnet enverrait une transaction
 * signée par le relais sur le mauvais réseau et masquerait la vraie erreur.
 */
export function relayerRpcList(primary?: string | null, chain: number = seasonChain()): string[] {
  const first = (primary ?? "").trim();
  if (chain !== 8453) return [first || networkRpc(chain)];
  return [first, ...MAINNET_FALLBACKS].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
}
