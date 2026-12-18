// Run after node serve-season.cjs --origin. Only --live reads the server catalogue. No wallet.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const live=process.argv.includes("--live");
const origin = "http://127.0.0.1:"+(process.argv.includes("--paper")?"3236":"3233");
async function run(){
 const browser = await chromium.launch({channel:"chrome",headless:true});
 try {
  const page = await browser.newPage({viewport:{width:1300,height:760},serviceWorkers:"block"});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message.slice(0,160)));
  const image = name => "data:image/png;base64,"+require("node:fs").readFileSync(require("node:path").join(__dirname,"../public/editions-2027/"+name+".png"),"base64");
  const collection = {
    nfts:[
      {id:"2",mintContractAddress:"0xf64c799edd2f7d3002a2a9089e69433d36925e90",image:image("seuil"),name:"Seuil"},
      {id:"2",mintContractAddress:"0x4341d7e3785764f8039b07c00778db6f598ee7ed",image:image("gyre"),name:"Gyre"}
    ],
    haikus:[{uniqueIdAssociated:"1",mintContractAddress:"0xcc251573fc3c0591ef99d6e1fad5d6cd238790fa",poemText:[require("../src/data/editions-2027.json").poem]}]
  };
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin) return route.abort();
    if(url.pathname==="/api/data/collections")return live ? route.continue() : route.fulfill({json:{collections:[collection]}});
    if(url.pathname.startsWith("/api/data/"))return route.fulfill({json:[]});
    return route.continue();
  });
  page.setDefaultTimeout(30000);
  await page.goto(origin,{waitUntil:"domcontentloaded"});
  const cover=page.locator('section[aria-labelledby="origin-title"]');
  await cover.waitFor();
  await page.waitForTimeout(1000);
  const prefix=process.argv.includes("--paper")?"private/paper-home-":"private/origin-";
  const check=async label=>{
   const size=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.body.className]);
   console.log(label,size,errors);
   await page.screenshot({path:prefix+label+".png"});
   assert.equal(size[0],size[1]);
  };
  await check("desktop");
  assert.equal(await cover.locator("h1").count(),1);
  const count=await page.evaluate(()=>performance.getEntriesByType("resource").filter(r=>r.name.includes("huile-v")).length);
  assert.equal(count,1);
  const feed = page.locator("section[aria-labelledby=feed-title]");
  await feed.locator("article").first().waitFor();
  assert.deepEqual(await feed.locator("article a").evaluateAll(links=>links.slice(0,3).map(a=>a.getAttribute("href"))),["/editions#seuil","/editions#sel","/editions#gyre"]);
  await feed.locator("article").last().scrollIntoViewIfNeeded();
  await feed.locator("article img").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  await feed.screenshot({path: prefix+(live ? "live.png" : "grid.png")});
  console.log("works",await feed.locator("article").count());
  await page.evaluate(()=>window.scrollTo(0,0));
  await cover.getByText("Feuilleter la série").click();
  const dialog=page.getByRole("dialog");
  await dialog.waitFor();
  for(let i=0;i<6;i++){
    await page.keyboard.press("ArrowRight");
    await dialog.locator("img").evaluate(img=>img.decode());
    assert.match(await dialog.innerText(),new RegExp("0"+((i+1)%6+1)+"\\s*/"));
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
  await page.locator(".mast-actions .chakra-button").first().click();
  await page.waitForTimeout(300);
  await check("alternate");
  for(const width of [1024,768,390,320]){
   await page.setViewportSize({width,height:844});
   await check(width);
   if(width===390) {await feed.screenshot({path:prefix+"grid-mobile.png"});await page.evaluate(()=>window.scrollTo(0,0));}
  }
  await page.getByLabel("Ouvrir le menu de navigation").click();
  const drawer=page.getByRole("dialog");
  await drawer.locator('a[href="/editions"]').first().waitFor();
  await drawer.locator('a[href="/saison"]').first().waitFor();
  await page.keyboard.press("Escape");
  for(const path of ["/editions","/saison","/playground","/association/adherent","/neo","/u/dashboard","/galerie/art","/galerie/poesie","/galerie/generative"]){
    const res=await page.goto(origin+path,{waitUntil:"domcontentloaded"});
    assert.equal(res.status(),200,path);
    await page.locator("main").first().waitFor();
    if(live && path.startsWith("/galerie/")){
      const works=page.locator("section[aria-labelledby=feed-title] article");
      await works.first().waitFor();
      console.log(path,await works.count());
    } else console.log(path,res.status());
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,580));process.exitCode=1});
