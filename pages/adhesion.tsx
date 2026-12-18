import { Default } from 'components/layouts/Default';
import { Adhesion } from 'components/containers/home';
import type { NextPage } from 'next';

// Parcours unique d'adhésion : choix du rôle, de l'insecte, puis un seul paiement.
// Il n'est plus redirigé vers /saison (qui ne proposait que des insectes de test fictifs).
const AdhesionPage: NextPage = () => {
  return (
    <Default pageName="Adhésion">
      <Adhesion />
    </Default>
  );
};

export default AdhesionPage;
