const { guard, deploy } = require("./chain.cjs");
const { ZeroAddress, keccak256, toUtf8Bytes } = require("ethers");

async function mined(tx) {
  const r = await (await tx).wait();
  if (!r || r.status !== 1) throw Error("Missing receipt");
  return r;
}
async function install(
  artifacts,
  signer,
  admin,
  { treasury, artist, relay },
  mode = "local",
  record = () => {},
) {
  const check = async () => guard(BigInt(await signer.provider.send("eth_chainId", [])), mode);
  await check();
  const owner = await admin.getAddress();
  const put = async (name, args = []) => {
    await check();
    const c = await deploy(artifacts, name, signer, args, mode);
    const r = await c.deploymentTransaction().wait();
    record(name, r);
    return c.connect(admin);
  };
  const set = async (name, method, ...args) => {
    await check();
    record(name, await mined(method(...args)));
  };
  const bugs = await put("InsectImageStorageV3", [owner]);
  const members = await put("AdhesionRescoe", [owner, artist, bugs.target]);
  const files = await put("RescoeFileStore");
  const images = await put("ArtImageStorage");
  const registry = await put("ResCoellectionManager", [owner, ZeroAddress]);
  const poetry = await put("PoetryFactory", [owner, registry.target, treasury]);
  const master = await put("SeasonFactory", [
    owner,
    registry.target,
    treasury,
    images.target,
    files.target,
    poetry.target,
  ]);
  await set("master", registry.updateFactoryAddress, master.target);
  await set("adhesion", registry.addAdhesionContract, members.target);
  await set("type", registry.addCollectionType, "Generative");
  await set("covers", registry.setArtImageStorage, images.target);
  await set("permissions", poetry.setAuthorizedCallers, registry.target, master.target);
  await set("points", members.setRescoeManager, registry.target);
  if (relay !== ZeroAddress) await set("relay", members.setRelayer, relay);
  if (
    (await registry.getActiveAdhesion()) !== members.target ||
    (await registry.factoryContractAddress()) !== master.target ||
    (await members.rescoeManager()) !== registry.target ||
    (await poetry.masterFactoryAuthorized()) !== master.target ||
    (await members.trialPrice()) !== 4600000000000000n ||
    (await members.annualPrice()) !== 5800000000000000n ||
    (await members.autoPrice()) !== 7700000000000000n
  )
    throw Error("Wiring mismatch");
  return { bugs, members, files, images, registry, poetry, master };
}

async function insect(bugs, key, display, family, data, mode = "local") {
  guard((await bugs.runner.provider.getNetwork()).chainId, mode);
  const hash = keccak256(toUtf8Bytes(data));
  if (!(await bugs.hasImage(hash))) {
    await mined(bugs.uploadImageChunk(hash, data, { chainId: mode === "local" ? 31337 : 84532 }));
    await mined(bugs.finalizeImage(hash, { chainId: mode === "local" ? 31337 : 84532 }));
  }
  await mined(
    bugs.registerInsect(key, display, family, hash, "", "", { chainId: mode === "local" ? 31337 : 84532 }),
  );
}

module.exports = { install, mined, insect };
