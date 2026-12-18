import { useState } from "react";
import { Default } from "@/components/layouts/Default";
import VerseEditor from "@/components/containers/home/VerseEditor";
import { initialDraft } from "@/lib/poemDraft";

export default function PoetryDesk(){
  const [draft,setDraft]=useState(initialDraft);
  return <Default pageName="Atelier de poésie">
    <div className="poetry-desk">
      <div className="eyebrow">RESCOE　/　Atelier libre</div>
      <h1>Composer <em>un poème</em></h1>
      <nav aria-label="Atelier"><a href="/playground">Code</a><a href="/atelier-poesie" aria-current="page">Poésie</a><a href="/galerie/poesie">Lire les poèmes ↗</a></nav>
      <VerseEditor workshop draft={draft} change={setDraft}/>
      <footer>
        <h2>De l’essai à l’édition</h2>
        <p>Vous pouvez écrire ici sans compte. Pour publier, ouvrez votre brouillon dans une collection de poésie avec une adhésion active. Le contrat actuel ne conserve que le texte et son rendu standard.</p>
        <a href="/mint/poesie">Accéder à la publication ↗</a>
      </footer>
    </div>
  </Default>;
}
