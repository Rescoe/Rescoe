import { expect, test } from "vitest";
import { relayerRpcList } from "@/server/relayerRpc";

test("mainnet : RPC configuré puis secours publics, sans doublon", () => {
  const l = relayerRpcList("https://mainnet.base.org", 8453);
  expect(l[0]).toBe("https://mainnet.base.org");
  expect(new Set(l).size).toBe(l.length);
  expect(l.length).toBeGreaterThan(1);
});

test("hors mainnet : jamais de secours public (aucune transaction sur le mauvais réseau)", () => {
  expect(relayerRpcList("http://127.0.0.1:8545", 31337)).toEqual(["http://127.0.0.1:8545"]);
  expect(relayerRpcList("https://sepolia.base.org", 84532)).toEqual(["https://sepolia.base.org"]);
  expect(relayerRpcList(undefined, 84532)).toEqual(["https://sepolia.base.org"]);
});
