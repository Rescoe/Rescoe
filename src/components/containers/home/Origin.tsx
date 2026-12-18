import { useRef, useState } from "react";
import styles from "./Origin.module.css";

const studies = ["32_po-100", "32_po-205", "32_po-369", "31_po-4", "31_po-91", "32_po-186"];
const image = (index: number) => "/visuels/origine/huile-v" + studies[index] + ".webp";

export function Origin() {
  const [index, setIndex] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const move = (delta: number) => setIndex(i => (i + delta + studies.length) % studies.length);
  const study = studies[index].split("-")[1];
  const picture = <img width={1500} height={1000} src={image(index)} alt={"Pylônes et lignes électriques dans un paysage rural, étude nº " + study + " de Roubzi"} />;
  const controls = (
    <figcaption className={styles.caption}>
      <span>Étude nº {study}　/　Pylônes</span>
      <span aria-live="polite" aria-atomic="true">{String(index+1).padStart(2,"0")}　/　06</span>
      <button type="button" aria-label="Étude précédente" onClick={()=>move(-1)}>←</button>
      <button type="button" aria-label="Étude suivante" onClick={()=>move(1)}>→</button>
    </figcaption>
  );
  return <section className={styles.hero} aria-labelledby="origin-title" onKeyDown={e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
      e.preventDefault();
      move(e.key==="ArrowLeft" ? -1 : 1);
    }
  }}>
    <div>
      <div className={styles.label}>Dans l’atelier de Roubzi</div>
      <h1 id="origin-title">La ligne<br/>après <em>le soleil</em></h1>
      <p className={styles.by}>Pylônes, six études</p>
      <p>Un même réseau de câbles traverse les champs. D’une image à l’autre, la lumière change de saison.</p>
      <button type="button" className={styles.link} onClick={()=>viewer.current?.showModal()}>Feuilleter la série <span aria-hidden>↗</span></button>
    </div>
    <figure>
      <div className={styles.paper}><button type="button" aria-label="Agrandir l’étude" onClick={()=>viewer.current?.showModal()}>{picture}</button></div>
      {controls}
    </figure>
    <dialog aria-label="Pylônes, six études de Roubzi" ref={viewer} onClick={e=>{if(e.target===viewer.current)viewer.current.close()}}>
      <button type="button" className={styles.close} onClick={()=>viewer.current?.close()}>Fermer ×</button>
      <figure>{picture}{controls}</figure>
    </dialog>
  </section>;
}
