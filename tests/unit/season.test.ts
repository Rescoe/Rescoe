import { afterEach, expect, it, vi } from "vitest";
import { getRpcUrls } from "@/server/rpc";
import { collectionRow, seasonChain, isSeason } from "@/lib/season";
import { checkedPrice } from "@/lib/membershipPrice";

afterEach(() => vi.unstubAllEnvs());

it("isole Base Sepolia des RPC historiques et rejette un paiement sur Base", () => {
  vi.stubEnv("NEXT_PUBLIC_CHAIN_ID", "84532");
  vi.stubEnv("NEXT_PUBLIC_RESCOE_SEASON", "2027");
  expect(isSeason()).toBe(true);
  expect(
    getRpcUrls({
      NODE_ENV: "test",
      NEXT_PUBLIC_CHAIN_ID: "84532",
      BASE_RPC_URL: "https://base.invalid",
      NEXT_PUBLIC_URL_SERVER_MORALIS: "https://old.invalid",
    }),
  ).toEqual(["https://sepolia.base.org"]);
  expect(checkedPrice(84532n, 4600000000000000n, 4600000000000000n)).toBe("4600000000000000");
  expect(() => checkedPrice(8453n, 1n, 1n)).toThrow();
  expect(() => seasonChain("1")).toThrow();
  expect(getRpcUrls({ NODE_ENV: "test", NEXT_PUBLIC_CHAIN_ID: "31337" })).toEqual(["http://127.0.0.1:8545"]);
});
it("lit deux schémas de registre sans inverser auteur, contrat et type", () => {
  const old = [0, "Titre", "Art", "auteur", "contrat", true, false];
  expect(collectionRow(old, false)).toEqual(old);
  expect(() => collectionRow(old, true)).toThrow();
  expect(
    collectionRow([0, "Titre", "description", "Art", "auteur", "contrat", "hash", 13, true, false], true),
  ).toEqual(old);
});

it("refuse une archive provenant d’un autre magasin avant de lire le fichier", async () => {
  const { archiveMetadata } = await import("@/server/seasonArchive");
  const { AbiCoder } = await import("ethers");
  vi.stubEnv("NEXT_PUBLIC_CHAIN_ID", "84532");
  vi.stubEnv("NEXT_PUBLIC_RESCOE_SEASON", "2027");
  vi.stubEnv("NEXT_PUBLIC_RESCOLLECTIONS_CONTRACT", "0x" + "1".repeat(40));
  const call = vi
    .fn()
    .mockResolvedValue(AbiCoder.defaultAbiCoder().encode(["address"], ["0x" + "2".repeat(40)]));
  const provider = { call } as unknown as import("ethers").Provider;
  await expect(
    archiveMetadata("rescoe:1:0x" + "3".repeat(40) + ":0x" + "0".repeat(64), provider),
  ).rejects.toThrow("Unknown store");
  expect(call).toHaveBeenCalledTimes(2);
});
it("refuse une archive altérée avant décompression", async () => {
  const { archiveMetadata } = await import("@/server/seasonArchive");
  const { AbiCoder } = await import("ethers");
  vi.stubEnv("NEXT_PUBLIC_CHAIN_ID", "84532");
  vi.stubEnv("NEXT_PUBLIC_RESCOE_SEASON", "2027");
  vi.stubEnv("NEXT_PUBLIC_RESCOLLECTIONS_CONTRACT", "0x" + "1".repeat(40));
  const coder = AbiCoder.defaultAbiCoder();
  const address = coder.encode(["address"], ["0x" + "2".repeat(40)]);
  const call = vi
    .fn()
    .mockResolvedValueOnce(address)
    .mockResolvedValueOnce(address)
    .mockResolvedValueOnce(coder.encode(["bytes"], ["0x5250473100000000"]));
  const provider = { call } as unknown as import("ethers").Provider;
  await expect(
    archiveMetadata("rescoe:1:0x" + "2".repeat(40) + ":0x" + "0".repeat(64), provider),
  ).rejects.toThrow("Invalid archive");
});
