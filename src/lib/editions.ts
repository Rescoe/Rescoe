import { id, BrowserProvider, Contract, getAddress, type Provider, type Eip1193Provider } from "ethers";
import proof from "@/data/editions-2027.json";

export const seller = "0x32388dDD3A6fbE0C9F31e7e68568A99295dFB34C";
export const price = 10000000000000n;
export const editions = [
  {
    slug: "seuil",
    title: "Seuil",
    kind: "Image",
    address: "0xf64c799EDD2f7D3002a2a9089e69433D36925E90",
    token: 2,
    alt: "Soleil vermillon sous une arche bleue, derrière des vagues rayées.",
  },
  {
    slug: "sel",
    title: "Cercle de sel",
    kind: "Poésie",
    address: "0xCc251573fc3c0591ef99D6e1FAD5D6Cd238790Fa",
    token: 1,
    alt: "",
  },
  {
    slug: "gyre",
    title: "Gyre",
    kind: "Art génératif",
    address: "0x4341d7e3785764F8039b07c00778dB6F598ee7eD",
    token: 2,
    alt: "Une trame vert d’eau se déploie autour d’un point orange sur fond d’encre.",
  },
] as const;
export type Edition = (typeof editions)[number];
const artABI = [
  "function getTokenFullDetails(uint256) view returns(address,uint256,bool,uint256,uint256,uint256,uint256,uint256)",
  "function getArtworkInfo(uint256) view returns(bytes32,string,string,uint256)",
  "function content(uint256) view returns(bytes32)",
  "function buyNFT(uint256) payable",
];
const verseABI = [
  "function getTokenFullDetails(uint256) view returns(address,uint256,uint256,bool,uint256[],(address buyer,address seller,uint256 price,uint256 timestamp)[],string,address)",
  "function buyEdition(uint256) payable",
];
export async function offer(provider: Provider, e: Edition) {
  if ((await provider.getNetwork()).chainId !== 84532n) throw Error("Sélectionnez Base Sepolia (84532).");
  const verse = e.slug === "sel";
  const c = new Contract(e.address, verse ? verseABI : artABI, provider);
  const [d, valid] = await Promise.all([
    c.getTokenFullDetails(e.token),
    verse
      ? true
      : e.slug === "gyre"
        ? c.content(e.token).then((h) => h === proof.archive)
        : c.getArtworkInfo(e.token).then((r) => r[0] === proof.art),
  ]);
  if (!valid || (verse && d[6] !== proof.poem)) throw Error("Œuvre non vérifiée.");
  return {
    owner: d[0] as string,
    available: d[0] === seller && d[verse ? 3 : 2] === true && d[verse ? 2 : 1] === price,
  };
}
export async function purchase(
  wallet: Eip1193Provider,
  account: string,
  e: Edition,
  track: (hash: string) => void,
) {
  const user = getAddress(account);
  const p = new BrowserProvider(wallet, undefined, { cacheTimeout: -1, pollingInterval: 1500 });
  const check = async () => {
    if (BigInt(await p.send("eth_chainId", [])) !== 84532n) throw Error("Sélectionnez Base Sepolia (84532).");
    const [current] = await p.send("eth_accounts", []);
    if (!current || getAddress(current) !== user) throw Error("Le compte a changé. Reconnectez-vous.");
  };
  try {
    await check();
    if (!editions.includes(e) || user === seller) throw Error("Achat indisponible pour ce compte.");
    const signer = await p.getSigner(user);
    const verse = e.slug === "sel";
    const nft = new Contract(e.address, verse ? verseABI : artABI, signer);
    const buy = nft.getFunction(verse ? "buyEdition" : "buyNFT");
    const gas = await buy.estimateGas(e.token, { value: price });
    if (!(await offer(p, e)).available) throw Error("Le prix ou le propriétaire a changé.");
    await check();
    const sent = await buy(e.token, { value: price, chainId: 84532, gasLimit: (gas * 13n) / 10n });
    track(sent.hash);
    const receipt = await sent.wait(1, 120000);
    if (
      receipt?.status !== 1 ||
      !receipt.logs.some((log: { address: string; topics: readonly string[] }) => {
        if (log.address.toLowerCase() !== e.address.toLowerCase() || log.topics.length !== 4) return false;
        const [topic, from, to, token] = log.topics;
        return (
          topic === id("Transfer(address,address,uint256)") &&
          BigInt(from) === BigInt(seller) &&
          BigInt(to) === BigInt(user) &&
          BigInt(token) === BigInt(e.token)
        );
      }) ||
      (await offer(p, e)).owner !== user
    )
      throw Error("Vérifiez votre transaction sur BaseScan avant toute nouvelle tentative.");
    return sent.hash as string;
  } finally {
    p.destroy();
  }
}
