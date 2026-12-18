// Local visual regression checks. No injected wallet.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const origin="http://127.0.0.1:3236";
const paths=["/","/galerie/poesie","/galerie/art","/galerie/generative","/editions","/association/adherent","/association/rescoe","/association/contact","/association/faq","/association/formations","/projets/projets","/actus","/residents","/cgu","/neo","/playground","/saison","/u/dashboard","/u/createCollection","/u/admin","/mint/poesie","/mint/mintart","/mint/art-generatif"];
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true});
 const issues=[];
 try {
  const page=await browser.newPage({serviceWorkers:"block"});
  page.setDefaultTimeout(18000);
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
  page.on("pageerror",err=>issues.push([page.url(),err.message.slice(0,100)]));
  for (const path of paths){
   await page.setViewportSize({width:1320,height:890});
   const resp=await page.goto(origin+path,{waitUntil:"domcontentloaded"});
   if(resp.status()!==200){issues.push([path,resp.status()]);continue}
   await page.locator("main").first().waitFor();
   if(path==="/galerie/poesie")await page.locator("[data-layout=fold]").first().waitFor();
   if(path==="/association/adherent")await page.locator(".person").first().waitFor();
   await page.evaluate(()=>document.fonts.ready);
   for(const width of [1320,390,320]){
    await page.setViewportSize({width,height:width===1320?890:844});
    await page.waitForTimeout(140);
    const bad=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    if(bad>0)issues.push([path,width,bad]);
    if(width!==320)await page.screenshot({path:"private/paper-"+(path.slice(1).replaceAll("/","-")||"index")+"-"+width+".png"});
   }
   console.log(path);
  }
  console.log("issues",JSON.stringify(issues));
  assert.equal(issues.length,0);
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,350));process.exitCode=1});
