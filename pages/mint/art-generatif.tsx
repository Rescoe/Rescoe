import {isSeason} from "@/lib/season";
import dynamic from "next/dynamic";
const Space = dynamic(() => import("@/components/containers/dashboard/Space"));
import { Default } from 'components/layouts/Default';
import { ArtGeneratif } from 'components/containers/mint/art-gen';

const ArtGeneratifPage = () => {
  return (
    <Default pageName="Art Generatif">
      <ArtGeneratif />
    </Default>
  );
};

export default isSeason() ? function SeasonPage(){return <Space view="Generative" />} : ArtGeneratifPage;
