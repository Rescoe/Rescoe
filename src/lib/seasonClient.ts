import { configuration, creationStep } from "./collectionConfig";
import {
  BrowserProvider,
  Contract,
  ZeroAddress,
  getAddress,
  id,
  keccak256,
  type Eip1193Provider,
} from "ethers";
import { verifyPackage } from "./playground";

export type SeasonTarget = { chain: 31337 | 84532; registry: string };
export const modes = ["trialPrice", "annualPrice", "autoPrice"] as const;
export type Genre = "Art" | "Poesie" | "Generative";

import { registryReads } from "./season";
const registryAbi = [
  ...registryReads,
  "function POINT_PRICE() view returns(uint256)",
  "function getPendingPoints(address) view returns(uint256)",
  "function buyPendingPoints(uint256) payable",
  "function claimPendingToRewards()",
  "function owner() view returns(address)",
  "function admin() view returns(address)",
  "function featureCollection(uint256,bool)",
  "function getActiveAdhesion() view returns(address)",
  "function getRemainingCollections(address) view returns(uint256)",
  "function factoryContractAddress() view returns(address)",
  "function artImageStorage() view returns(address)",
  "function createCollection(string,string,string)",
  "function getCollectionsByUser(address) view returns((uint256 id,string name,string description,string collectionType,address creator,address collectionAddress,bytes32 coverImageHash,uint256 createdAt,bool isActive,bool isFeatured)[])",
];
const memberAbi = [
  "function rewardPoints(address) view returns(uint256)",
  ...modes.map((k) => "function " + k + "() view returns(uint256)"),
  "function mintPrice() view returns(uint256)",
  "function safeMint(string,string,string,uint256,string,string,bool,bool) payable",
  "function paid(uint256) view returns(bool)",
  "function getTokensByOwner(address) view returns(uint256[])",
  "function getRemainingMembershipTime(uint256) view returns(uint256)",
  "function membershipInfo(uint256) view returns(uint8 level,bool autoEvolve,uint256 startTimestamp,uint256 expirationTimestamp,uint256 totalYears,bool locked,bool isEgg,bool isAnnual)",
  "function insectStorage() view returns(address)",
  "function renewMembership(uint256) payable",
  "function baseEvolvePrice(uint256) view returns(uint256)",
  "function evolve(uint256,string,string,string) payable",
];
const factoryAbi = [
  "function collectionFactories(string) view returns(address)",
  "function configureCollection(string,uint256,address[],uint256[])",
];
const tokenAbi = [
  "function mint(bytes32,string,string,uint256)",
  "function mint(uint256,string,uint256,uint256)",
  "function publish(bytes32) returns(uint256)",
  "function edition(bytes32) view returns(uint256)",
  "function files() view returns(address)",
];

