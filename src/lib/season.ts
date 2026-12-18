// Explicit test profile. The historical deployment keeps its own ABI and addresses.
export function seasonChain(value = process.env.NEXT_PUBLIC_CHAIN_ID): 8453 | 84532 | 31337 {
  if (!value || value === "8453") return 8453;
  if (value === "84532") return 84532;
  if (value === "31337") return 31337;
  throw Error("Réseau RESCOE inconnu.");
}

export function networkRpc(chain: number) {
  if (chain === 84532) return "https://sepolia.base.org";
  if (chain === 31337) return "http://127.0.0.1:8545";
  if (chain === 8453) return "https://base-rpc.publicnode.com";
  throw Error("RPC indisponible pour ce réseau.");
}

export const registryReads = [
  "function getTotalCollectionsMinted() view returns (uint256)",
  "function getCollectionImage(uint256) view returns (string)",
  "function getCollectionsPaginated(uint256,uint256) view returns ((uint256 id,string name,string description,string collectionType,address creator,address collectionAddress,bytes32 coverImageHash,uint256 createdAt,bool isActive,bool isFeatured)[])",
];

export function collectionRow(row: unknown[], season: boolean): unknown[] {
  if (!season) return row;
  if (row.length !== 10 || typeof row[8] !== "boolean" || typeof row[9] !== "boolean")
    throw Error("Registre incompatible");
  return [row[0], row[1], row[3], row[4], row[5], row[8], row[9]];
}

export function isSeason() {
  return seasonChain() !== 8453 && process.env.NEXT_PUBLIC_RESCOE_SEASON === "2027";
}
