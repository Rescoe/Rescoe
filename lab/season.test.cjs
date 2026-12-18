const test = require("node:test");
const assert = require("node:assert/strict");
const { Contract, keccak256, toUtf8Bytes, parseEther } = require("ethers");
const { local } = require("./chain.cjs");
const { install, mined, insect } = require("./season.cjs");
const { fixture, archive, storeFile } = require("./publication.cjs");
const { restore, unpack } = require("./restore.cjs");
const meta = async (contract, id) =>
  JSON.parse(Buffer.from((await contract.tokenURI(id)).split(",")[1], "base64").toString());
const digest = (text) => keccak256(toUtf8Bytes(text));
const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

test("2027 : adhésion payée, insectes, registre et trois pratiques sans services distants", async (t) => {
  const artifacts =
    process.env.SEASON_CACHED === "1"
      ? require("./compile-season.cjs").cached()
      : require("./compile-season.cjs").compile();
  const {
    raw,
    provider,
    accounts: [deployer, admin, artist, buyer, next, fund, collab, trial, automatic, free],
  } = await local();
  t.after(() => raw.disconnect());
  let gas = 0n;
  const { bugs, members, files, images, registry, poetry, master } = await install(
    artifacts,
    deployer,
    admin,
    { treasury: fund.address, artist: collab.address, relay: deployer.address },
    "local",
    (_, r) => {
      gas += r.gasUsed;
    },
  );
  console.log("installation gas", String(gas));
  const reg = registry.connect(artist),
    m = members.connect(artist);
  const mint = (who, year, auto, value) =>
    members.connect(who).safeMint("egg", "Test", "Test", 0, "Test", "", year, auto, { value });
  await insect(bugs, "egg", "Test", "Test", gif);
  await insect(bugs, "wing", "Aile", "Papillon", gif);
  await assert.rejects(reg.createCollection("A", "test", "Art"));
  await assert.rejects(master.connect(artist).createDynamicCollection("A", "Art", artist.address, 0));
  await assert.rejects(reg.createAdminCollection(artist.address, "A", "test", "Art"));
  await assert.rejects(reg.addAdhesionContract(m.target));
  await assert.rejects(registry.addAdhesionContract(m.target));
  const price = await m.mintPrice();
  await assert.rejects(m.safeMint("unknown", "Test", "Test", 0, "Test", "", true, false, { value: price }));
  await assert.rejects(mint(artist, false, false, price / 2n));
  await assert.rejects(mint(artist, true, true, price));
  await assert.rejects(mint(artist, false, true, await m.autoPrice()));
  const recipients = [admin, collab, deployer];
  const balances = () => Promise.all(recipients.map((r) => provider.getBalance(r.address)));
  for (const [who, year, auto, value] of [
    [artist, true, false, price],
    [trial, false, false, await m.trialPrice()],
    [automatic, true, true, await m.autoPrice()],
  ]) {
    const before = await balances();
    await mined(mint(who, year, auto, value));
    const after = await balances();
    for (const [i, share] of [92128n, 1990n, 5882n].entries())
      assert.equal(after[i] - before[i], (value * share) / 100000n);
    assert.equal(await provider.getBalance(m.target), 0n);
  }
  assert.equal((await meta(m, 0)).image, gif);
  for (const [role, label] of ["Artiste", "Poete", "Contributeur", "Stagiaire"].entries()) {
    const uri = await bugs.generateTokenURI(
      digest("egg"),
      "Test",
      "Test",
      "Test",
      "",
      "" + role,
      true,
      false,
      0,
    );
    const details = JSON.parse(Buffer.from(uri.split(",")[1], "base64").toString());
    assert.equal(details.attributes.find((a) => a.trait_type === "Role").value, label);
    assert.ok(
      details.description.includes(
        String(new Date(Number((await provider.getBlock("latest")).timestamp) * 1000).getUTCFullYear()),
      ),
    );
  }
  assert.equal(await m.rewardPoints(artist.address), 15n);
  assert.equal(await reg.getRemainingCollections(artist.address), 3n);
  await mined(members.setMintRelayer(admin.address));
  await mined(members.relayerMint(free.address, "egg", "Test", "Test", 0, "Test", "", true, false));
  assert.equal((await m.getUserInfo(free.address))[0], true);
  assert.equal(await m.paid(3), false);
  await mined(master.connect(free).configureCollection("Libre", 1, [], []));
  await assert.rejects(registry.connect(free).createCollection("Libre", "test", "Art"));
  console.log("paid membership rules ok");
  const collections = [];
  for (const [index, kind] of ["Art", "Poesie", "Generative"].entries()) {
    const name = "Atelier " + kind;
    const factory = kind === "Poesie" ? poetry : master;
    await mined(factory.connect(artist).configureCollection(name, 2, [collab.address], [20]));
    const receipt = await mined(reg.createCollection(name, "Doc", kind));
    const row = await reg.getCollection(index);
    assert.equal(row[2], kind);
    assert.equal(row[3], artist.address);
    assert.equal(await reg.authorizedCollections(row[4]), true);
    const nft = new Contract(row[4], artifacts[kind === "Poesie" ? "HaikuEditions" : "ArtNFTV2"].abi, artist);
    assert.equal(await nft.owner(), artist.address);
    collections.push(nft);
    console.log(kind, String(receipt.gasUsed));
  }
  assert.equal(await reg.getRemainingCollections(artist.address), 0n);
  await mined(master.connect(artist).configureCollection("Trop", 1, [], []));
  await assert.rejects(reg.createCollection("Trop", "", "Art"));
  await mined(registry.createAdminCollection(artist.address, "Trop", "", "Art"));
  assert.equal(await reg.getNumberOfCollectionsByUser(artist.address), 4n);
  const { registryReads, collectionRow } = await import("../src/lib/season.ts");
  const reader = new Contract(registry.target, registryReads, provider);
  const times = [];
  for (let i = 0; i < 12; i++) {
    const start = performance.now();
    const rows = await reader.getCollectionsPaginated(0, 4);
    times.push(Math.round(performance.now() - start));
    assert.equal(collectionRow(rows[2], true)[4], collections[2].target);
  }
  console.log("storage registry ms", times.sort((a, b) => a - b).join(","));
  const [art, poem, gen] = collections;
  const text = await fixture(),
    png = JSON.parse(text).work.preview,
    img = digest(png);
  await mined(images.connect(buyer).uploadChunks(img, ["wrong"]));
  await assert.rejects(images.connect(buyer).finalizeImage(img, "image/png"));
  await mined(images.connect(artist).uploadChunks(img, [png.slice(0, 32), png.slice(32)]));
  await mined(images.connect(artist).finalizeImage(img, "image/png"));
  await mined(reg.updateCollectionCover(0, img));
  assert.equal(await reg.getCollectionImage(0), png);
  await assert.rejects(art.connect(buyer).mint(img, "x", "", 1));
  await mined(registry.setCollectionActiveStatus(0, false));
  await assert.rejects(art.mint(img, "x", "", 1));
  await mined(registry.setCollectionActiveStatus(0, true));
  await mined(art.mint(img, "Œuvre", "Essai", 2));
  assert.equal((await meta(art, 1)).image, png);
  await assert.rejects(art.mint(img, "x", "", 1));
  const lines = 'Vent & lumière\n<un chemin> "bleu"';
  await mined(poem.mint(1, lines, 0, 0));
  const decoded = await meta(poem, 0);
  assert.equal(decoded.description, lines);
  assert.ok(Buffer.from(decoded.image.split(",")[1], "base64").toString().includes("&lt;un chemin&gt;"));
  await assert.rejects(poem.mint(2, "Suite", 0, 0));
  await assert.rejects(poem.mint(1, "Suite", 0, 1));
  console.log("art + poem restored, limits ok");
  const file = await storeFile(files.connect(artist), await archive(text));
  await assert.rejects(gen.connect(buyer).publish(file));
  await mined(gen.publish(file));
  await assert.rejects(gen.publish(file));
  assert.equal(unpack(await restore(provider, gen.target, 1)), text);
  console.log("RPG1 from registered collection ok");
  const priceWei = parseEther("0.01");
  for (const [nft, id, list, buy] of [
    [art, 1, "listNFTForSale", "buyNFT"],
    [poem, 0, "listEditionForSale", "buyEdition"],
    [gen, 1, "listNFTForSale", "buyNFT"],
  ]) {
    const parties = [fund, artist, collab, buyer];
    const balances = () => Promise.all(parties.map((p) => provider.getBalance(p.address)));
    for (const [seller, client, split] of [
      [artist, buyer, [100, 720, 180]],
      [buyer, next, [30, 56, 14, 900]],
    ]) {
      await mined(nft.connect(seller)[list](id, priceWei));
      await assert.rejects(nft.connect(client)[buy](id, { value: priceWei - 1n }));
      const before = await balances();
      const quote = await nft.connect(client)[buy].estimateGas(id, { value: priceWei + 1n });
      console.log("sale quote", buy, id, String(quote));
      const r = await mined(
        nft.connect(client)[buy](id, { value: priceWei + 1n, gasLimit: (quote * 13n) / 10n }),
      );
      const after = await balances();
      for (const [i, n] of split.entries())
        assert.equal(after[i] - before[i], (priceWei * BigInt(n)) / 1000n);
      assert.equal(await provider.getBalance(nft.target), 0n);
      assert.equal(await nft.ownerOf(id), client.address);
      console.log(buy, String(r.gasUsed));
    }
  }
  assert.ok((await reg.getPendingPoints(artist.address)) > 0n);
  await mined(reg.claimPendingToRewards());
  assert.ok((await m.rewardPoints(artist.address)) > 15n);
  const jump = async (seconds) => {
    await raw.request({ method: "evm_increaseTime", params: [Number(seconds) + 1] });
    await raw.request({ method: "evm_mine", params: [] });
  };
  await jump(await m.levelDurations(0));
  assert.equal((await m.getUserInfo(trial.address))[0], false);
  await mined(m.evolve(0, "wing", "Aile", "Papillon", { value: await m.baseEvolvePrice(0) }));
  assert.equal((await meta(m, 0)).family, "Papillon");
  assert.equal((await m.membershipInfo(0)).level, 1n);
  await mined(members.connect(deployer).evolve(2, "wing", "Aile", "Papillon"));
  assert.equal((await m.membershipInfo(2)).level, 1n);
  await jump(await m.annualDuration());
  await assert.rejects(poem.mint(1, "Après", 0, 0));
  await mined(m.renewMembership(0, { value: price }));
  await mined(poem.mint(1, "Retour", 0, 0));
  assert.equal(await reg.getNumberOfCollectionsByUser(artist.address), 4n);
  await mined(mint(artist, true, false, price));

  await assert.rejects(m.transferFrom(artist.address, buyer.address, 0));
  await mined(reg.buyPendingPoints(100, { value: 100n * (await reg.POINT_PRICE()) + 1n }));
  await mined(reg.claimPendingToRewards());
  await assert.rejects(reg.withdrawPointReceipts());
  await mined(registry.withdrawPointReceipts());
  assert.equal(await provider.getBalance(reg.target), 0n);
  await mined(m.lockAndExtendOneYear(0, { value: price / 2n }));
  await mined(m.lockAndExtendOneYear(4, { value: price / 2n }));
  await assert.rejects(m.reproduce(0, 0, 1, { value: price / 2n }));
  await jump(await m.annualDuration());
  await insect(bugs, "OEUF1", "Oeuf 1", "Oeuf", gif);
  await mined(m.reproduce(0, 4, 1, { value: price / 2n }));
  assert.equal(await m.reproductionParents(5, 1), 4n);
  await assert.rejects(m.hatchEgg(5, "egg", "Test", "Test"));
  await jump(await m.levelDurations(0));
  await assert.rejects(m.hatchEgg(5, "unknown", "Test", "Test"));
  await mined(m.hatchEgg(5, "egg", "Test", "Test"));
  await assert.rejects(m.hatchEgg(5, "egg", "Test", "Test"));
  assert.equal(await m.hatchedFromEgg(6), 5n);
  assert.equal(await m.paid(6), false);
  await mined(m.burnNFT(6));
  await assert.rejects(m.ownerOf(6));
  await mined(m.transferFrom(artist.address, buyer.address, 0));
  assert.equal(await m.paid(0), false);
  await mined(mint(buyer, true, false, price));
  await mined(mint(buyer, true, false, price));
  await assert.rejects(mint(buyer, true, false, price));
  console.log("paid limits, transfer, points, reproduction, hatch and burn ok");
  console.log("royalties, points, manual + automatic evolution, expiry, renewal ok");
});
