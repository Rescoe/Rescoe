import Head from 'next/head';
import { useState, useEffect } from 'react';
import { Origin } from './Origin';
import { WorkFeed } from './WorkFeed';
import { PortfolioShelf, pieces } from './PortfolioShelf';
import { useRescoeData } from './useRescoeData';
import { isSeason } from '@/lib/season';

export default function Home(){
  const {collectionsWithNfts, allNfts, allHaikus, isLoading, failed, refetch}=useRescoeData();
  const [members,setMembers]=useState<{name?:string;address:string}[]>([]);
  useEffect(()=>{
    const cancel=new AbortController();
    fetch("/api/data/members",{signal:cancel.signal}).then(r=>r.ok?r.json():null).then(data=>{
      if(Array.isArray(data?.lastFour))setMembers(data.lastFour.filter((m:{address:string})=>/^0x[0-9a-f]{40}$/i.test(m.address)));
    }).catch(()=>{});
    return ()=>cancel.abort();
  },[]);
  return <><Head>
        <title>RESCOE — Art numérique, poésie et blockchain solidaire</title>
        <meta
          name="description"
          content="RESCOE : réseau expérimental pour artistes, poètes et codeurs. Créez, exposez et partagez vos œuvres NFT et haïkus on-chain. Adhérez à l'association."
        />
        <meta name="keywords" content="art numérique, poésie blockchain, NFT art, haïkus on-chain, réseau artistique solidaire, RESCOE" />
        <meta property="og:title" content="RESCOE — Art, Poésie & Blockchain Solidaire" />
        <meta property="og:description" content="Rejoignez le réseau RESCOE pour créer des œuvres numériques préservées sur blockchain. Ateliers, expositions, communauté ouverte." />
        <meta property="og:image" content="/visuels/origine/huile-v32_po-100.webp" />
        <meta property="og:url" content="https://rescoe.fr" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href="https://rescoe.fr/" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'RESCOE',
            description: 'Réseau Expérimental Solidaire de Crypto Œuvres Émergentes',
            url: 'https://rescoe.fr',
          })}
        </script>
      </Head>
    <Origin/>
    <div className="home-index">
      <section className="home-room" aria-label="Explorer les œuvres">
        <header><h2>En regard</h2><a href="/galerie/art">Parcourir la galerie ↗</a></header>
        <div className="room-grid">
          <PortfolioShelf title="Art visuel & génératif" items={pieces(allNfts,[])} rotate/>
          <PortfolioShelf title="Poésie" items={pieces([],allHaikus)} rotate/>
        </div>
        {!allNfts.length&&!allHaikus.length&&<p>{isLoading?"Les œuvres se chargent…":failed?"Le catalogue est momentanément indisponible.":"La sélection est vide."}</p>}
      </section>
      <section className="home-tools"><div><small>Accès libre</small><h2>À l’atelier</h2></div>
        <a href="/playground"><span>Code génératif</span><strong>Dessiner avec le code ↗</strong></a>
        <a href="/atelier-poesie"><span>Poésie</span><strong>Composer une page ↗</strong></a>
      </section>
      <WorkFeed nfts={allNfts} poems={allHaikus} loading={isLoading} failed={failed} retry={refetch}/>
      {collectionsWithNfts.some(c=>c.nfts.length||c.haikus.length)&&<section className="home-room"><header><h2>Les collections</h2></header>
        <div className="collection-shelves">{collectionsWithNfts.map(c=><PortfolioShelf key={c.id} title={c.name} items={pieces(c.nfts,c.haikus)}/>)}</div>
      </section>}
      <section className="home-community"><div><h2>Le réseau</h2><p>Artistes, poètes et créateurs de RESCOE.</p><a href="/residents">Les résidents ↗</a>　<a href="/association/adherent">Tous les membres ↗</a></div>
      <div>{members.length>0&&<><small>Dernières adhésions</small>{members.map(m=><a className="member-line" key={m.address} href={"/u/"+m.address}>{m.name||m.address.slice(0,8)} ↗</a>)}</>}
      <a href={isSeason()?"/saison":"/adhesion"}>Adhérer à RESCOE ↗</a>　<a href="/association/rescoe">L’association ↗</a></div></section>
    </div></>;
}
