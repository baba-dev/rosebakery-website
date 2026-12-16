import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
// Later tasks append their files here.
const BRAND_FILES=[
 'src/components/contact/ContactBlock.astro',
 'src/components/contact/WhatsAppFab.astro',
 'src/components/footer/SiteFooter.astro',
 'src/layouts/VisitLayout.astro',
 'src/components/visit/Threshold.astro',
 'src/components/visit/Door.astro',
 'src/components/visit/Reach.astro',
 'src/styles/visit.css',
 'src/experience/choreography/visit.ts',
 'src/experience/choreography/burst.ts',
 'src/experience/fab.ts',
 'src/experience/magnetic.ts',
 'src/components/home/Finale.astro',
 'src/components/home/HomeHeader.astro',
];
const ALLOWED=new Set(['#e9a3a9','#d297a1','#f6c8cb','#f8f5ec','#f2e8cf','#1a1214','#6b5560','#fff','#ffffff']);
const files=()=>{
 for(const f of BRAND_FILES)assert.ok(existsSync(f),'missing brand file '+f);
 const out=BRAND_FILES.map(f=>[f,readFileSync(f,'utf8')]);
 assert.ok(out.length>0,'no brand files scanned');
 return out;
};
test('brand guard: no draft-palette tokens or fonts',()=>{
 for(const [f,src] of files())assert.doesNotMatch(src,/--(forest|green|gold|espresso|flour|cocoa|terracotta)\b|Cormorant|Jost/,f);
});
test('brand guard: every hex colour is in the blush palette',()=>{
 for(const [f,src] of files())for(const hex of src.match(/#[0-9a-fA-F]{3,8}\b/g)??[])assert.ok(ALLOWED.has(hex.toLowerCase()),f+' uses '+hex);
});
test('brand guard: fonts are hard-coded, not inherited from root draft variables',()=>{
 for(const [f,src] of files())assert.doesNotMatch(src,/var\(--font-(display|body)\b/,f+' must hard-code Manrope/Bodoni Moda stacks');
});
