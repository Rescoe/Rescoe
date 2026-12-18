import {isSeason} from "@/lib/season";
import dynamic from "next/dynamic";
const Space = dynamic(() => import("@/components/containers/dashboard/Space"));
import React from 'react';
import { Default } from 'components/layouts/Default';
import DashBoard from 'components/containers/dashboard/DashBoard';

const DashboardPage = () => {
  return (
    <Default pageName="Dashboard">
      <DashBoard />
    </Default>
  );
};

export default isSeason() ? function SeasonPage(){return <Space view="dashboard" />} : DashboardPage;
