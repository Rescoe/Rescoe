import { useEffect, useRef, useState } from "react";
import { verifyPackage } from "@/lib/playground";

const starter = `function setup() {
  createCanvas(600, 450);
  background(250, 246, 238);
  noFill();
  stroke(46, 43, 39);
  // Changez le nombre de lignes ou leur inclinaison.
  for (let i = 0; i < 54; i++) {
    bezier(35, 40 + i * 6, 210, 410, 380, 15, 565, 80 + i * 4);
  }
  noStroke();
  fill(184, 61, 38);
  circle(430, 98, 54);
  noLoop();
}`;
const base = "/visuels/origine/code/";
const key = "rescoe:croquis:p5:v1";
const b64 = (bytes: Uint8Array) => btoa(Array.from(bytes, b=>String.fromCharCode(b)).join(""));
async function asset(name:string) {
  const response=await fetch(base+name);
  if(!response.ok) throw Error("Le moteur de dessin est indisponible.");
  return response;
}
async function loadEngine(){
  const [binary,render,editor]=await Promise.all([asset("engine.bin").then(r=>r.blob()),asset("render.txt").then(r=>r.text()),asset("editor.txt").then(r=>r.text())]);
  const engine=await new Response(binary.stream().pipeThrough(new DecompressionStream("gzip"))).text();
  return {engine,render,editor,compressed:b64(new Uint8Array(await binary.arrayBuffer()))};
}
export function CodeDesk({onPackage}:{onPackage:(file:File)=>Promise<void>}) {
  const [code,setCode]=useState(starter),[title,name]=useState("Étude de lignes"),[credits,credit]=useState(""),[license,terms]=useState("Tous droits réservés");
  const [consent,agree]=useState(false),[html,frame]=useState(""),[image,capture]=useState(""),[status,say]=useState(""),[ready,init]=useState(false);
  const iframe=useRef<HTMLIFrameElement>(null),assets=useRef<Awaited<ReturnType<typeof loadEngine>>>();
  const run=useRef({id:"",code:""});
  useEffect(()=>{
    try {const saved=localStorage.getItem(key);if(saved!==null)setCode(saved)}catch{}
    init(true);
    function receive(event:MessageEvent){
      const m=event.data;
      if(event.source!==iframe.current?.contentWindow || event.origin!=="null" || !m || m.runId!==run.current.id || m.protocol!=="rescoe-atelier" || m.version!==2)return;
      if(m.type==="ready")iframe.current?.contentWindow?.postMessage({protocol:m.protocol,version:2,runId:m.runId,type:"run",files:[{path:"sketch.js",kind:"code",code:run.current.code}],seed:"rescoe",params:"{}"},"*");
      if(m.type==="error"){say(String(m.message).slice(0,500));capture("")}
      if(m.type==="capture" && typeof m.image==="string" && m.image.length<600000 && m.image.startsWith("data:image/png;base64,")){capture(m.image);say("Croquis dessiné.")}
    }
    window.addEventListener("message",receive);
    return ()=>window.removeEventListener("message",receive);
  },[]);
  useEffect(()=>{if(ready)try{localStorage.setItem(key,code)}catch{}},[code,ready]);
  async function draw(){
    const id=crypto.randomUUID();run.current={id,code};capture("");say("Préparation du dessin…");
    try{
      const data=assets.current??await loadEngine();assets.current=data;
      if(run.current.id!==id)return;
      const script=(source:string)=>"<script>"+source.replace(/<\/script/gi,"<\\/script")+"</script>";
      frame('<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\' \'unsafe-eval\';style-src \'unsafe-inline\';img-src data: blob:;form-action \'none\';base-uri \'none\'"><meta name="run" content="'+id+'"><meta name="rescoe-parents" content="'+JSON.stringify([location.origin]).replace(/"/g,"&quot;")+'"><style>body{margin:0;height:100vh;display:grid;place-items:center;overflow:hidden}canvas{display:block}</style><body>'+[data.engine,data.render,data.editor].map(script).join(""));
    }catch{say("Impossible de charger le moteur. Relancez le dessin.")}
  }
  async function prepare(){
    if(!assets.current||!consent||!image||run.current.code!==code)return;
    try{
      const work={version:"rescoe.playground/1",title:title.trim(),credits:credits.trim(),license:license.trim(),code,seed:"rescoe",params:"{}",preview:image,engine:assets.current.compressed,runtime:b64(new TextEncoder().encode(assets.current.render)),dependency:"p5.js 1.11.13 — Processing Foundation et contributeurs — LGPL-2.1",engineEncoding:"gzip+base64",runtimeVersion:1,editions:1,consent:true};
      const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(work)));
      const json=JSON.stringify({work,sha256:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("")});
      await verifyPackage(json);
      const file=new File([json],"croquis-rescoe.json",{type:"application/json"});
      await onPackage(file);
      const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);say("Paquet vérifié et téléchargé.");
    }catch{say("Export impossible. Vérifiez le titre, les crédits, la licence et la taille du croquis.")}
  }
  return <section className="code-desk"><div><h2>Écrire un croquis</h2><p>Modifiez les lignes de JavaScript, puis lancez le dessin. Le code est conservé dans ce navigateur.</p>
    <label htmlFor="sketch">sketch.js · p5.js</label><textarea id="sketch" spellCheck={false} maxLength={100000} value={code} onChange={e=>{setCode(e.target.value);capture("");agree(false)}}/>
    <button type="button" onClick={draw}>Lancer le dessin</button>
    {html && <button type="button" onClick={()=>{run.current.id="";frame("");capture("");say("Dessin arrêté.")}}>Arrêter</button>}</div>
    <div><h2>Épreuve</h2>{html?<iframe ref={iframe} title="Croquis en cours" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={html}/>:<p className="empty-proof">Le dessin apparaîtra ici.</p>}<p role="status">{status}</p>
    <details><summary>Exporter pour RESCOE</summary>{[["Titre",title,name],["Crédits",credits,credit],["Licence",license,terms]].map(([label,value,set])=><label key={String(label)}>{String(label)}<input value={String(value)} onChange={e=>{(set as (v:string)=>void)(e.target.value);agree(false)}}/></label>)}
    <label><input type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/> Je dispose des droits sur ce croquis.</label><button disabled={!image||run.current.code!==code||!consent||!credits.trim()||!title.trim()||!license.trim()} onClick={prepare}>Télécharger le paquet JSON</button></details></div>
  </section>;
}
