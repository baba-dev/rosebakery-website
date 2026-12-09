import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const load=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const plates=load('media/generated/plates.json'),photos=load('media/generated/manifest.json'),layers=load('media/generated/layers.json');
const expected={'hero-desktop':['croissant'],'hero-rtl':['croissant-rtl'],'pastry-desktop':['blossoms','danish']};
assert.deepEqual(Object.keys(plates).sort(),Object.keys(expected).sort());
const png=(path,w,h,color)=>{const b=readFileSync(path);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);assert.equal(b[24],8);assert.equal(b[25],color)};
for(const [id,p] of Object.entries(plates)){
 assert.equal(id,p.scene+'-'+p.variant);assert.equal(p.kind,'model-inpainted-clean-plate');assert.equal(p.status,'reviewed-subject-free');
 assert.equal(p.model,'edgetools/lama');assert.equal(p.revision,'d3f22ee032d32d9a68ac06dd3da40aba1f831f1d');assert.equal(p.modelSha256,'1faef5301d78db7dda502fe59966957ec4b79dd64e16f03ed96913c7a4eb68d6');
 assert.deepEqual(Object.keys(p.layerHashes).sort(),expected[id]);
 const source=photos[p.scene][p.variant];assert.equal(p.source,source.src);assert.equal(p.sourceSha256,sha('public'+source.src));
 for(const [name,hash] of Object.entries(p.layerHashes)){assert.equal(hash,layers[name].sha256);assert.equal(p.width,layers[name].width);assert.equal(p.height,layers[name].height)}
 assert.ok(p.maskFraction>.01&&p.maskFraction<.72);
 assert.equal(p.src,'/media/plates/'+p.scene+'/'+p.variant+'.png');assert.equal(p.mask,'media/plate-masks/'+id+'.png');
 const path='public'+p.src;png(path,p.width,p.height,2);png(p.mask,p.width,p.height,0);
 assert.equal(sha(path),p.plateSha256);assert.equal(sha(p.mask),p.maskSha256);assert.equal(statSync(path).size,p.bytes);assert.ok(p.bytes<1000000);
}
console.log('Validated three source-aligned reviewed subject-free plates');
