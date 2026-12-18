import {useRescoeData} from "./useRescoeData"
import {WorkFeed} from "./WorkFeed"
import {useMemo} from "react"
export default function Practice({kind}:{kind:"Art"|"Poesie"|"Generative"}){
 const {collectionsWithNfts,isLoading,failed,refetch}=useRescoeData()
 const [images,poems]=useMemo(()=>{
   const matches=collectionsWithNfts.filter(c=>c.collectionType===kind)
   return [matches.flatMap(c=>c.nfts),matches.flatMap(c=>c.haikus)] as const
 },[collectionsWithNfts,kind])
 return <WorkFeed genre={{Art:"Art visuel",Poesie:"Poésie",Generative:"Art génératif"}[kind]} loading={isLoading} failed={failed} retry={refetch} nfts={images} poems={poems}/>
}
