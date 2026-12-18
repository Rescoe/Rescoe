const links = {
  adhesion: "/adhesion",
  faq: "/association/faq",
  CGUs: "/cgu",
  instagram: "https://www.instagram.com/r_e_s_c_o_e/",
  bluesky: "https://bsky.app/profile/rescoe.bsky.social",
  github: "https://github.com/Rescoe/Rescoe",
};


import {isSeason} from "@/lib/season"
export default function Footer(){
 return <footer className="site-end">
 <div><div><a className="wordmark" href="/">RESCOE</a><p>Association loi 1901 · France · Depuis 2018</p></div>
 <nav aria-label="Explorer"><a href="/u/dashboard">Mon espace</a><a href="/galerie/art">Art visuel</a><a href="/galerie/poesie">Poésie</a><a href="/galerie/generative">Art génératif</a><a href="/playground">Atelier</a><a href="/projets/projets">Projets</a></nav>
 <nav aria-label="Association"><a href="/association/rescoe">L’association</a><a href="/association/adherent">Les adhérents</a><a href={isSeason()?"/saison":links.adhesion}>Adhérer</a><a href="/association/contact">Contact</a><a href="/association/formations">Formations</a></nav>
 <nav aria-label="Informations"><a href={links.faq}>FAQ</a><a href={links.CGUs}>Conditions d’utilisation</a><a href={links.instagram}>Instagram ↗</a><a href={links.bluesky}>Bluesky ↗</a><a href={links.github}>GitHub ↗</a></nav>
 </div>
 </footer>
}
