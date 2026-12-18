import { seasonChain } from "./season";
export const priceAbi = ["trialPrice", "annualPrice", "autoPrice"].map(
  key => "function " + key + "() view returns (uint256)"
);
export function priceKey(annual: boolean, auto: boolean) {
  if (!annual && auto) throw Error("Essai automatique indisponible.");
  return !annual ? "trialPrice" : auto ? "autoPrice" : "annualPrice";
}
export function checkedPrice(chain: bigint, quoted: bigint | null, current: bigint) {
  if (chain !== BigInt(seasonChain())) throw Error("Vérifiez le réseau de cette adhésion.");
  if (!quoted || current !== quoted) throw Error("Tarif modifié ou indisponible. Rechargez la page.");
  return quoted.toString();
}
