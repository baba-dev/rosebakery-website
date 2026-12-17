// Gates: first-screen JS ≤ 120 kB gzip, every homepage <img> sized, no remote script/font URLs. Run after `npm run build`.
import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const BUDGET=120*1000;
const LAZY=/(^|\/)(review|cart-ui)\./;
function walk(dir,out=[]){for(const name of readdirSync(dir)){const p=join(dir,name);if(statSync(p).isDirectory())walk(p,out);else out.push(p)}return out}
function closure(dist,entries){
 const seen=new Set();const queue=[...entries];
 while(queue.length){
  const rel=queue.pop();if(seen.has(rel)||LAZY.test(rel))continue;
  const file=join(dist,rel);if(!existsSync(file))continue;
  seen.add(rel);
  const code=readFileSync(file,'utf8');
  for(const m of code.matchAll(/(?:import\(|from\s*|import\s*)["'](\.{1,2}\/[^"']+\.js)["']/g))queue.push(join(dirname(rel),m[1]).replace(/\\/g,'/'));
 }
 return [...seen];
}
export function checkDist(dist){
 const errors=[];
 for(const page of ['index.html','ar/index.html']){
  const file=join(dist,page);if(!existsSync(file)){errors.push(`${page}: missing`);continue}
  const html=readFileSync(file,'utf8');
  const entries=[...html.matchAll(/<script[^>]+src="(\/[^"]+\.js)"/g)].map(m=>m[1].slice(1));
  const files=closure(dist,entries);
  const gz=files.reduce((sum,f)=>sum+gzipSync(readFileSync(join(dist,f)),{level:9}).length,0);
  if(gz>BUDGET)errors.push(`${page}: first-screen JS is ${(gz/1000).toFixed(1)} kB gzip, over the 120 kB budget`);
  for(const tag of html.matchAll(/<img\b[^>]*>/g))if(!/\swidth=/.test(tag[0])||!/\sheight=/.test(tag[0]))errors.push(`${page}: <img> without width and height: ${tag[0].slice(0,100)}`);
  if(/<script[^>]+src="https?:/i.test(html)||/<link[^>]+href="https?:\/\/[^"]*(font|\.css|\.woff)/i.test(html))errors.push(`${page}: remote script or font URL`);
 }
 for(const css of walk(dist).filter(f=>f.endsWith('.css'))){
  if(/url\(\s*["']?https?:/i.test(readFileSync(css,'utf8')))errors.push(`${css}: remote font or asset URL in CSS`);
 }
 return errors;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const errors=checkDist('dist');
 if(errors.length){console.error('Budget gate failed:\n'+errors.map(e=>' - '+e).join('\n'));process.exit(1)}
 console.log('Budget gate passed.');
}
