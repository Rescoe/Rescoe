import { CodeDesk } from "@/components/containers/home/CodeDesk";
import {Default} from "@/components/layouts/Default";
import {isSeason} from "@/lib/season";
import { useEffect, useRef, useState } from "react";
import { verifyPackage } from "@/lib/playground";
import styles from "@/components/containers/home/WorkFeed.module.css";

type Draft = Awaited<ReturnType<typeof verifyPackage>>;
type Receipt = {state:string; chain:number; contract:string; token:string; transaction:string; hash:string; author:string; bytes:number};
const key="rescoe:playground-draft:v1";
const labels:Record<string,string>={draft:"Brouillon",confirmed:"Édition confirmée",submitted:"Proposée à la curation",accepted:"Acceptée en simulation",declined:"Non retenue en simulation"};

export default function Playground(){
 const [draft,setDraft]=useState<Draft>();
 const [receipt,setReceipt]=useState<Receipt>();
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [consent,setConsent]=useState(false);
 const [local,setLocal]=useState(false);
 const lock=useRef(false);
 useEffect(()=>{
   setLocal(location.origin==="http://127.0.0.1:3210");
   try{
    const raw=sessionStorage.getItem(key);
    if(raw)void verifyPackage(raw).then(setDraft).catch(()=>setMessage("Brouillon illisible. Réimportez votre fichier."));
   }catch{}
 },[]);
 async function load(file:File){
   if(lock.current)return;
   setMessage("");setConsent(false);
   try{
     if(file.size>1510000)throw Error();
     const text=await file.text();
     const pack=await verifyPackage(text);
     setDraft(pack);setReceipt(undefined);
     try{sessionStorage.setItem(key,text)}catch{setMessage("Stockage indisponible. Gardez le fichier pour reprendre.")}
   }catch{setMessage("Import refusé. Vérifiez le format Playground v1, les droits et la taille. Le brouillon précédent reste intact.")}
 }
 async function request(action:"status"|"publish"|"submit"){
   if(lock.current||!local||!draft)return;
   lock.current=true;setBusy(true);setMessage("Vérification en cours…");
   try{
     const response=await fetch("http://127.0.0.1:3211/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(draft),credentials:"omit",redirect:"error",signal:AbortSignal.timeout(120000)});
     if(!response.ok)throw Error();
     const result=await response.json();
     setReceipt(result);setMessage(labels[result.state]||"Statut inconnu");
   }catch{setMessage("État non confirmé. Gardez votre brouillon et vérifiez le statut avant de reprendre.");setReceipt(undefined)}
   finally{lock.current=false;setBusy(false)}
 }
 return <Default pageName="Atelier"><section className={styles.feed}>
   <div className="eyebrow">RESCOE　/　Playground</div>
   <h1>Atelier <em>génératif</em></h1>
   <nav><a href="/">Découvrir</a><a href="/mint/mintart">Art</a><a href="/atelier-poesie">Composer un poème</a><a href="/mint/poesie">Publier un poème</a><a href="/mint/art-generatif">Autres créations</a><a href="/u/dashboard">Mon espace</a></nav>

   <CodeDesk onPackage={load}/>
   <div className="import-sheet"><div><h2>De l’atelier à l’édition</h2>
   <p>Importez un paquet Playground v1 exporté depuis cet atelier ou depuis Néo-RESCOE. Vous pourrez vérifier son aperçu et ses crédits.</p>
   </div><label>Paquet Playground v1 (1,5 Mo maximum) <input disabled={busy} type="file" accept=".json" onChange={e=>{const file=e.target.files?.[0];if(file)void load(file);e.target.value=""}} /></label></div>
   {draft && <section>
     <h2 style={{fontSize:"2rem",marginTop:24}}>{draft.work.title}</h2>
     <img src={draft.work.preview} width="320" alt="Aperçu fourni par l’atelier" />
     <p>{draft.work.credits} · {draft.work.license} · 1 édition · seed {draft.work.seed}</p>
     <p>{draft.work.dependency}</p>
     <details><summary>Vérifier les données à publier</summary><p>SHA-256 {draft.sha256}</p><p>{draft.work.params}</p><pre style={{whiteSpace:"pre-wrap"}}>{draft.work.code}</pre></details>
     <p>Les crédits sont déclaratifs. Une publication réelle rendrait ces données publiques et persistantes et entraînerait des frais réseau. Retirez toute donnée privée. La publication ne donne aucune place en galerie officielle.</p>
     {local ? <>
       <p>Simulation locale uniquement · réseau 31337 · 0 ETH réel · sans mise en vente · effacée à l’arrêt du laboratoire. Le premier stockage du moteur représente environ 57 millions d’unités de gas simulées.</p>
       <button disabled={busy} onClick={()=>request("status")}>Vérifier le statut</button>
       {receipt?.state==="draft" && <div>
         <p>Archive de {receipt.bytes} octets. <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} /> Je confirme les crédits et les droits pour cette simulation.</label></p>
         <button disabled={!consent||busy} onClick={()=>request("publish")}>Publier une édition locale</button>
       </div>}
       {receipt?.transaction && <p>Réseau {receipt.chain} · contrat {receipt.contract} · jeton {receipt.token} · transaction {receipt.transaction} · fichier {receipt.hash} · compte d’essai {receipt.author}</p>}
       {receipt?.state==="confirmed" && <div><button disabled={busy} onClick={()=>request("submit")}>Proposer à la curation en simulation</button></div>}
     </> : <p>Le fichier reste sur cet appareil. {isSeason()&&<a href="/mint/art-generatif">Publier avec une adhésion payée →</a>}</p>}
   </section>}
   <p role="status">{message}</p>
 </section></Default>
}
