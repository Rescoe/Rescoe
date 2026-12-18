// Three single editions. Uses the last available slot in each test collection.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const sharp = require("sharp");
const { id, keccak256, ZeroAddress, parseEther } = require("ethers");
const { fixture, archive } = require("./publication.cjs");
const { restore, unpack } = require("./restore.cjs");
const { p, chain, contract, tx } = require("./exercise-season.cjs");
const { contracts, roles } = require("../docs/RECEIPTS_84532_2027.json");
const poem = "La mer a laissé\nsur la table de la nuit\nun cercle de sel";
const code = `function setup(){
  pixelDensity(1);createCanvas(600,750);background('#102332');noFill();
  for(let n=0;n<128;n++){
    let t=n/127;
    stroke(lerpColor(color('#e4f99e'),color('#48b3b0'),t));
    strokeWeight(.95);beginShape();
    for(let i=0;i<=450;i++){
      let a=i*TWO_PI/450;
      let r=180+60*cos(3*a+3*t)+18*sin(5*a-t)+10*cos(6*a+4*t);
      vertex(300+r*cos(a),275+205*t+.93*r*sin(a));
    }
    endShape(CLOSE);
  }
  noStroke();fill('#ff784f');circle(300,375,49);noLoop();
}`;
async function make() {
  const waves = Array.from(
    { length: 34 },
    (_, i) =>
      '<path d="M0 ' +
      (333 + 13 * i) +
      " Q160 " +
      (252 + 15 * i) +
      " 310 " +
      (351 + 11 * i) +
      " T620 " +
      (322 + 12 * i) +
      ' V760H0Z" fill="' +
      ["#172737", "#fbd6aa", "#1c5792", "#ff583d"][i % 4] +
      '"/>',
  ).join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750"><rect width="600" height="750" fill="#f3e7d0"/><path d="M83 707V290A217 217 0 0 1 517 290V707Z" fill="#194eac"/><circle fill="#ff5337" cx="300" cy="301" r="132"/>' +
    waves +
    "</svg>";
  const art = await sharp(Buffer.from(svg))
    .resize(480, 600)
    .png({ palette: true, colours: 4, dither: 0 })
    .toBuffer();
  assert(art.length <= 8192);
  const base = JSON.parse(await fixture()).work;
  const browser = await require("playwright-core").chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--disable-extensions", "--disable-background-networking"],
  });
  let preview;
  try {
    const page = await browser.newPage();
    await page.route("**/*", (r) => r.abort());
    await page.setContent("<html><body></body></html>");
    await page.addScriptTag({
      content: require("node:zlib").gunzipSync(Buffer.from(base.engine, "base64")).toString(),
    });
    await page.addScriptTag({ content: code + ";new p5();" });
    await page.waitForSelector("canvas");
    const png = await page.locator("canvas").first().screenshot();
    preview = await sharp(png).resize(480, 600).png({ palette: true, colours: 24, dither: 0 }).toBuffer();
  } finally {
    await browser.close();
  }
  const { playgroundPackage } = await import("../../Neo-Rescoe/src/modules/atelier/playground.ts");
  const text = await playgroundPackage(
    {
      title: "Gyre",
      credits: "RESCOE · étude de test",
      license: "CC0 (code original de cette étude)",
      seed: "estuaire",
      params: "{}",
      code,
      preview: "data:image/png;base64," + preview.toString("base64"),
      engine: base.engine,
      runtime: base.runtime,
    },
    true,
  );
  const uri = "data:image/png;base64," + art.toString("base64");
  const pack = await archive(text);
  assert.equal(unpack(pack), text);
  const dir = "../public/editions-2027/";
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + "seuil.png", art);
  fs.writeFileSync(dir + "gyre.png", preview);
  fs.writeFileSync("private/gyre.json", text);
  fs.writeFileSync(
    "../src/data/editions-2027.json",
    JSON.stringify({ art: id(uri), poem, archive: keccak256(pack) }, null, 2) + "\n",
  );
  console.log(art.length, preview.length, pack.length);
}
async function orders(write) {
  await chain();
  const artist = write ? require("./sepolia.cjs").account("season-artist").connect(p) : null;
  if (write) assert.equal(artist.address, roles.artist);
  const proof = require("../src/data/editions-2027.json");
  const rate = parseEther("0.00001");
  const reg = contract("ResCoellectionManager"),
    images = contract("ArtImageStorage"),
    files = contract("RescoeFileStore");
  const rows = await reg.getCollectionsByUser(roles.artist);
  const art = contract("ArtNFTV2", contracts.Art),
    verse = contract("HaikuEditions", contracts.Poesie),
    gen = contract("ArtNFTV2", contracts.Generative);
  for (const c of [art, verse, gen])
    assert(rows.some((row) => row.isActive && row.collectionAddress === c.target));
  if (write) {
    assert(await reg.paidMember(artist.address));
    const uri =
      "data:image/png;base64," + fs.readFileSync("../public/editions-2027/seuil.png").toString("base64");
    const pack = await archive(fs.readFileSync("private/gyre.json", "utf8"));
    assert.equal(keccak256(pack), proof.archive);
    assert.equal(id(uri), proof.art);
    assert.equal(poem, proof.poem);
    if (!(await images.hasImage(proof.art))) {
      await tx("estuaire-image", artist, images, "uploadChunks", [proof.art, [uri]]);
      await tx("estuaire-final", artist, images, "finalizeImage", [proof.art, "image/png"]);
    }
    await tx("estuaire-art", artist, art, "mint", [proof.art, "Seuil", "Estuaire · étude de test", 1]);
    await tx("estuaire-poem", artist, verse, "mint", [1, poem, 0, 0]);
    const end = 8 + pack.readUInt32BE(4),
      parts = [];
    if (!(await files.exists(proof.archive))) {
      for (let i = 0; i < pack.length; ) {
        const next = Math.min(i + 24000, i < end ? end : pack.length);
        const part = pack.subarray(i, next),
          hash = keccak256(part);
        if ((await files.chunkPointer(hash)) === ZeroAddress)
          await tx("estuaire-part-" + parts.length, artist, files, "writeChunk", [part]);
        parts.push(hash);
        i = next;
      }
      await tx("estuaire-file", artist, files, "createFile", [parts]);
    }
    await tx("estuaire-gen", artist, gen, "publish", [proof.archive]);
  }
  assert.equal((await art.getArtworkInfo(2))[0], proof.art);
  assert.equal((await verse.getTokenFullDetails(1))[6], proof.poem);
  assert.equal(keccak256(await restore(p, gen.target, 2)), proof.archive);
  for (const [kind, c, token] of [
    ["Art", art, 2],
    ["Poesie", verse, 1],
    ["Generative", gen, 2],
  ]) {
    const poetry = c === verse;
    if (write)
      await tx("estuaire-list-" + kind, artist, c, poetry ? "listEditionForSale" : "listNFTForSale", [
        token,
        rate,
      ]);
    const d = await c.getTokenFullDetails(token);
    assert(d[0] === roles.artist && d[poetry ? 2 : 1] === rate && d[poetry ? 3 : 2]);
    await c[poetry ? "buyEdition" : "buyNFT"].staticCall(token, { from: roles.treasury, value: rate });
    console.log(kind, c.target, token, "purchase simulation OK");
  }
}
const mode = process.argv[2];
(mode === "--make" ? make() : orders(mode === "--list-84532"))
  .catch((e) => {
    console.error(
      e.code,
      e.shortMessage || e.message.slice(0, 170),
      e.stack.split("\n").filter((l) => l.includes("editions.cjs")),
    );
    process.exitCode = 1;
  })
  .finally(() => p.destroy());
