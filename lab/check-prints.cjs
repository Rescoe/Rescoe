// Alternative verse layouts in an isolated browser. No publication.
const {chromium}=require('playwright-core');
const assert=require("node:assert/strict");
const origin='http://127.0.0.1:3236';
const poems=[
 "Éclats de voix",
 "La mer a laissé\nsur la table de la nuit\nun cercle de sel",
 "Il reste dans la cour\nla craie de nos marelles\net le bruit de tes pas",
 "Une aile de papier\ntraverse le jour",
 "Tout en haut de la rue\nje cherche encore\nla fenêtre ouverte\nle store cassé\net sur le fil\nta chemise",
 "Derrière les volets"
];
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
 const p=await browser.newPage({viewport:{width:1110,height:840},serviceWorkers:"block"});
 const collection={id:'preview',collectionType:'Poesie',haikus:poems.map((text,i)=>({uniqueIdAssociated:String(i+1),mintContractAddress:"0x"+"1".repeat(40),poemText:[text]}))};
 await p.route("**/*",route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin)return route.abort();
   if(url.pathname==="/api/data/collections")return route.fulfill({json:{collections:[collection]}});
   return route.continue();
 });
 await p.goto(origin+"/galerie/poesie",{waitUntil:'domcontentloaded'});
 await p.locator("[data-layout=type]").first().waitFor();
 await p.evaluate(()=>document.fonts.ready);
 const plates=p.locator("[data-layout]");
 assert.equal(await plates.count(),6);
 const html=await plates.evaluateAll(nodes=>nodes.map(node=>node.outerHTML).join(""));
 await p.evaluate(html=>{
   document.body.innerHTML='<main style="background:#e2e0db;padding:25px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px"><header style="grid-column:1/-1;color:#1c1b18;font:500 15px monospace;letter-spacing:1px;padding:4px 0 16px">RESCOE　/　ÉTUDES TYPOGRAPHIQUES　　·　　ESSAIS LOCAUX</header>'+html+'</main>';
 },html);
 await p.screenshot({path:"private/paper-studies.png",fullPage:true});
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,210));process.exitCode=1});