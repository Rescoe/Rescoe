import { useEffect, useState } from "react";
const pdf = "/CGU_Rescoe_17032026.pdf";
export default function CGUPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <article className="reading">
      <span className="eyebrow">Association　/　17 mars 2026</span>
      <h1>Conditions Générales d’Utilisation</h1>
      <nav aria-label="Document">
        <a href={pdf} download>
          Télécharger le PDF ↓
        </a>
        <a href={pdf}>Ouvrir le PDF</a>
        <a href="/">Retour à l’accueil</a>
      </nav>
      {ready && <iframe title="Conditions générales d’utilisation (PDF)" src={pdf} />}
    </article>
  );
}
