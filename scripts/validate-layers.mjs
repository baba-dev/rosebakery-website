import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const records=JSON.parse(readFileSync('media/layer-generation-records.json','utf8'));
const layers=JSON.parse(readFileSync('media/generated/layers.json','utf8'));
const scenes=JSON.parse(readFileSync('media/generated/manifest.json','utf8'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
if(process.argv.includes('--complete'))assert.deepEqual(Object.keys(layers).sort(),Object.keys(records).sort());
for(const [id,layer] of Object.entries(layers)){
 const record=records[id];assert.ok(record);assert.equal(layer.taskId,record.taskId);assert.equal(layer.scene,record.scene);assert.equal(layer.variant,record.variant);assert.equal(layer.kind,'segmented-alpha');
 const master=scenes[record.scene].provenance[record.variant];assert.equal(layer.sourceTaskId,master.taskId);assert.equal(layer.sourceSha256,master.sha256);assert.equal(layer.masterSha256,hash('media/layer-masters/'+id+'.png'));
 assert.equal(layer.src,'/media/layers/'+record.scene+'/'+id+'.png');const path='public'+layer.src;const png=readFileSync(path);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),layer.width);assert.equal(png.readUInt32BE(20),layer.height);assert.equal(png[25],6,'Expected RGBA PNG');assert.ok(layer.transparentFraction>.05&&layer.opaqueFraction>.001);assert.equal(statSync(path).size,layer.bytes);assert.ok(layer.bytes<1500000);assert.equal(hash(path),layer.sha256);
}
console.log('Validated '+Object.keys(layers).length+' alpha layers');
