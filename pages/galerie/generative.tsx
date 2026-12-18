import {isSeason} from "@/lib/season";
import Practice from "@/components/containers/home/Practice";
import { Default } from 'components/layouts/Default';
import { GenerativeArt } from 'components/containers/galerie/generative';

const ERC721ART = () => {
  return (
    <Default pageName="Generative Art Collection">
      {isSeason()?<><Practice kind="Generative"/><details className="collection-index"><summary>Parcourir les collections</summary><GenerativeArt /></details></>:<GenerativeArt />}
    </Default>
  );
};

export default ERC721ART;
