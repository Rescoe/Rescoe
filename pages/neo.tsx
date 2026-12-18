import { Default } from "@/components/layouts/Default";
import Link from "next/link";

export default function Neo() {
  return <Default pageName="Néo-RESCOE">
    <article className="reading">
      <div className="eyebrow">La galerie de l’association</div>
      <h1 className="journal-title">Néo-RESCOE</h1>
      <p>La galerie officielle présente les œuvres proposées aux administrateurs et retenues pour un accrochage. Chaque sélection est indépendante des publications et des achats sur RESCOE.</p>
      <nav><Link href="/association/contact">Contacter l’équipe de la galerie ↗</Link><Link href="/galerie/art">Découvrir les œuvres du réseau</Link></nav>
    </article>
  </Default>;
}
