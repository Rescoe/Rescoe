// Bundle the same edition engine and loop guards as the original atelier.
const fs=require("node:fs"), path=require("node:path"), zlib=require("node:zlib");
const input=path.resolve(__dirname,"../../Neo-Rescoe/sandbox-site/public");
const output=path.resolve(__dirname,"../public/visuels/origine/code");
fs.mkdirSync(output,{recursive:true});
const engine=fs.readFileSync(path.join(input,"lib/p5/1.11.13/p5.min.js"));
fs.writeFileSync(path.join(output,"engine.bin"),zlib.gzipSync(engine,{level:9}));
fs.copyFileSync(path.join(input,"rescoe-render.js"),path.join(output,"render.txt"));
fs.copyFileSync(path.resolve(input,"../../node_modules/p5/license.txt"),path.join(output,"license.txt"));
const bundle=require("esbuild").buildSync({entryPoints:[path.join(input,"runtime.js")],bundle:true,format:"iife",write:false}).outputFiles[0].text;
fs.writeFileSync(path.join(output,"editor.txt"),bundle.replace('new URLSearchParams(location.search).get("run")','document.querySelector(\'meta[name="run"]\').content'));
