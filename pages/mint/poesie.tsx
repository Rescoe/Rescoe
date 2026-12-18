import {isSeason} from "@/lib/season";
import dynamic from "next/dynamic";
const Space = dynamic(() => import("@/components/containers/dashboard/Space"));
import { Default } from 'components/layouts/Default';
import { Poesie } from 'components/containers/mint/poesie';
import type { NextPage } from 'next';


const PoesiePage : NextPage = () => {
  return (
    <Default pageName="Poesie">
      <Poesie />
    </Default>
  );
};

export default isSeason() ? function SeasonPage(){return <Space view="Poesie" />} : PoesiePage;
