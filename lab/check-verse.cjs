// Run from lab beside serve-season.cjs --workshop. No remote traffic or wallet.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const origin="http://127.0.0.1:3237";

(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try {
   const page=await browser.newPage({viewport:{width:1360,height:1000},serviceWorkers:"block"});
   const errors=[];
   page.on("pageerror",error=>errors.push(error.message.slice(0,100)));
   page.setDefaultTimeout(25000);
   await page.route("**/*",route=>new URL(route.request().url()).origin===origin ? route.continue():route.abort());
   const response=await page.goto(origin+"/atelier-poesie",{waitUntil:"domcontentloaded"});
   assert.equal(response.status(),200);
   const text=page.locator("#verse-text");
   await text.waitFor();
   await page.getByText(/Essayer avec/).click();
   await page.locator('[data-layout="plain"]').waitFor();
   const poem=await text.inputValue();
   assert.equal(poem,require("../src/data/editions-2027.json").poem);
   const layouts=["plain","tide","fold","type","margin","manuscript"];
   for(const layout of layouts){
     await page.locator('label:has([value="'+layout+'"])').click();
     await page.locator('[data-layout="'+layout+'"]').waitFor();
     assert.equal(await text.inputValue(),poem);
   }
   await page.locator('label:has([value="tide"])').click();
   await page.evaluate(()=>document.fonts.ready);
   await page.screenshot({path:"private/verse-desk.png"});
   const download=page.waitForEvent("download");
   await page.getByText("Télécharger le brouillon ↓").click();
   const file=await (await download).path();
   const parsed=JSON.parse(fs.readFileSync(file,"utf8"));
   assert.deepEqual(parsed,{format:"rescoe-poeme-v1",text:poem,layout:"tide"});
   await page.reload({waitUntil:"domcontentloaded"});
   await page.locator('main input[type=file]').setInputFiles(file);
   await page.locator('[data-layout=tide]').waitFor();
   assert.equal(await text.inputValue(),poem);
   await page.locator('main input[type=file]').setInputFiles({name:"incorrect.json",mimeType:"application/json",buffer:Buffer.from("{}")});
   await page.getByText(/Fichier refusé/).waitFor();
   assert.equal(await text.inputValue(),poem);
   await text.fill("Une aile de papier\ntraverse le jour");
   await page.locator('[data-layout=tide]').waitFor();
   await page.locator('label:has([value="fold"])').click();
   for(const width of [390,320]){
     await page.setViewportSize({width,height:844});
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
     if(width===390)await page.screenshot({path:"private/verse-mobile.png",fullPage:true});
   }
   await page.locator('label:has([value="plain"])').click();
   assert.equal(await page.locator("[data-layout] svg").count(),0);
   assert.deepEqual(errors,[]);
   console.log("6 layouts, round trip, invalid file, explicit choice, mobile OK");
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,450));process.exitCode=1});
