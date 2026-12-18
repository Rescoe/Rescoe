import {isSeason} from "@/lib/season";
import dynamic from "next/dynamic";
const Space = dynamic(() => import("@/components/containers/dashboard/Space"));
import React from 'react';
import { Default } from 'components/layouts/Default';
import CreateCollection from 'components/containers/dashboard/CreateCollection';

const CreateCollectionPage = () => {
  return (
    <Default pageName="Nouvelle Collection">
      <CreateCollection />
    </Default>
  );
};

export default isSeason() ? function SeasonPage(){return <Space view="create" />} : CreateCollectionPage;
