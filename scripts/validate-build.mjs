import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
for(const prefix of ['','ar/'])for(const route of ['','our-story/','the-bakery/','our-craft/','catalogue/','visit/']){const path='dist/'+prefix+route+'index.html';assert.ok(existsSync(path),path);const html=readFileSync(path,'utf8');assert.match(html,/noindex,nofollow/);assert.match(html,prefix?/dir="rtl"/:/dir="ltr"/);assert.doesNotMatch(html,/wa\.me\/\d+\?text=/);}
for(const path of ['dist/__design-system','dist/__media-review'])assert.ok(!existsSync(path),path);assert.ok(existsSync('dist/robots.txt'));
for(const file of readdirSync('dist',{recursive:true})){const path='dist/'+file;if(statSync(path).isFile())assert.ok(statSync(path).size<25*1024*1024,path);}
for(const prefix of ['','ar/']){const html=readFileSync('dist/'+prefix+'index.html','utf8');for(const scene of ['hero','story','pastry','bakery','ingredients','finale'])assert.ok(html.includes('data-scene="'+scene+'"'),scene);}
const generated=JSON.parse(readFileSync('media/generated/manifest.json','utf8'));for(const prefix of ['','ar/']){const html=readFileSync('dist/'+prefix+'index.html','utf8');assert.equal((html.match(/data-media-status="generated"/g)||[]).length,6);assert.doesNotMatch(html,/\/media\/placeholders\//);assert.doesNotMatch(html.replace(/data-gl-depth="[^"]*"/g,''),/\/media\/(layers|depth|effects|plates|motion)\//);for(const id of Object.keys(generated)){assert.match(html,new RegExp('/media/scenes/'+id+'/'));}assert.match(html,prefix?/\/media\/scenes\/hero\/rtl-/:/\/media\/scenes\/hero\/desktop-/);}

for(const prefix of ['','ar/']){const html=readFileSync('dist/'+prefix+'index.html','utf8');
 assert.equal((html.match(/data-chapter(?=[\s>=])/g)||[]).length,3,'chapters');
 assert.ok(html.includes('id="collection"'));
 assert.equal((html.match(/data-card(?=[\s>=])/g)||[]).length,15,'cards');
 assert.equal((html.match(/data-order-soon(?=[\s>=])/g)||[]).length,15,'order-soon controls');
 assert.doesNotMatch(html,/wa\.me\/\d+\?text=/);}
for(const prefix of ['','ar/']){const visit=readFileSync('dist/'+prefix+'visit/index.html','utf8');
 for(const needle of ['data-experience-page="visit"','data-gl-host','https://maps.app.goo.gl/68tLZ38sqnpH6KcC7','https://maps.app.goo.gl/qeSipxcCkojDv9ck6','destination=23.5865625,58.4226875','destination=23.6113274,58.4948924','https://wa.me/96871718871"','mailto:sales@rosebakery.co','https://www.instagram.com/rosebakery.om','https://www.facebook.com/rosebakery.om',prefix?'href="/ar/#collection"':'href="/#collection"',prefix?'href="/visit/"':'href="/ar/visit/"'])assert.ok(visit.includes(needle),prefix+'visit '+needle);
 assert.doesNotMatch(visit,/\/media\/placeholders\//);
 for(const shot of ['arrival','arrival-portrait','al-khuwair','al-qurm','coffee','coffee-portrait']){
  const path='/media/visit/'+shot+'.webp';
  assert.ok(visit.includes(path)&&existsSync('dist'+path),prefix+'visit missing '+path);
 }
 assert.equal((visit.match(/data-door=/g)||[]).length,2,prefix+'visit doors');
 assert.equal((visit.match(/data-branch=/g)||[]).length,2,prefix+'visit branch doors');
 assert.equal((visit.match(/data-threshold(?=[\s>=])/g)||[]).length,1,prefix+'visit threshold');
 assert.equal((visit.match(/data-reach(?=[\s>=])/g)||[]).length,1,prefix+'visit reach');
 const home=readFileSync('dist/'+prefix+'index.html','utf8');assert.ok(home.includes('maps.app.goo.gl/68tLZ38sqnpH6KcC7')||home.includes('destination=23.5865625'),'finale branch link');assert.doesNotMatch(home,/Address to come|العنوان قريبًا/);}
for(const prefix of ['','ar/'])for(const route of ['','visit/','catalogue/'])assert.ok(readFileSync('dist/'+prefix+route+'index.html','utf8').includes('class="wa-fab"'),prefix+route+' floating WhatsApp button');
assert.ok(!existsSync('dist/media/masters'));assert.ok(!existsSync('dist/media/layer-masters'));
const motion=JSON.parse(readFileSync('media/generated/motion.json','utf8'));const plates=JSON.parse(readFileSync('media/generated/plates.json','utf8'));for(const file of [...Object.values(motion).flatMap(x=>Object.values(x.files)),...Object.values(plates)]){const path='dist'+file.src;assert.ok(existsSync(path),path);assert.equal(statSync(path).size,file.bytes);}
assert.ok(!existsSync('dist/media/plate-masks'));assert.ok(!existsSync('dist/media/clean-plate-candidates'));
console.log('Static route, scene, locale, indexing and asset-size gates passed');

await import('./validate-search.mjs');
