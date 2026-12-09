import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
for(const prefix of ['','ar/'])for(const route of ['','our-story/','the-bakery/','our-craft/','catalogue/','visit/']){const path='dist/'+prefix+route+'index.html';assert.ok(existsSync(path),path);const html=readFileSync(path,'utf8');assert.match(html,/noindex,nofollow/);assert.match(html,prefix?/dir="rtl"/:/dir="ltr"/);assert.doesNotMatch(html,/wa\.me\//);}
for(const path of ['dist/__design-system','dist/robots.txt'])assert.equal(existsSync(path),!path.includes('__design-system'));
for(const file of readdirSync('dist',{recursive:true})){const path='dist/'+file;if(statSync(path).isFile())assert.ok(statSync(path).size<25*1024*1024,path);}
for(const prefix of ['','ar/']){const html=readFileSync('dist/'+prefix+'index.html','utf8');for(const scene of ['hero','story','pastry','bakery','ingredients','finale'])assert.ok(html.includes('data-scene="'+scene+'"'),scene);}
console.log('Static route, scene, locale, indexing and asset-size gates passed');
