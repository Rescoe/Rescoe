const test = require("node:test");
const assert = require("node:assert/strict");
const { guard, compile, local, deploy } = require("./chain.cjs");
const { fixture, archive, storeFile, publish } = require("./publication.cjs");
const { restore } = require("./restore.cjs");
const { ZeroAddress, keccak256 } = require("ethers");
const { unpack } = require("./restore.cjs");

test("refus mainnet et confusion local/testnet", () => {
  for (const chain of [1n, 8453n, 0n])
    for (const mode of ["local", "sepolia"]) assert.throws(() => guard(chain, mode));
  assert.throws(() => guard(84532n, "local"));
  assert.throws(() => guard(31337n, "sepolia"));
  guard(84532n, "sepolia");
});
test("atelier, conservation, droits, vente et transmission", async (t) => {
  const text = await fixture();
  const data = await archive(text);
  await assert.rejects(archive(text.replace("Point de départ", "Copie")));
  await assert.rejects(archive(JSON.stringify({ ...JSON.parse(text), private: "extra" })));
  const artifacts = compile();
  const {
    raw,
    provider,
    accounts: [deployer, admin, artist, buyer, fund, reviewer, issuer],
  } = await local();
  t.after(() => raw.disconnect());
  const send = async (label, tx) => {
    const receipt = await (await tx).wait();
    console.log(label, String(receipt.gasUsed));
    return receipt;
  };
  const store = await deploy(artifacts, "RescoeFileStore", deployer);
  // Independent fresh deployment. Only the artist's ability to receive ETH changes.
  const receiver = await deploy(artifacts, "RecipientFixture", deployer);
  const probe = await deploy(artifacts, "AdhesionRescoe", deployer, [
    admin.address,
    receiver.target,
    ZeroAddress,
  ]);
  await (await probe.connect(admin).setRelayer(issuer.address)).wait();
  const annual = await probe.mintPrice();
  const args = ["test", "Test", "Test", 0, "Test", "", true, false];
  const mintProbe = probe.connect(buyer).safeMint;
  const balances = () =>
    Promise.all(
      [admin.address, receiver.target, issuer.address, buyer.address].map((address) =>
        provider.getBalance(address),
      ),
    );
  const before = await balances();
  await assert.rejects(
    mintProbe.staticCall(...args, { value: annual }),
    (error) => error.revert?.name === "TransferFailed",
  );
  assert.equal(await probe.balanceOf(buyer.address), 0n);
  await (await receiver.allowPayment()).wait();
  // Repeat with identical parameters before exercising the separate refund path.
  await mintProbe.staticCall(...args, { value: annual });
  const receipt = await (await mintProbe(...args, { value: annual + 123n })).wait();
  assert.equal(receipt.status, 1);
  const deltas = (await balances()).map((value, i) => value - before[i]);
  assert.deepEqual(deltas, [
    (annual * 92128n) / 100000n,
    (annual * 1990n) / 100000n,
    (annual * 5882n) / 100000n,
    -annual - receipt.fee,
  ]);
  assert.equal(await provider.getBalance(probe.target), 0n);
  assert.equal(await probe.balanceOf(buyer.address), 1n);
  console.log("Recipient rejected at exact price, accepted after change, excess refunded");
  const members = await deploy(artifacts, "AdhesionRescoe", deployer, [
    admin.address,
    ZeroAddress,
    ZeroAddress,
  ]);
  const nft = await deploy(artifacts, "Playground", deployer, [
    admin.address,
    store.target,
    members.target,
    fund.address,
    reviewer.address,
    issuer.address,
    100,
  ]);
  const art = nft.connect(artist),
    m = members.connect(artist);
  const price = await m.mintPrice();
  const mint = (annual, auto, value) =>
    m.safeMint("scarabee", "Scarabée", "Coleoptera", 0, "Test", "", annual, auto, { value });
  await assert.rejects(mint(false, true, price));
  await assert.rejects(mint(false, false, price / 2n - 1n));
  await send("trial", mint(false, false, price / 2n));
  assert.equal(await m.rewardPoints(artist.address), 15n);
  await assert.rejects(m.evolve(0, "a", "b", "c"));
  await raw.request({ method: "evm_increaseTime", params: [Number(await m.levelDurations(0)) + 1] });
  await raw.request({ method: "evm_mine", params: [] });
  assert.equal((await m.getUserInfo(artist.address))[0], false);
  const file = await storeFile(store, data);
  await assert.rejects(art.publish(file));
  await assert.rejects(nft.connect(buyer).attest(artist.address, 100));
  await send("renew", m.renewMembership(0, { value: price }));
  assert.equal((await m.getUserInfo(artist.address))[0], true);
  await send("annual", mint(true, false, price));
  await raw.request({ method: "evm_increaseTime", params: [Number(await m.levelDurations(0)) + 1] });
  await raw.request({ method: "evm_mine", params: [] });
  await send(
    "evolve",
    m.evolve(1, "papillon", "Papillon", "Lepidoptera", { value: await m.baseEvolvePrice(0) }),
  );
  assert.equal((await m.membershipInfo(1)).level, 1n);
  await assert.rejects(nft.connect(buyer).publish(file));
  const id = await publish(art, file);
  assert.equal(await publish(art, file), id);
  await assert.rejects(art.publish(file));
  assert.equal(await nft.count(), 1n);
  assert.equal(await nft.review(id), 0n);
  const recovered = await restore(provider, nft.target, id);
  assert.deepEqual(recovered, data);
  assert.equal(unpack(recovered), text);
  console.log("restored", keccak256(recovered));
  const next = JSON.parse(text);
  next.work.title = "Variante locale";
  next.sha256 = require("node:crypto").createHash("sha256").update(JSON.stringify(next.work)).digest("hex");
  const second = await storeFile(store, await archive(JSON.stringify(next)));
  assert.notEqual(second, file);
  assert.equal(await nft.edition(second), 0n);
  await send("submit", art.submit(id));
  await assert.rejects(art.decide(id, true));
  await send("decision", nft.connect(reviewer).decide(id, true));
  assert.equal(await nft.review(id), 2n);
  await send("list", art.list(id, 10003));
  const sale = nft.connect(buyer);
  await assert.rejects(sale.buy(id, artist.address, { value: 10004 }));
  await send("buy", sale.buy(id, artist.address, { value: 10003 }));
  assert.equal(await nft.ownerOf(id), buyer.address);
  assert.equal(await nft.price(id), 0n);
  assert.equal((await nft.credit(fund.address)) + (await nft.credit(artist.address)), 10003n);
  await send("withdraw", nft.connect(fund).withdraw());
  await assert.rejects(nft.connect(fund).withdraw());
  assert.equal(await provider.getBalance(nft.target), 0n);
  const { sync, sales } = require("./indexer.cjs");
  const { state } = await sync(provider, { contract: nft.target, first: 0, confirmations: 0 });
  const journal = sales(state);
  assert.equal(journal.length, 1);
  assert.equal(journal[0].fee, "10003");
  assert.equal(journal[0].netWei, "0");
  assert.equal(journal[0].recipient, fund.address);
  // Test the threshold independently of the artist's renewal/evolution points.
  const other = members.connect(buyer);
  await send("member", other.safeMint("x", "y", "z", 0, "Test", "", false, false, { value: price / 2n }));
  await raw.request({ method: "evm_increaseTime", params: [Number(await m.levelDurations(0)) + 2] });
  await raw.request({ method: "evm_mine", params: [] });
  const now = (await provider.getBlock("latest")).timestamp;
  await assert.rejects(sale.publish(second));
  await assert.rejects(nft.connect(issuer).attest(buyer.address, now + 400 * 86400));
  await send("attest", nft.connect(issuer).attest(buyer.address, now + 600));
  await send("edition2", sale.publish(second));
  await send("submit2", sale.submit(2));
  await send("decline", nft.connect(reviewer).decide(2, false));
  assert.equal(await nft.review(2), 3n);
  for (const n of [1024, 4096]) {
    const file = await storeFile(store, Buffer.alloc(n, 97));
    await send("quota", sale.publish(file));
  }
  const extra = await storeFile(store, Buffer.from("texte"));
  assert.equal(await nft.created(buyer.address), 3n);
  await assert.rejects(sale.publish(extra));
  await send("revoke", nft.connect(issuer).attest(buyer.address, 0));
  assert.equal(await nft.validUntil(buyer.address), 0n);
  const office = await deploy(artifacts, "OfficeFixture", deployer);
  await send("transfer", nft.connect(admin).transferOwnership(office.target));
  await send("accept", office.accept(nft.target));
  assert.equal(await nft.owner(), office.target);
  assert.equal(await nft.curator(), ZeroAddress);
  await assert.rejects(nft.connect(admin).setRoles(fund.address, admin.address, issuer.address));
  await assert.rejects(nft.connect(issuer).attest(artist.address, 1));
});
