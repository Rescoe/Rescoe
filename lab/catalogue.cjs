const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {id,keccak256,ZeroAddress}=require('ethers')
const entries=require('../src/data/nft_metadata_clean.json')
const profiles=require('../src/data/gif_profiles_smart_colors.json')
const byKey=new Map(Object.values(profiles.families).flat().map(x=>[x.filename.slice(0,-4),x]))
const levels=[0,1,2,3].map(n=>Object.keys(entries).filter(k=>Number(entries[k].level)===n))
function select(owner,token,level,reroll=0){
 const candidates=levels[level]
 assert(candidates&&level>0)
 const seed=owner.toLowerCase().trim()+'::t'+token+'::l'+level+'::r'+reroll+'::evolve'
 let s=0
 for(const c of seed)s=(s*31+c.charCodeAt(0))>>>0
 return candidates[Math.floor(((s*1664525+1013904223)>>>0)/4294967296*candidates.length)]
}
function attrs(k,d){
 const parts=d.attributes.filter(x=>x.trait_type!=='Niveau').map(x=>({trait_type:x.trait_type,value:x.value}))
 const push=(trait_type,value)=>parts.push({trait_type,value})
 push('Famille',d.family_name);push('Sprite',k);push('Insect name',d.display_name)
 if(d.total_in_family!=null)push('TotalFamille',d.total_in_family)
 const p=byKey.get(k)
 if(p){
 const colors=p.dominant_colors.hex.filter(h=>h.toLowerCase()!=='#000000')
 for(let i=0;i<5;i++)push('Couleur'+(i+1),colors[i]||'#000000')
 const m=p.metrics
 for(const [name,n] of Object.entries({Teinte:p.hsv.mean[0],Saturation:m.saturation*100,'Luminosité':m.brightness*100,Colorful:m.colorfulness*100,Contraste:m.contrast,Nettete:m.sharpness,Entropie:m.entropy}))push(name,Math.round(n*10)/10)
 push('Frames',p.frame_count);push('Pixels',p.total_pixels_analyzed.toLocaleString('fr-FR'));push('TailleBytes',(p.gif_info.size_bytes/1024).toFixed(1)+'KB')
 }
 return parts.map(a=>JSON.stringify(a)).join(',')
}
function item(k){
 assert(Object.hasOwn(entries,k))
 const d=entries[k],rel=d.image.replaceAll('\\','/')
 assert(rel.startsWith('lvl'+d.level+'/')&&!rel.includes('..')&&rel.endsWith('.gif'))
 const raw=fs.readFileSync(path.resolve(__dirname,'../public/insects',rel))
 assert(/^GIF8[79]a$/.test(raw.toString('ascii',0,6))&&raw.at(-1)===59)
 const uri='data:image/gif;base64,'+raw.toString('base64')
 const hash=id(uri)
 assert(d.display_name&&d.family_name&&uri.length<=350000)
 return {k,level:d.level,raw,rel,uri,hash,args:[k,d.display_name,d.family_name],meta:[attrs(k,d),d.lore||'']}
}
async function ensure(k,storage,files,send){
 const v=item(k)
 if(!await storage.isInsectRegistered(k)){
 if(!await storage.hasImage(v.hash)){
 const bytes=Buffer.from(v.uri),parts=[]
 if(!await files.exists(v.hash)){
 for(let i=0;i<bytes.length;i+=24000){
 const b=bytes.subarray(i,i+24000),h=keccak256(b)
 if(await files.chunkPointer(h)===ZeroAddress)await send('chunk-'+h,files,'writeChunk',[b])
 parts.push(h)
 }
 await send('file-'+v.hash,files,'createFile',[parts])
 }
 await send('attach-'+v.hash,storage,'attachGIF',[v.hash])
 }
 await send('register-'+k,storage,'registerInsect',[...v.args,v.hash,...v.meta])
 }
 assert.equal(await storage.getInsectImageHash(id(k)),v.hash)
 assert.equal(id(await storage.getInsectImage(id(k))),v.hash)
 assert.deepEqual(Array.from(await storage.getInsectIdentity(id(k))),v.args)
 assert.equal(await storage.getInsectLore(id(k)),v.meta[1])
 assert.equal(await storage.getInsectAttrs(id(k)),v.meta[0])
 return v
}
function compile(){
 const source='CatalogueStorage.sol'
 const input={language:'Solidity',sources:{[source]:{content:fs.readFileSync(source,'utf8')}},settings:{optimizer:{enabled:true,runs:1},viaIR:true,evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}}
 const out=JSON.parse(require('solc').compile(JSON.stringify(input),{import:p=>({contents:fs.readFileSync(require.resolve(p),'utf8')})}))
 if(!out.contracts)throw Error(out.errors.map(e=>e.formattedMessage).join('\n'))
 const a=out.contracts[source].CatalogueStorage
 assert(a.evm.deployedBytecode.object.length<=49152)
 fs.writeFileSync('build-season/catalogue-artifact',JSON.stringify(a))
 return a
}
if(require.main===module){
 const hashes=new Set();let bytes=0,largest='',size=0,chunks=0
 for(const k of Object.keys(entries)){
 const v=item(k);hashes.add(v.hash);bytes+=v.raw.length;chunks+=Math.ceil(v.uri.length/24000)
 if(v.raw.length>size){largest=k;size=v.raw.length}
 }
 console.log(levels.map(a=>a.length),hashes.size,bytes,largest,size,chunks)
 console.log('compiled',compile().evm.deployedBytecode.object.length/2)
}
module.exports={item,select,ensure,compile,levels,entries}