export async function connectSeason(
  wallet: Eip1193Provider,
  account: string,
  target: SeasonTarget,
  progress: (msg: string) => void,
) {
  const provider = new BrowserProvider(wallet, undefined, { cacheTimeout: -1, pollingInterval: 400 });
  const user = getAddress(account);
  const guard = async () => {
    if (
      ![31337, 84532].includes(target.chain) ||
      BigInt(await provider.send("eth_chainId", [])) !== BigInt(target.chain)
    )
      throw Error("Réseau incorrect. Sélectionnez " + target.chain + ".");
    const [active] = await provider.send("eth_accounts", []);
    if (!active || getAddress(active) !== user) throw Error("Compte modifié. Reconnectez-vous.");
  };
  await guard();
  const signer = await provider.getSigner(user);
  const registry = new Contract(target.registry, registryAbi, signer);
  const [membership, router, store] = await Promise.all([
    registry.getActiveAdhesion(),
    registry.factoryContractAddress(),
    registry.artImageStorage(),
  ]);
  const members = new Contract(membership, memberAbi, signer);
  const master = new Contract(router, factoryAbi, signer);
  const images = new Contract(
    store,
    ["function hasImage(bytes32) view returns(bool)", "function uploadSingle(string,string)"],
    signer,
  );
  const send = async (
    contract: Contract,
    action: string,
    args: unknown[],
    value = 0n,
    verify?: () => Promise<boolean>,
  ) => {
    await guard();
    const fn = contract.getFunction(action);
    const gas = await fn.estimateGas(...args, { value });
    await guard();
    const tx = await fn(...args, { value, gasLimit: (gas * 13n) / 10n, chainId: target.chain });
    progress("En attente · " + tx.hash);
    const receipt = await tx.wait(1, 120000);
    if (!receipt || receipt.status !== 1)
      throw Error("Transaction non confirmée. Consultez le reçu avant de recommencer.");
    const destination = getAddress(String(contract.target));
    const direct = receipt.from === user && receipt.to === destination;
    // A wallet may submit through a different sender and destination. Require proof at the intended contract.
    const logged = receipt.logs.some((log: { address: string }) => getAddress(log.address) === destination);
    if (verify ? !(await verify()) : !direct && !logged)
      throw Error("Reçu trouvé, résultat à vérifier. Actualisez le compte avant de recommencer.");
    progress("Confirmée · " + tx.hash);
    return tx.hash as string;
  };
  const status = async () => {
    const [ids, rows, remaining, prices] = await Promise.all([
      members.getTokensByOwner(user) as Promise<bigint[]>,
      registry.getCollectionsByUser(user) as Promise<
        { name: string; collectionType: Genre; collectionAddress: string; isActive: boolean }[]
      >,
      registry.getRemainingCollections(user),
      Promise.all(modes.map((mode) => members[mode]() as Promise<bigint>)),
    ]);
    const tokens = await Promise.all(
      ids.map(async (token) => {
        const [paid, left, info] = await Promise.all([
          members.paid(token),
          members.getRemainingMembershipTime(token),
          members.membershipInfo(token),
        ]);
        return {
          token,
          paid: Boolean(paid),
          active: left > 0n,
          expires: Number(info.expirationTimestamp),
          level: Number(info.level),
          egg: Boolean(info.isEgg),
        };
      }),
    );
    return {
      tokens,
      eligible: tokens.some((t) => t.active && t.paid),
      remaining: Number(remaining),
      prices,
      collections: rows
        .filter((r) => r.isActive)
        .map((r) => ({ name: r.name, kind: r.collectionType, address: r.collectionAddress })),
    };
  };
  const identity = async (key: string) => {
    const insects = new Contract(
      await members.insectStorage(),
      ["function getInsectIdentity(bytes32) view returns(string,string,string)"],
      signer,
    );
    const [registered, name, family] = await insects.getInsectIdentity(id(key));
    if (!key || registered !== key) throw Error("Insecte non enregistré dans cette collection.");
    return [key, name, family];
  };
  async function prepared(kind: Genre, name: string, supply: number) {
    const address = (await master.collectionFactories(kind)) as string;
    const read = () => configuration(provider, target.chain, address, user, name, kind === "Poesie");
    const step = creationStep(await read(), supply);
    return { address, step, read };
  }
  return {
    async step(kind: Genre, name: string, supply: number) {
      return (await prepared(kind, name, supply)).step;
    },
    status,
    async economy() {
      const [points, pending, price] = await Promise.all([
        members.rewardPoints(user),
        registry.getPendingPoints(user),
        registry.POINT_PRICE(),
      ]);
      return { points: BigInt(points), pending: BigInt(pending), price: BigInt(price) };
    },
    async buyPoints(amount: number, quote: bigint) {
      if (
        !Number.isSafeInteger(amount) ||
        amount < 1 ||
        quote <= 0n ||
        quote !== BigInt(amount) * (await registry.POINT_PRICE())
      )
        throw Error("Tarif ou quantité à vérifier.");
      const before = await registry.getPendingPoints(user);
      return send(
        registry,
        "buyPendingPoints",
        [amount],
        quote,
        async () => (await registry.getPendingPoints(user)) >= before + BigInt(amount),
      );
    },
    async claimPoints() {
      const before = await members.rewardPoints(user);
      const pending = await registry.getPendingPoints(user);
      if (!pending) throw Error("Aucun point en attente.");
      return send(
        registry,
        "claimPendingToRewards",
        [],
        0n,
        async () => (await members.rewardPoints(user)) >= before + pending,
      );
    },
    async permissions() {
      const [owner, admin] = await Promise.all([registry.owner(), registry.admin()]);
      return { owner: owner === user, admin: admin === user };
    },
    async overview(offset: number) {
      const count = Number(await registry.getTotalCollectionsMinted());
      const rows: {
        id: bigint;
        name: string;
        isActive: boolean;
        isFeatured: boolean;
        collectionAddress: string;
      }[] = offset < count ? await registry.getCollectionsPaginated(offset, 12) : [];
      return {
        count,
        rows: rows.map((r) => ({
          id: r.id,
          name: r.name,
          active: r.isActive,
          featured: r.isFeatured,
          address: r.collectionAddress,
        })),
      };
    },
    async feature(id: bigint, previous: boolean) {
      if ((await registry.owner()) !== user) throw Error("Action réservée au propriétaire du registre.");
      const [row] = await registry.getCollectionsPaginated(id, 1);
      if (!row.isActive || row.id !== id || row.isFeatured !== previous)
        throw Error("La sélection a changé. Actualisez le registre.");
      return send(
        registry,
        "featureCollection",
        [id, !previous],
        0n,
        async () => (await registry.getCollectionsPaginated(id, 1))[0].isFeatured === !previous,
      );
    },
    async join(mode: (typeof modes)[number], quote: bigint, key: string, pseudo: string, role: number) {
      const insect = await identity(key);
      if (!pseudo.trim() || quote <= 0n || quote !== (await members[mode]()))
        throw Error("Pseudonyme ou tarif à vérifier.");
      return send(
        members,
        "safeMint",
        [...insect, role, pseudo.trim(), "", mode !== "trialPrice", mode === "autoPrice"],
        quote,
      );
    },
    async renew(token: bigint) {
      return send(members, "renewMembership", [token], await members.mintPrice());
    },
    async evolve(token: bigint, key: string) {
      const info = await members.membershipInfo(token);
      const base = (await members.baseEvolvePrice(info.level)) as bigint;
      return send(
        members,
        "evolve",
        [token, ...(await identity(key))],
        !info.autoEvolve && info.totalYears >= 1n ? base / 10n : base,
      );
    },
    async create(kind: Genre, name: string, description: string, supply: number) {
      const current = await status();
      if (!current.eligible || !current.remaining) throw Error("Adhésion payée active et quota nécessaires.");
      if (current.collections.some((c) => c.name === name && c.kind === kind))
        throw Error("Collection déjà créée.");
      if (!name.trim() || !Number.isSafeInteger(supply) || supply < 1)
        throw Error("Nom ou plafond invalide.");
      const { address, step, read } = await prepared(kind, name, supply);
      const factory = new Contract(address, factoryAbi, signer);
      if (step === 1) {
        progress("1 sur 2 · Préparer la collection");
        await send(
          factory,
          "configureCollection",
          [name, supply, [], []],
          0n,
          target.chain === 84532 ? async () => creationStep(await read(), supply) === 2 : undefined,
        );
      }
      progress("2 sur 2 · Confirmer la création dans le portefeuille");
      if ((await master.collectionFactories(kind)) !== address) throw Error("La configuration a changé.");
      return send(registry, "createCollection", [name, description, kind], 0n, async () =>
        (await status()).collections.some((c) => c.name === name && c.kind === kind),
      );
    },
    async mint(address: string, title: string, text: string, copies: number, data: string) {
      const current = await status();
      const row = current.collections.find((r) => r.address === address);
      if (!current.eligible || !row) throw Error("Vérifiez votre adhésion et la collection active.");
      const nft = new Contract(address, tokenAbi, signer);
      if (!Number.isSafeInteger(copies) || copies < 1) throw Error("Nombre d’éditions invalide.");
      if (row.kind === "Poesie")
        return send(nft, "mint(uint256,string,uint256,uint256)", [copies, text, 0, 0]);
      if (row.kind === "Art") {
        if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(data) || data.length > 12000)
          throw Error("PNG ou JPEG de 8 Kio maximum pour ce test.");
        const hash = id(data);
        if (!(await images.hasImage(hash))) {
          await send(
            images,
            "uploadSingle",
            [data, data.slice(5, data.indexOf(";"))],
            0n,
            async () => !!(await images.hasImage(hash)),
          );
        }
        return send(nft, "mint(bytes32,string,string,uint256)", [hash, title, text, copies]);
      }
      if (row.kind !== "Generative" || copies !== 1) throw Error("Une seule édition générative.");
      const pack = await verifyPackage(data);
      const engine = Uint8Array.from(atob(pack.work.engine), (c) => c.charCodeAt(0));
      pack.work.engine = "";
      const zip = new Blob([JSON.stringify(pack)]).stream().pipeThrough(new CompressionStream("gzip"));
      const tail = new Uint8Array(await new Response(zip).arrayBuffer());
      const end = 8 + engine.length;
      const bytes = new Uint8Array(end + tail.length);
      bytes.set([82, 80, 71, 49]);
      new DataView(bytes.buffer).setUint32(4, engine.length);
      bytes.set(engine, 8);
      bytes.set(tail, end);
      const file = keccak256(bytes);
      if (await nft.edition(file)) throw Error("Cette édition existe déjà.");
      const files = new Contract(
        await nft.files(),
        [
          "function exists(bytes32) view returns(bool)",
          "function chunkPointer(bytes32) view returns(address)",
          "function writeChunk(bytes)",
          "function createFile(bytes32[])",
        ],
        signer,
      );
      if (!(await files.exists(file))) {
        const parts: string[] = [];
        for (let i = 0; i < bytes.length; ) {
          const next = Math.min(i + 24000, i < end ? end : bytes.length);
          const part = bytes.slice(i, next),
            hash = keccak256(part);
          if ((await files.chunkPointer(hash)) === ZeroAddress)
            await send(
              files,
              "writeChunk",
              [part],
              0n,
              async () => (await files.chunkPointer(hash)) !== ZeroAddress,
            );
          parts.push(hash);
          i = next;
        }
        await send(files, "createFile", [parts], 0n, async () => !!(await files.exists(file)));
      }
      return send(nft, "publish", [file]);
    },
  };
}
