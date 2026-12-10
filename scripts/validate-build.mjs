import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
for(const prefix of ['','ar/'])for(const route of ['','our-story/','the-bakery/','our-craft/','catalogue/','visit/']){const path='dist/'+prefix+route+'index.html';assert.ok(existsSync(path),path);const html=readFileSync(path,'utf8');assert.match(html,/noindex,nofollow/);assert.match(html,prefix?/dir="rtl"/:/dir="ltr"/);assert.doesNotMatch(html,/wa\.me\//);}
for(const path of ['dist/__design-system','dist/__media-review'])assert.ok(!existsSync(path),path);assert.ok(existsSync('dist/robots.txt'));
for(const file of readdirSync('dist',{recursive:true})){const path='dist/'+file;if(statSync(path).isFile())assert.ok(statSync(path).size<25*1024*1024,path);}
for(const prefix of ['','ar/']){const html=readFileSync('dist/'+prefix+'index.html','utf8');for(const scene of ['hero','story','pastry','bakery','ingredients','finale'])assert.ok(html.includes('data-scene="'+scene+'"'),scene);}
const generated=JSON.parse(readFileSync('media/generated/manifest.json','utf8'));for(const prefix of ['','ar/']){const html=readFileSync('dist/'+prefix+'index.html','utf8');assert.equal((html.match(/data-media-status="generated"/g)||[]).length,6);assert.doesNotMatch(html,/\/media\/placeholders\//);assert.doesNotMatch(html.replace(/data-gl-depth="[^"]*"/g,''),/\/media\/(layers|depth|effects|plates|motion)\//);for(const id of Object.keys(generated)){assert.match(html,new RegExp('/media/scenes/'+id+'/'));}assert.match(html,prefix?/\/media\/scenes\/hero\/rtl-/:/\/media\/scenes\/hero\/desktop-/);}

for(const prefix of ['','ar/']){const html=readFileSync('dist/'+prefix+'index.html','utf8');
 assert.equal((html.match(/data-chapter(?=[\s>=])/g)||[]).length,3,'chapters');
 assert.ok(html.includes('id="collection"'));
 assert.equal((html.match(/data-card(?=[\s>=])/g)||[]).length,15,'cards');
 assert.equal((html.match(/data-order-soon(?=[\s>=])/g)||[]).length,15,'order-soon controls');
 assert.doesNotMatch(html,/wa\.me\//);}
assert.ok(!existsSync('dist/media/masters'));assert.ok(!existsSync('dist/media/layer-masters'));
const motion=JSON.parse(readFileSync('media/generated/motion.json','utf8'));const plates=JSON.parse(readFileSync('media/generated/plates.json','utf8'));for(const file of [...Object.values(motion).flatMap(x=>Object.values(x.files)),...Object.values(plates)]){const path='dist'+file.src;assert.ok(existsSync(path),path);assert.equal(statSync(path).size,file.bytes);}
assert.ok(!existsSync('dist/media/plate-masks'));assert.ok(!existsSync('dist/media/clean-plate-candidates'));
console.log('Static route, scene, locale, indexing and asset-size gates passed');

await import('./validate-search.mjs');
