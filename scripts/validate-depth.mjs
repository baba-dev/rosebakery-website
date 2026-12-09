import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const scenes=JSON.parse(readFileSync('media/generated/manifest.json','utf8'));
const depth=JSON.parse(readFileSync('media/generated/depth.json','utf8'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const expected=Object.entries(scenes).flatMap(([scene,entry])=>['desktop','mobile','rtl'].filter(v=>entry[v]).map(v=>scene+'-'+v));
if(process.argv.includes('--complete'))assert.deepEqual(Object.keys(depth).sort(),expected.sort());
for(const [id,d] of Object.entries(depth)){
 assert.ok(expected.includes(id));assert.equal(id,d.scene+'-'+d.variant);assert.equal(d.kind,'estimated-relative-inverse-depth');
 assert.equal(d.model,'depth-anything/Depth-Anything-V2-Small-hf');assert.equal(d.revision,'b4769fd619394250528294b658587285526fab1c');assert.equal(d.license,'Apache-2.0');
 const source=scenes[d.scene][d.variant];assert.equal(d.source,source.src);assert.equal(d.sourceSha256,hash('public'+source.src));
 const width=Math.min(768,source.width);assert.equal(d.width,width);assert.equal(d.height,Math.round(width*source.height/source.width));
 assert.equal(d.src,'/media/depth/'+d.scene+'/'+d.variant+'.png');const path='public'+d.src;const png=readFileSync(path);
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),d.width);assert.equal(png.readUInt32BE(20),d.height);assert.equal(png[24],8);assert.equal(png[25],0);
 assert.ok(d.levels>=32&&d.levels<=256);assert.equal(statSync(path).size,d.bytes);assert.ok(d.bytes<=350000);assert.equal(hash(path),d.sha256);
}
console.log('Validated '+Object.keys(depth).length+' source-bound relative-depth textures');
