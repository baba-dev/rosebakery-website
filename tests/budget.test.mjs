import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {checkDist} from '../scripts/validate-budget.mjs';
function fixture({jsBytes=1000,img='<img src="/a.webp" width="10" height="10" alt="">',head=''}={}){
 const dir=mkdtempSync(join(tmpdir(),'dist-'));mkdirSync(join(dir,'_astro'));mkdirSync(join(dir,'ar'));
 const js=randomBytes(jsBytes).toString('base64');
 writeFileSync(join(dir,'_astro/entry.abc.js'),`console.log("${js}")`);
 const html=`<!doctype html><html><head>${head}<script type="module" src="/_astro/entry.abc.js"></script></head><body>${img}</body></html>`;
 writeFileSync(join(dir,'index.html'),html);writeFileSync(join(dir,'ar/index.html'),html);
 return dir;
}
test('a clean dist passes',()=>assert.deepEqual(checkDist(fixture()),[]));
test('first-screen JS over 120 kB gzip fails',()=>{
 const errors=checkDist(fixture({jsBytes:200000}));
 assert.ok(errors.some(e=>/120/.test(e)),errors.join('\n'));
});
test('lazy review chunk is excluded from the first-screen budget',()=>{
 const dir=fixture();
 writeFileSync(join(dir,'_astro/review.zzz.js'),randomBytes(300000).toString('base64'));
 writeFileSync(join(dir,'_astro/entry.abc.js'),'import("./review.zzz.js");console.log(1)');
 assert.deepEqual(checkDist(dir),[]);
});
test('an img without width and height fails',()=>{
 const errors=checkDist(fixture({img:'<img src="/a.webp" alt="">'}));
 assert.ok(errors.some(e=>/width/.test(e)),errors.join('\n'));
});
test('remote script or font URLs fail',()=>{
 const errors=checkDist(fixture({head:'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X"><script src="https://cdn.example.com/x.js"></script>'}));
 assert.ok(errors.some(e=>/remote/i.test(e)),errors.join('\n'));
});
test('lazy cart-ui chunk is excluded from the first-screen budget',()=>{
 const dir=fixture();
 writeFileSync(join(dir,'_astro/cart-ui.zzz.js'),randomBytes(300000).toString('base64'));
 writeFileSync(join(dir,'_astro/entry.abc.js'),'import("./cart-ui.zzz.js");console.log(1)');
 assert.deepEqual(checkDist(dir),[]);
});
