// Browser test against the local site. Exports an example without a wallet.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const origin="http://127.0.0.1:3238";
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try {
 const p=await browser.newPage({viewport:{width:1360,height:940}});
 p.setDefaultTimeout(20000);
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.goto(origin+"/playground",{waitUntil:"domcontentloaded"});
 await p.getByText("Lancer le dessin",{exact:true}).click();
 await p.getByText("Croquis dessiné.",{exact:true}).waitFor();
 await p.getByText("Exporter pour RESCOE",{exact:true}).click();
 await p.getByLabel("Crédits",{exact:true}).fill("Recette locale");
 await p.getByLabel("Je dispose des droits sur ce croquis.").check();
 const download=p.waitForEvent("download");
 await p.getByText("Télécharger le paquet JSON").click();
 assert.equal((await download).suggestedFilename(),"croquis-rescoe.json");
 await p.getByText("Paquet vérifié et téléchargé.").waitFor();
 await p.locator(".code-desk").screenshot({path:"private/editor-desk.png"});
 const input=p.locator("#sketch");
 await input.fill("function setup( {");
 await p.getByText("Lancer le dessin",{exact:true}).click();
 await p.waitForFunction(()=>{const s=document.querySelector(".code-desk [role=status]").textContent;return s && !s.includes("Préparation") && !s.includes("dessiné")});
 await p.goto(origin,{waitUntil:"domcontentloaded"});
 const room=p.locator(".room-grid section").first();
 await room.waitFor();
 const link=room.locator("h3 a"),before=await link.getAttribute("href");
 await room.getByRole("button",{name:/Suivant/}).click();
 assert.notEqual(await link.getAttribute("href"),before);
 await p.locator(".room-grid").screenshot({path:"private/editor-selection.png"});
 for(const theme of ["light","dark"]){
   if(theme==="dark")await p.getByRole("button",{name:"Mode sombre"}).first().click();
   for(const width of [1360,390,320]){
     await p.setViewportSize({width,height:860});
     await p.evaluate(()=>window.scrollTo(0,0));
     await p.waitForTimeout(150);
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
     const low=await p.evaluate(()=>{
       const lum=(rgb)=>{const a=rgb.match(/[.\d]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
       return [...document.querySelectorAll("main h1,main h2,main h3,main p,main small,main blockquote,main figcaption span")].filter(el=>el.getClientRects().length).filter(el=>{
         let parent=el,bg;while(parent){bg=getComputedStyle(parent).backgroundColor;if(bg!=="rgba(0, 0, 0, 0)")break;parent=parent.parentElement}
         if(!parent)return false;
         const a=lum(getComputedStyle(el).color),b=lum(bg);
         return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5;
       }).map(el=>el.textContent.slice(0,40));
     });
     assert.deepEqual(low,[],theme+" "+width);
     if(width===1360)await p.screenshot({path:"private/editor-home-"+theme+".png"});
   }
 }
 assert.deepEqual(errors,[]);
 console.log("Dessin, export, import vérifié, erreur de syntaxe, rotation et thèmes OK.");
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,450));process.exitCode=1});
