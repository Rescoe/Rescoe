// Review-only contact sheet using captured local screens. No deployed content.
const {chromium}=require("playwright-core");
const fs=require("node:fs");
(async()=>{
 const b=await chromium.launch({channel:"chrome",headless:true});
 try {
   const p=await b.newPage({viewport:{width:1540,height:840}});
   let figures="";
   for(const [name,title] of [["association-adherent-390","Les membres"],["private-artist-mobile","Mon espace"],["playground-390","Atelier"],["private-dark","Collection"]]){
     const src=fs.readFileSync("private/paper-"+name+".png","base64");
     figures+='<figure><figcaption>'+title+'</figcaption><img src="data:image/png;base64,'+src+'"></figure>';
   }
   await p.setContent('<style>body{display:flex;gap:22px;margin:0;padding:0 30px 32px;background:#dedcd6;color:#201f1d}figure{margin:0;flex:1;min-width:0}img{display:block;width:100%}figcaption{font:26px/72px Georgia}</style>'+figures);
   await p.screenshot({path:"private/paper-interiors.png",fullPage:true});
 }finally{await b.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
