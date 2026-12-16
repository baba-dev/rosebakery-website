import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const origin='https://rosebakery.co';
const slugs=['','our-story/','the-bakery/','our-craft/','catalogue/','visit/'];
for(const locale of ['en','ar'])for(const slug of slugs){
 const prefix=locale==='ar'?'ar/':'';
 const path='dist/'+prefix+slug+'index.html';
 const html=readFileSync(path,'utf8');
 const url=origin+'/'+prefix+slug;
 const en=origin+'/'+slug;
 const ar=origin+'/ar/'+slug;
 for(const expected of [
  'rel="canonical" href="'+url+'"',
  'hreflang="en" href="'+en+'"',
  'hreflang="ar" href="'+ar+'"',
  'hreflang="x-default" href="'+en+'"',
  'name="robots" content="noindex,nofollow"',
  'property="og:url" content="'+url+'"',
  'property="og:image" content="'+origin+'/social-card.png"',
  'name="twitter:card" content="summary_large_image"',
  'href="/favicon.png"',
  'href="/apple-touch-icon.png"'
 ])assert.ok(html.includes(expected),path+': '+expected);
 assert.doesNotMatch(html,/data-share-chip|data-native-share|data-copy-share/);
 assert.equal((html.match(/<title>/g)||[]).length,1,path);
 assert.equal((html.match(/name="description"/g)||[]).length,1,path);
 const ld=html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
 assert.ok(ld,path);
 const graph=JSON.parse(ld[1])['@graph'];
 assert.deepEqual(graph.map(x=>x['@type']),['Organization','WebSite','WebPage']);
 assert.equal(graph[2].url,url);
 assert.equal(graph[2].inLanguage,locale);
 assert.doesNotMatch(ld[1],/"(?:aggregateRating|review|price|address|openingHours)"/);
 const org=graph[0];
 assert.deepEqual(org.sameAs,['https://www.instagram.com/rosebakery.om','https://www.facebook.com/rosebakery.om'],path);
 assert.equal(org.contactPoint.email,'sales@rosebakery.co',path);
 assert.equal(org.contactPoint.telephone,'+96871718871',path);
}
for(const [file,w,h] of [['favicon.png',96,96],['apple-touch-icon.png',180,180],['social-card.png',1200,630]]){
 const png=readFileSync('dist/'+file);
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a',file);
 assert.equal(png.readUInt32BE(16),w,file);
 assert.equal(png.readUInt32BE(20),h,file);
 assert.ok(png.length<1024*1024,file);
}
const robots=readFileSync('dist/robots.txt','utf8');
assert.match(robots,/Disallow: \//);
assert.doesNotMatch(robots,/^Sitemap:/mi);
assert.match(readFileSync('dist/_headers','utf8'),/X-Robots-Tag: noindex, nofollow/);
assert.doesNotMatch(readFileSync('dist/sitemap.xml','utf8'),/<loc>/);
assert.match(readFileSync('dist/llms.txt','utf8'),/in preparation/);
console.log('Search metadata, brand assets, draft indexing safeguards and absence of share UI passed');
