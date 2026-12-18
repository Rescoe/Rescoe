import {Directory} from "@/components/containers/dashboard/Community"
import {isSeason} from "@/lib/season"
import {useRouter} from "next/router"
import { Default } from 'components/layouts/Default';
import { Adherent } from 'components/containers/association/Adherents';

const AdherentsPage = () => {
  const router=useRouter()
  return (
    <Default pageName="Liste d'adhérents">
      {isSeason()&&router.query.cartes!=="1"?<Directory/>:<Adherent />}
    </Default>
  );
};

export default AdherentsPage;
