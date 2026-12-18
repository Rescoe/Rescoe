import {PublicProfile as Member} from "@/components/containers/dashboard/Community"
import {isSeason} from "@/lib/season"
import { Default } from 'components/layouts/Default';
import PublicProfile from 'components/containers/dashboard/[address]';

const UserProfilePage = () => {
  return (
    <Default pageName="profil-public">
      <PublicProfile />
    </Default>
  );
};

export default isSeason()?Member:UserProfilePage;
