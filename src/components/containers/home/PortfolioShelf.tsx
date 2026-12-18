import { useEffect, useState } from "react";
import type { Nft, Haiku } from "./useRescoeData";
import { editions } from "@/lib/editions";
import { isSeason } from "@/lib/season";

type Piece={url:string;image?:string;poem?:string;title:string};
export function pieces(nfts:Nft[],haikus:Haiku[]):Piece[] {
  const visual=nfts.map(n=>({url:"/oeuvresId/"+n.content.mintContractAddress+"/"+n.content.tokenId,image:n.image,title:n.name||"Œuvre "+n.content.tokenId}));
  const poetry=haikus.map(p=>({url:"/poemsId/"+p.mintContractAddress+"/"+p.uniqueIdAssociated,poem:p.poemText[6]??p.poemText.join("\n"),title:"Poème "+p.uniqueIdAssociated}));
  return Array.from({length:Math.max(visual.length,poetry.length)},(_,i)=>[visual[i],poetry[i]]).flat().filter(Boolean).map(piece=>{
    const edition=isSeason() && editions.find(e=>piece.url.toLowerCase().endsWith("/"+e.address.toLowerCase()+"/"+e.token));
    return edition?{...piece,url:"/editions#"+edition.slug,title:edition.title}:piece;
  });
}
export function PortfolioShelf({items,title,rotate=false}:{items:Piece[];title:string;rotate?:boolean}){
  const [offset,setOffset]=useState(0),[paused,pause]=useState(false),[hover,hold]=useState(false),[motion,allow]=useState(false);
  useEffect(()=>{const q=window.matchMedia("(prefers-reduced-motion: reduce)");const update=()=>allow(!q.matches);update();q.addEventListener("change",update);return ()=>q.removeEventListener("change",update)},[]);
  useEffect(()=>{
    if(!rotate||!motion||paused||hover||items.length<2)return;
    const t=setInterval(()=>{if(!document.hidden)setOffset(n=>n+1)},12000);return ()=>clearInterval(t)
  },[rotate,motion,paused,hover,items.length]);
  if(!items.length)return null;
  const i=offset%items.length,p=items[i];
  const move=(d:number)=>{pause(true);setOffset((i+d+items.length)%items.length)};
  return <section className="portfolio-shelf" aria-label={title} onMouseEnter={()=>hold(true)} onMouseLeave={()=>hold(false)} onFocusCapture={()=>pause(true)}>
    <div className="folio-media"><a href={p.url} aria-label={"Ouvrir "+p.title}>{p.image?<img src={p.image} alt={p.title} loading="lazy"/>:<blockquote>{p.poem||"Aperçu indisponible"}</blockquote>}</a></div>
    <div className="folio-caption"><div><small>{title}</small><h3><a href={p.url}>{p.title} ↗</a></h3></div>
    {items.length>1&&<div className="folio-controls"><span>{i+1} / {items.length}</span><button aria-label={"Précédent · "+title} onClick={()=>move(-1)}>←</button><button aria-label={"Suivant · "+title} onClick={()=>move(1)}>→</button>{rotate&&motion&&<button onMouseDown={e=>e.preventDefault()} onClick={()=>pause(!paused)}>{paused?"Défiler":"Pause"}</button>}</div>}</div>
  </section>;
}
