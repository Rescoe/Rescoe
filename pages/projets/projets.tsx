import { Default } from "components/layouts/Default";
import { isSeason } from "@/lib/season";
import Projets from "components/containers/projets/Projets";

const ProjetPage = () => {
  return (
    <Default pageName="Projets">
      <h1 className="journal-title">Projets</h1>
      {isSeason() && (
        <section className="reading">
          <h2 className="eyebrow">Estuaire　/　Série de test</h2>
          <p>Une image, un poème et une œuvre générative autour du mouvement de l’eau.</p>
          <a href="/editions">Découvrir les trois éditions →</a>
        </section>
      )}
      {process.env.NEXT_PUBLIC_CHANNEL_EXPOS_ID ? (
        <Projets channelId={process.env.NEXT_PUBLIC_CHANNEL_EXPOS_ID} limit={20} />
      ) : (
        !isSeason() && <p>Le calendrier des projets est indisponible.</p>
      )}
    </Default>
  );
};

export default ProjetPage;
