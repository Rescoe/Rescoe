import { formatEther } from "ethers";

export type RawTx = {
 hash: string; value: string; block_timestamp: string; block_number?: string;
 from_address: string; to_address?: string; token_address?: string; token_id?: string;
 receipt_status?: string; receipt_gas_used?: string; gas_price?: string;
 receipt_effective_gas_price?: string; transaction_fee?: string;
};

export const dayUTC = (timestamp: string) => new Date(timestamp).toISOString().slice(0,10);
export function uniqueTransfers(rows: RawTx[], account: string) {
 const seen = new Set<string>();
 return rows.filter(tx=>{
   const hash=tx.hash?.toLowerCase();
   if(!hash || seen.has(hash) || !/^\d+$/.test(tx.value) ||
     !Number.isFinite(Date.parse(tx.block_timestamp)) ||
     ![tx.from_address?.toLowerCase(),tx.to_address?.toLowerCase()].includes(account.toLowerCase())) return false;
   seen.add(hash);
   return true;
 });
}
export function movement(tx:RawTx, account:string) {
 const sent=tx.from_address?.toLowerCase()===account.toLowerCase();
 const received=tx.to_address?.toLowerCase()===account.toLowerCase();
 const failed=String(tx.receipt_status)==="0" || tx.receipt_status==="0x0";
 const amount=failed?0n:BigInt(tx.value);
 const gas=tx.receipt_gas_used;
 const price=tx.receipt_effective_gas_price ?? tx.gas_price;
 const fee=sent && !tx.hash.includes("_internal_") && gas && price && /^\d+$/.test(gas) && /^\d+$/.test(price)
   ? BigInt(gas)*BigInt(price) : null;
 const direction=failed || sent===received ? "Neutre" : received ? "Entrant" : "Sortant";
 const comment=failed?"Échec, frais éventuels":sent===received?"Même adresse":tx.token_address?"Transfert de jeton à rapprocher":"Flux ETH à qualifier";
 return {amount,fee,direction,comment} as const;
}

export function totals(rows: {direction:string;amount:bigint}[]) {
 let incoming=0n,outgoing=0n;
 for(const row of rows){
   if(row.direction==="Entrant")incoming+=row.amount;
   if(row.direction==="Sortant")outgoing+=row.amount;
 }
 return {incoming,outgoing,difference:incoming-outgoing};
}

export function csvCell(value:unknown) {
 const text=String(value??"").replace(/[\r\n\t]/g," ");
 return '"' + (/^[\s\u0000-\u001f]*[=+@-]/.test(text)?"'":"") + text.replace(/"/g,'""') + '"';
}
export function activityCsv(rows: {raw:RawTx;direction:string;comment:string;amountEUR:number|null;rate?:number;source?:string;amount:bigint;fee:bigint|null}[]) {
 const header=["Réseau","Date UTC","Bloc","Transaction","Trace","De","Vers","Contrat","Jeton","Sens","Wei","ETH","Gas L2 estimé (wei)","Cours ETH/EUR","EUR estimés","Méthode","Qualification"];
 return [header,...rows.map(({raw:r,direction,amount,fee,amountEUR,rate,comment,source})=>{
   const [hash,trace]=r.hash.split("_internal_");
   return ["Base 8453",new Date(r.block_timestamp).toISOString(),r.block_number,hash,trace,r.from_address,r.to_address,r.token_address,r.token_id,direction,String(amount),formatEther(amount).replace(".",","),fee?.toString(),rate?.toString().replace(".",","),amountEUR?.toFixed(2).replace(".",","),rate?source+" · "+dayUTC(r.block_timestamp):"Cours inconnu",comment];
 })].map(row=>row.map(csvCell).join(";")).join("\r\n");
}
