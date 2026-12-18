import JSZip from "jszip";
import {expect,test} from "vitest";
import {readProject,previewDocument} from "@/lib/legacyZip";
const zip=(name:string,content:string)=>new JSZip().file("index.html",'<script src="sketch.js"></script>').file(name,content).generateAsync({type:"uint8array",compression:"DEFLATE"});
test("refuse chemins normalisés et taille décompressée excessive",async()=>{
 await expect(readProject(await zip("../test.js","x"))).rejects.toThrow("Chemin");
 await expect(readProject(await zip("test.js","a".repeat(8388609)))).rejects.toThrow("volumineuse");
});
test("aperçu autonome et politique réseau restrictive",async()=>{
 const html=previewDocument(await readProject(await zip("sketch.js","void 0")));
 expect(html).toContain("default-src 'none'");
 expect(html).toContain("data:text/javascript;base64,");
});
