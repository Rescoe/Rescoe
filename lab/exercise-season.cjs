// Isolated, one fixed Base Sepolia season. No production config.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const { Contract, JsonRpcProvider, parseEther, id, keccak256, ZeroAddress } = require("ethers");
const { guard } = require("./chain.cjs");
const { account } = require("./sepolia.cjs");
const { fixture, archive } = require("./publication.cjs");
const { unpack, restore } = require("./restore.cjs");
const p = new JsonRpcProvider("https://sepolia.base.org", 84532, {
  batchMaxCount: 1,
  cacheTimeout: -1,
  pollingInterval: 1500,
});
const file = "private/recipe-84532.jsonl";
const read = (f) =>
  fs.existsSync(f)
    ? fs
        .readFileSync(f, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((s) => JSON.parse(s))
    : [];
const log = (item) => {
  fs.appendFileSync(file, JSON.stringify(item) + "\n");
  console.log(item.step, item.hash, item.block ?? "pending");
};
const chain = async () => guard(BigInt(await p.send("eth_chainId", [])), "sepolia");
const artifacts = require("./compile-season.cjs").cached();
const journal = read("private/season-84532.jsonl");
const address = (n) => journal.find((x) => x.name === n).contract;
const contract = (n, target = address(n)) => new Contract(target, artifacts[n].abi, p);
async function tx(step, wallet, to, fn, args = [], value = 0n) {
  const target = typeof to === "string" ? to : to.target;
  const data = fn ? to.interface.encodeFunctionData(fn, args) : "0x";
  const prior = read(file).find((x) => x.step === step);
  let hash = prior?.hash;
  if (!prior) {
    await chain();
    const req = { to: target, data, value, chainId: 84532 };
    const gasLimit = ((await wallet.estimateGas(req)) * 13n) / 10n;
    const { maxFeePerGas, maxPriorityFeePerGas } = await p.getFeeData();
    assert(
      gasLimit <= 8500000n &&
        maxFeePerGas &&
        maxFeePerGas * gasLimit < parseEther("0.0004") &&
        value <= parseEther("0.012"),
    );
    const sent = await wallet.sendTransaction({ ...req, gasLimit, maxFeePerGas, maxPriorityFeePerGas });
    hash = sent.hash;
    log({ step, hash });
  }
  const receipt = (await p.getTransactionReceipt(hash)) || (await p.waitForTransaction(hash, 1, 90000));
  assert(receipt && receipt.status === 1 && receipt.to === target && receipt.from === wallet.address, step);
  const submitted = await p.getTransaction(hash);
  assert(submitted.chainId === 84532n && submitted.value === value && submitted.data === data, step);
  if (!read(file).some((x) => x.step === step && x.block))
    log({ step, hash, block: receipt.blockNumber, gas: String(receipt.gasUsed) });
}
async function run() {
  const mode = process.argv[2];
  assert(["--join", "--publish", "--sales", "--evolve", "--verify", "--roles", "--curate"].includes(mode));
  await chain();
  assert.equal(journal.at(-1).registry, "0x206dA2F7C84d74aC367E7DD3a683C1cF86A0D05E");
  const { treasury, artist, relay } = journal[0].roles;
  const m = contract("AdhesionRescoe"),
    reg = contract("ResCoellectionManager"),
    master = contract("SeasonFactory"),
    poetry = contract("PoetryFactory"),
    images = contract("ArtImageStorage"),
    files = contract("RescoeFileStore");
  assert.equal(await reg.getActiveAdhesion(), m.target);
  assert.equal(await reg.factoryContractAddress(), master.target);
  assert.equal(await m.owner(), treasury);
  assert.equal(await m.relayer(), relay);
  assert.equal(await m.artist(), artist);
  const roles = [treasury, artist, relay];
  const [owner, creator, buyer] =
    mode === "--verify"
      ? []
      : ["sepolia", "season-artist", "season-relay"].map((role, i) => {
          const a = account(role).connect(p);
          assert.equal(a.address, roles[i]);
          return a;
        });
  const kinds = ["Art", "Poesie", "Generative"];
  if (mode === "--join") {
    if (!read(file).length) {
      assert.equal(await reg.getRemainingCollections(artist), 0n);
      await assert.rejects(
        reg.createCollection.staticCall("Test", "Test", "Art", { from: artist }),
        (e) => e.code === "CALL_EXCEPTION",
      );
    }
    await tx("artist-funds", owner, artist, null, [], parseEther("0.012"));
    for (const [name, user, price, year, auto] of [
      ["year", creator, "0.0058", true, false],
      ["trial", owner, "0.0046", false, false],
      ["auto", owner, "0.0077", true, true],
    ]) {
      await tx(
        name,
        user,
        m,
        "safeMint",
        ["egg", "Test egg", "Fixture", 0, "Test 2027", "", year, auto],
        parseEther(price),
      );
    }
    assert.equal(await reg.getRemainingCollections(artist), 3n);
    for (const i of [0, 1, 2]) assert(await m.paid(i));
    console.log("paid", await m.getTokensByOwner(artist), await m.getTokensByOwner(treasury));
    return;
  }
  if (mode === "--roles") {
    const previous = address("InsectImageStorageV3");
    assert.equal(await m.getTotalMinted(), 3n);
    const step = "corrected-storage";
    let hash = read(file).find((r) => r.step === step)?.hash;
    if (!hash) {
      assert.equal(await m.insectStorage(), previous);
      const a = artifacts.InsectImageStorageV3;
      const factory = new (require("ethers").ContractFactory)(a.abi, a.evm.bytecode.object, owner);
      const req = await factory.getDeployTransaction(treasury);
      const gasLimit = ((await owner.estimateGas(req)) * 13n) / 10n;
      const { maxFeePerGas, maxPriorityFeePerGas } = await p.getFeeData();
      assert(gasLimit < 4000000n && maxFeePerGas && gasLimit * maxFeePerGas < parseEther("0.0004"));
      await chain();
      hash = (
        await owner.sendTransaction({ ...req, chainId: 84532, gasLimit, maxFeePerGas, maxPriorityFeePerGas })
      ).hash;
      log({ step, hash });
    }
    const r = (await p.getTransactionReceipt(hash)) || (await p.waitForTransaction(hash, 1, 90000));
    assert(r.status === 1 && r.from === treasury && r.contractAddress);
    if (!read(file).some((x) => x.step === step && x.block))
      log({ step, hash, contract: r.contractAddress, block: r.blockNumber, gas: String(r.gasUsed) });
    const storage = contract("InsectImageStorageV3", r.contractAddress);
    assert.equal(await storage.owner(), treasury);
    assert.equal(
      await p.getCode(storage.target),
      "0x" + artifacts.InsectImageStorageV3.evm.deployedBytecode.object,
    );
    for (const key of ["egg", "wing"]) {
      const prev = contract("InsectImageStorageV3");
      const [k, label, family] = await prev.getInsectIdentity(id(key));
      assert.equal(k, key);
      await tx("import-" + key, owner, storage, "importFromStorage", [previous, key, label, family, "", ""]);
      assert.equal(await storage.getInsectImage(id(key)), await prev.getInsectImage(id(key)));
      for (const [role, title] of ["Artiste", "Poete", "Contributeur", "Stagiaire"].entries()) {
        const uri = await storage.generateTokenURI(id(key), family, "Test", "Test", "", role, true, false, 0);
        const data = JSON.parse(Buffer.from(uri.split(",")[1], "base64").toString());
        assert.equal(data.attributes.find((a) => a.trait_type === "Role").value, title);
      }
    }
    assert([previous, storage.target].includes(await m.insectStorage()));
    await tx("roles", owner, m, "setInsectStorage", [storage.target]);
    assert.equal(await m.insectStorage(), storage.target);
    for (const i of [0, 1, 2]) {
      const data = JSON.parse(Buffer.from((await m.tokenURI(i)).split(",")[1], "base64").toString());
      assert.equal(data.attributes.find((a) => a.trait_type === "Role").value, "Artiste");
      assert(data.image.startsWith("data:image/gif;base64,"));
    }
    console.log("roles verified", storage.target);
    return;
  }
  const list = async () => Array.from(await reg.getCollectionsByUser(artist));
  if (mode === "--evolve") {
    const original = [30, 60, 90, 185].map((x) => x * 86400);
    assert.equal(await m.getTotalMinted(), 3n);
    assert.equal(await m.ownerOf(0), artist);
    assert.equal(await m.ownerOf(2), treasury);
    try {
      await tx("short-level", owner, m, "setLevelDurations", [[1, ...original.slice(1)]]);
      await tx(
        "manual",
        creator,
        m,
        "evolve",
        [0, "wing", "Test wing", "Fixture"],
        (await m.baseEvolvePrice(0)) / 10n,
      );
      await tx("automatic", buyer, m, "evolve", [2, "wing", "Test wing", "Fixture"]);
    } finally {
      await tx("restore-level", owner, m, "setLevelDurations", [original]);
    }
    assert.equal(await m.levelDurations(0), 2592000n);
    for (const token of [0, 2]) assert.equal((await m.membershipInfo(token)).level, 1n);
    return;
  }
  const text = await fixture(),
    png = JSON.parse(text).work.preview,
    lines = "Une aile de papier\ntraverse le jour";
  if (mode === "--publish") {
    for (const kind of kinds) {
      const name = "RESCOE Test 2027 " + kind;
      await tx("config-" + kind, creator, kind === "Poesie" ? poetry : master, "configureCollection", [
        name,
        2,
        [],
        [],
      ]);
      await tx("create-" + kind, creator, reg, "createCollection", [name, "Fixture Base Sepolia", kind]);
    }
    assert.equal(await reg.getRemainingCollections(artist), 0n);
  }
  const rows = await list();
  const [art, poem, gen] = kinds.map((k) =>
    contract(
      k === "Poesie" ? "HaikuEditions" : "ArtNFTV2",
      rows.find((row) => row.collectionType === k && row.isActive).collectionAddress,
    ),
  );
  if (mode === "--curate") {
    for (const row of rows) {
      assert(kinds.includes(row.collectionType) && row.creator === artist);
      await tx("cover-" + row.id, creator, reg, "updateCollectionCover", [row.id, id(png)]);
      await tx("feature-" + row.id, owner, reg, "featureCollection", [row.id, true]);
      assert.equal(await reg.getCollectionImage(row.id), png);
      assert((await reg.getCollection(row.id))[6]);
    }
    const before = (await m.membershipInfo(2)).expirationTimestamp;
    const already = read(file).some((r) => r.step === "renew");
    await tx("renew", owner, m, "renewMembership", [2], parseEther("0.0058"));
    if (!already) assert.equal((await m.membershipInfo(2)).expirationTimestamp - before, 31536000n);
    return;
  }
  if (mode === "--publish") {
    if (!(await images.hasImage(id(png))))
      await tx("upload", creator, images, "uploadSingle", [png, "image/png"]);
    await tx("art", creator, art, "mint", [id(png), "Pixel", "Test", 1]);
    await tx("poem", creator, poem, "mint", [1, lines, 0, 0]);
    const data = await archive(text),
      end = 8 + data.readUInt32BE(4),
      parts = [];
    for (let i = 0; i < data.length; ) {
      const next = Math.min(i + 24000, i < end ? end : data.length);
      const part = data.subarray(i, next),
        hash = keccak256(part);
      if ((await files.chunkPointer(hash)) === ZeroAddress)
        await tx("fragment-" + parts.length, creator, files, "writeChunk", [part]);
      parts.push(hash);
      i = next;
    }
    if (!(await files.exists(keccak256(data)))) await tx("archive", creator, files, "createFile", [parts]);
    await tx("generative", creator, gen, "publish", [keccak256(data)]);
  }
  if (mode === "--sales") {
    const price = parseEther("0.00001");
    for (const [i, nft] of [art, poem, gen].entries()) {
      const token = i === 1 ? 0 : 1;
      for (const [round, seller, client] of [
        [1, creator, buyer],
        [2, buyer, owner],
      ]) {
        await tx("list-" + i + "-" + round, seller, nft, i === 1 ? "listEditionForSale" : "listNFTForSale", [
          token,
          price,
        ]);
        await tx("buy-" + i + "-" + round, client, nft, i === 1 ? "buyEdition" : "buyNFT", [token], price);
      }
      assert.equal(await nft.ownerOf(token), treasury);
    }
  }
  const meta = async (n, t) =>
    JSON.parse(Buffer.from((await n.tokenURI(t)).split(",")[1], "base64").toString());
  assert.equal((await meta(art, 1)).image, png);
  assert.equal((await meta(poem, 0)).description, lines);
  const start = Date.now();
  assert.equal(unpack(await restore(p, gen.target, 1)), text);
  console.log("restored ms", Date.now() - start);
  console.log("collections", art.target, poem.target, gen.target);
  if (mode === "--verify") {
    const times = [];
    for (let i = 0; i < 8; i++) {
      const t = Date.now();
      assert.equal((await list()).length, 3);
      times.push(Date.now() - t);
    }
    console.log("registry ms", times);
    for (const i of [0, 1, 2])
      console.log("member", i, await m.paid(i), String((await m.membershipInfo(i)).level));
    console.log("level seconds", String(await m.levelDurations(0)));
  }
}
module.exports={tx,p,contract,chain,read,log,file,artifacts}
if(require.main===module)run()
  .catch((e) => {
    console.error(
      e.code,
      e.shortMessage || e.message.slice(0, 125),
      e.stack
        .split("\n")
        .filter((l) => l.includes("exercise-season"))
        .join(""),
    );
    process.exitCode = 1;
  })
  .finally(() => p.destroy());
