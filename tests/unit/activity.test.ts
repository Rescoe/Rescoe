import {expect,test} from "vitest";
import {totals,dayUTC,uniqueTransfers,movement,activityCsv,csvCell} from "@/lib/activity";
const tx={hash:"a",from_address:"alice",to_address:"bob",value:"1000000000000000001",block_timestamp:"2026-03-05T00:05:00+02:00",gas_price:"3",receipt_gas_used:"21000"};
test("jours UTC distincts, transferts du compte uniquement",()=>{
 expect(dayUTC(tx.block_timestamp)).toBe("2026-03-04");
 expect(new Set([tx.block_timestamp,"2026-04-04"].map(dayUTC)).size).toBe(2);
 expect(uniqueTransfers([tx,tx,{...tx,hash:"b",from_address:"x"}],"alice")).toEqual([tx]);
 expect(movement(tx,"alice").fee).toBe(63000n);
 expect(movement(tx,"bob").fee).toBeNull();
 expect(movement({...tx,receipt_status:"0"},"alice").amount).toBe(0n);
 expect(movement({...tx,to_address:"alice"},"alice").direction).toBe("Neutre");
});
test("CSV exact et sans formules",()=>{
 for(const value of ["=1"," +1","\t@x","-4"]) expect(csvCell(value).startsWith("\"'")).toBe(true);
 const csv=activityCsv([{raw:tx,...movement(tx,"bob"),amountEUR:null}]);
 expect(csv).toContain('"1,000000000000000001"');
 expect(csv).toContain("Cours inconnu");
 expect(csvCell('a;"b')).toBe('"a;""b"');
});
test("totaux en wei sans arrondi, auto-transfert neutre",()=>{
 const r=totals([movement(tx,"bob"),movement({...tx,value:"3"},"alice"),movement({...tx,to_address:"alice"},"alice")]);
 expect(r.difference).toBe(999999999999999998n);
});
