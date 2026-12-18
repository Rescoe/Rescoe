import JSZip from "jszip";
const maxSize=8*1024*1024;
type StreamEntry=JSZip.JSZipObject & {internalStream:(type:"uint8array")=>JSZip.JSZipStreamHelper<Uint8Array>};

function bounded(entry:JSZip.JSZipObject,remaining:number){
 return new Promise<Uint8Array>((resolve,reject)=>{
   const stream=(entry as StreamEntry).internalStream("uint8array");
   const parts:Uint8Array[]=[];
   let size=0;
   stream.on("data",chunk=>{
     size+=chunk.length;
     if(size>remaining){stream.pause();reject(Error("Archive décompressée trop volumineuse."));return}
     parts.push(chunk);
   }).on("error",reject).on("end",()=>{
     const result=new Uint8Array(size);
     let offset=0;
     for(const part of parts){result.set(part,offset);offset+=part.length}
     resolve(result);
   }).resume();
 });
}
export async function readProject(input:Uint8Array){
 if(input.length>maxSize)throw Error("ZIP trop volumineux.");
 const entries=Object.values((await JSZip.loadAsync(input)).files);
 if(entries.length>100)throw Error("100 fichiers maximum.");
 const files=new Map<string,Uint8Array>();
 let left=maxSize;
 for(const entry of entries){
   if(entry.dir)continue;
   const path=entry.name;
   if(entry.unsafeOriginalName!==path || path.length>240 || /[\\:\x00-\x1f?#"'<>]/.test(path) ||
      path.split("/").some(part=>!part||part==="."||part===".."))throw Error("Chemin ZIP invalide.");
   const data=await bounded(entry,left);
   left-=data.length;
   files.set(path,data);
 }
 const indexes=[...files.keys()].filter(p=>/(^|\/)index\.html$/.test(p));
 if(indexes.length!==1)throw Error("Un seul index.html est requis.");
 return {files,index:indexes[0]};
}
const mime:Record<string,string>={js:"text/javascript",mjs:"text/javascript",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",css:"text/css",svg:"image/svg+xml",json:"application/json"};
export function previewDocument({files,index}:Awaited<ReturnType<typeof readProject>>){
 const base=index.slice(0,-10);
 const html=new TextDecoder().decode(files.get(index));
 let expanded=0;
 const source=html.replace(/(src|href)\s*=\s*["']([^"']+)["']/gi,(match,attr,raw)=>{
   const path=base+raw.replace(/^\.\//,"");
   const data=files.get(path);
   if(!data)return match;
   expanded+=data.length;
   if(expanded>maxSize*2)throw Error("Trop de ressources liées.");
   let binary="";
   for(let i=0;i<data.length;i+=16384)binary+=String.fromCharCode(...data.slice(i,i+16384));
   return attr+'="data:'+(mime[path.split(".").pop()!]||"application/octet-stream")+';base64,'+btoa(binary)+'"';
 });
 // Never grant same-origin privileges to the archive. The parent accepts only a bounded PNG.
 return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data: blob:; media-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'">
 <script>addEventListener('message',e=>{
   if(e.source!==parent||e.data?.type!=='capture')return;
   const canvas=document.getElementById(e.data.id)||document.querySelector('canvas');
   if(canvas instanceof HTMLCanvasElement)canvas.toBlob(blob=>parent.postMessage({type:'png',blob},'*'),'image/png');
 });</script>`+source;
}
