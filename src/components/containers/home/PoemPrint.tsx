import type { Layout } from "@/lib/poemDraft";
import css from "./PoemPrint.module.css";

function Tide() {
  return <svg className={css.drawing} viewBox="0 0 320 256" aria-hidden="true">
    <g fill="none" stroke="currentColor">
      {Array.from({length:36},(_,i)=><circle key={i} cx="160" cy="111" r={23+i*2.35} opacity={.9-i*.022} strokeWidth=".65"/>)}
      <circle cx="160" cy="111" r="20" fill="currentColor"/>
      <path d="M1 165H319V255H1Z" fill="#1c1b18" stroke="none"/>
      {Array.from({length:22},(_,i)=>{
        const x=8+(i*29)%40;
        return <path key={i} d={"M"+x+" "+(165+i*4)+"h"+(320-x*2)} opacity={.6-i*.022} strokeWidth=".75"/>;
      })}
      {Array.from({length:14},(_,i)=><path key={i} d={"M"+(141+i+Math.sin(i*8)*7)+" "+(166+i*5)+"h"+(37-i*2)} strokeWidth="1.7"/>)}
    </g>
    <path d="M11 165h298" stroke="#f05a36" strokeWidth="1.5"/>
  </svg>;
}

function Fold() {
  return <svg className={css.drawing} viewBox="0 0 320 256" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth=".85">
      <path d="M15 228C190 245 90 119 60 167S119 233 180 140" strokeDasharray="4 4"/>
      <path d="M28 105L286 22 161 173 121 130Z" fill="#faf8f2"/>
      <path d="M121 130L116 169 145 151 286 22Z" fill="currentColor"/>
      <path d="M116 169L134 137 286 22" fill="#e33d1a"/>
      <path d="M28 96V62M20 105H4M286 32V202M296 22H313M28 105V202M28 192H286" strokeDasharray="2 3"/>
      <path d="M28 187v10M286 187v10M154 192h8" strokeWidth="2"/>
    </g>
    <circle cx="286" cy="22" r="4" fill="#cb3015"/>
  </svg>;
}

export function PoemPrint({text, full=false, layout: mode="plain"}:{text:string;full?:boolean;layout?:Layout}) {
  if (mode==="plain") return <div className={css.print} data-layout="plain" data-full={full}>
    <div className={css.sheet}><div className={css.verse}>{text}</div></div>
  </div>;
  const count = text.trim().split(/\r?\n/).length;
  const letter = Array.from(text.trim())[0]?.toUpperCase();
  return <div className={css.print} data-layout={mode} data-full={full}>
    <div className={css.sheet}>
      <div className={css.head} aria-hidden="true"><span>RESCOE</span><span>{String(count).padStart(2,"0")} / {count===1?"ligne":"lignes"}</span></div>
      {mode==="tide" && <Tide/>}
      {mode==="fold" && <Fold/>}
      {mode==="type" && <span className={css.letter} aria-hidden="true">{letter}</span>}
      <div className={css.verse}>{text}</div>
      <div className={css.foot} aria-hidden="true"><i/>Poésie</div>
    </div>
  </div>;
}
