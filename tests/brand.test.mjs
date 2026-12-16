import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
// Later tasks append their files here.
const BRAND_FILES=[
 'src/components/contact/ContactBlock.astro',
 'src/components/contact/WhatsAppFab.astro',
 'src/components/footer/SiteFooter.astro',
];
const ALLOWED=new Set(['#e9a3a9','#d297a1','#f6c8cb','#f8f5ec','#f2e8cf','#1a1214','#6b5560','#fff','#ffffff']);
const files=()=>BRAND_FILES.filter(existsSync).map(f=>[f,readFileSync(f,'utf8')]);
test('brand guard: no draft-palette tokens or fonts',()=>{
 for(const [f,src] of files())assert.doesNotMatch(src,/--(forest|green|gold|espresso|flour|cocoa|terracotta)\b|Cormorant|Jost/,f);
});
test('brand guard: every hex colour is in the blush palette',()=>{
 for(const [f,src] of files())for(const hex of src.match(/#[0-9a-fA-F]{3,8}\b/g)??[])assert.ok(ALLOWED.has(hex.toLowerCase()),f+' uses '+hex);
});
