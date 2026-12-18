import {isSeason} from "@/lib/season";
import dynamic from "next/dynamic";
const Space = dynamic(() => import("@/components/containers/dashboard/Space"));
import { Default } from 'components/layouts/Default';
import { MintArt } from 'components/containers/mint/mintart';
import type { NextPage } from 'next';


const MintArtPage : NextPage = () => {
  return (
    <Default pageName="MintArt">
      <MintArt />
    </Default>
  );
};

export default isSeason() ? function SeasonPage(){return <Space view="Art" />} : MintArtPage;
