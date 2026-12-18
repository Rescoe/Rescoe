import { expect, test } from "vitest";
import { checkedPrice, priceKey } from "@/lib/membershipPrice";
test("trois tarifs distincts, aucun essai automatique", () => {
 expect([priceKey(false,false),priceKey(true,false),priceKey(true,true)]).toEqual(["trialPrice","annualPrice","autoPrice"]);
 expect(()=>priceKey(false,true)).toThrow();
});
test("prix exact sans arrondi et refus si réseau ou devis change", () => {
 const wei=9007199254740993n;
 expect(checkedPrice(8453n,wei,wei)).toBe(String(wei));
 expect(()=>checkedPrice(84532n,wei,wei)).toThrow();
 expect(()=>checkedPrice(8453n,wei,wei+1n)).toThrow();
 expect(()=>checkedPrice(8453n,null,0n)).toThrow();
});
