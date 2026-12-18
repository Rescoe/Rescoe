import { describe, expect, it, vi } from "vitest";
import { AbiCoder, id, type Provider } from "ethers";
import { editions, price, offer, purchase, seller } from "@/lib/editions";
import proof from "@/data/editions-2027.json";

const coder = AbiCoder.defaultAbiCoder();
const buyer = "0x" + "7".repeat(40);
function reader(rate = price, owner = seller, listed = true, digest = proof.art) {
  return {
    getNetwork: async () => ({ chainId: 84532n }),
    call: async ({ data }: { data: string }) => {
      if (data.startsWith(id("getArtworkInfo(uint256)").slice(0, 10)))
        return coder.encode(["bytes32", "string", "string", "uint256"], [digest, "Seuil", "", 1]);
      return coder.encode(
        ["address", "uint256", "bool", "uint256", "uint256", "uint256", "uint256", "uint256"],
        [owner, rate, listed, 1, 0, 0, 0, 0],
      );
    },
  } as unknown as Provider;
}
describe("Estuaire", () => {
  it("vérifie l’image, le vendeur, le prix et la vente active", async () => {
    expect((await offer(reader(), editions[0])).available).toBe(true);
    expect((await offer(reader(price - 1n), editions[0])).available).toBe(false);
    expect((await offer(reader(price, buyer), editions[0])).available).toBe(false);
    expect((await offer(reader(price, seller, false), editions[0])).available).toBe(false);
    await expect(offer(reader(price, seller, true, id("other")), editions[0])).rejects.toThrow("Œuvre");
  });
  it("bloque les signatures sur Base mainnet ou après un changement de compte", async () => {
    const request = vi.fn().mockResolvedValue("0x2105");
    await expect(purchase({ request }, buyer, editions[2], vi.fn())).rejects.toThrow("Base Sepolia");
    const switched = vi.fn(async ({ method }: { method: string }) =>
      method === "eth_chainId" ? "0x14a34" : [seller],
    );
    await expect(purchase({ request: switched }, buyer, editions[1], vi.fn())).rejects.toThrow("compte");
    expect(switched.mock.calls.some(([r]) => r.method === "eth_sendTransaction")).toBe(false);
  });
});
