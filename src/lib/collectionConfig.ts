import { AbiCoder, concat, keccak256, toUtf8Bytes, Contract, type Provider } from "ethers";
// Layout of the deployed SeasonFactory only: Ownable, collectionFactories, configs.
// Both Art and Generative consume the same mapping keyed by creator and name.
export const seasonFactory = "0xDAEdF0d4141e135663D01Ed275538A1CDCfa4eFF";
export function configSlot(user: string, name: string) {
  const key = keccak256(AbiCoder.defaultAbiCoder().encode(["address", "uint256"], [user, 2]));
  return BigInt(keccak256(concat([toUtf8Bytes(name), key])));
}
export async function configuration(
  provider: Provider,
  chain: number,
  factory: string,
  user: string,
  name: string,
  poetry: boolean,
) {
  if (poetry) {
    const contract = new Contract(
      factory,
      ["function getUserCollectionConfig(address,string) view returns(uint256,address[],uint256[],bool)"],
      provider,
    );
    const [count, recipients, shares, exists] = await contract.getUserCollectionConfig(user, name);
    return exists ? { count: BigInt(count), shared: !!(recipients.length || shares.length) } : null;
  }
  if (chain !== 84532 || factory.toLowerCase() !== seasonFactory.toLowerCase()) return undefined;
  const pos = configSlot(user, name);
  const [count, recipients, shares] = await Promise.all(
    [0n, 1n, 2n].map(async (n) => BigInt(await provider.getStorage(factory, pos + n))),
  );
  return count ? { count, shared: !!(recipients || shares) } : null;
}
export function creationStep(config: { count: bigint; shared: boolean } | null | undefined, supply: number) {
  if (config?.shared)
    throw Error(
      "Des collaborateurs sont déjà configurés. Choisissez un autre nom pour préserver leur répartition.",
    );
  if (config && config.count !== BigInt(supply))
    throw Error(
      "Ce nom est déjà préparé pour " + config.count + " éditions. Reprenez ce plafond ou changez le nom.",
    );
  return config ? 2 : 1;
}
