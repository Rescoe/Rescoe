import { useState, useRef } from "react";
import { PoemPrint } from "./PoemPrint";
import { Draft, Layout, layouts, exportDraft, readDraft } from "@/lib/poemDraft";
import proof from "@/data/editions-2027.json";
import css from "./VerseEditor.module.css";

export default function VerseEditor({draft, change, workshop=false}:{
  draft:Draft; change:(value:Draft)=>void; workshop?:boolean;
}) {
  const {text,layout}=draft;
  const [message,notify]=useState("");
  const input=useRef<HTMLInputElement>(null);
  const revision=useRef(0);

  function update(value:Draft){
    revision.current++;
    notify("");
    change(value);
  }
  async function restore(file:File){
    const id=++revision.current;
    try {
      if(file.size>16384) throw Error();
      const next=readDraft(await file.text());
      if(id!==revision.current) return;
      if(text && !window.confirm("Remplacer le poème en cours par le brouillon choisi ?"))return;
      update(next);
      notify("Texte et composition restaurés.");
    } catch {
      if(id===revision.current)notify("Fichier refusé. Choisissez un brouillon RESCOE Poème v1. Le texte en cours est conservé.");
    }
  }
  function save(){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([exportDraft(draft)], {type:"application/json"}));
    a.download="rescoe-poeme-"+layout+".json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  return <div className={css.desk}>
    <div className={css.tools}>
      <div className={css.line}><label htmlFor="verse-text">Poème</label>
        <span>{text.length} / 1 000</span>
      </div>
      <textarea id="verse-text" required name="text" maxLength={1000} rows={6}
        placeholder="Écrivez ici, en vers ou en prose…" value={text}
        onChange={event=>update({...draft,text:event.currentTarget.value})}/>
      {workshop && !text && <button className={css.sample} type="button" onClick={()=>update({...draft,text:proof.poem})}>Essayer avec « Cercle de sel » ↗</button>}
      <fieldset className={css.choices}>
        <legend>Composition</legend>
        <div>{(Object.keys(layouts) as Layout[]).map((key,i)=>
          <label key={key}>
            <input type="radio" name="verse-layout" value={key} checked={layout===key}
              onChange={()=>update({...draft,layout:key})}/>
            <span aria-hidden="true">0{i}</span>{layouts[key]}
          </label>)}</div>
      </fieldset>
      <div className={css.actions}>
        <button type="button" disabled={!text.trim()} onClick={save}>Télécharger le brouillon ↓</button>
        <button type="button" onClick={()=>input.current?.click()}>Ouvrir un brouillon</button>
        <input hidden ref={input} type="file" accept=".json" aria-label="Brouillon de poésie"
          onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)void restore(file)}} />
      </div>
      {message && <p role="status">{message}</p>}
      <p className={css.note}>Le fichier JSON conserve le texte et le choix de composition sur votre appareil. Téléchargez-le avant de quitter cette page.</p>
      {!workshop && <p className={css.note}>{layout==="plain"
        ? "Le contrat enregistre le texte et crée sa propre image en noir sur blanc."
        : "Cette composition reste dans le brouillon. Pour publier avec le contrat actuel, téléchargez le brouillon puis choisissez « Texte seul »."}</p>}
    </div>
    <aside className={css.proof}>
      <div className={css.line}><span>Épreuve　/　{layouts[layout]}</span><span>4 × 5</span></div>
      <div className={css.paper}>
        {text.trim()?<PoemPrint text={text} layout={layout}/>:<div className={css.blank}>Votre poème apparaîtra ici.</div>}
      </div>
      <small>La grille montre un extrait des textes longs.</small>
      {text.trim() && <details><summary>Lire en entier</summary><div className={css.read}>{text}</div></details>}
    </aside>
  </div>;
}
