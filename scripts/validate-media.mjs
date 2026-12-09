import { readFileSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const manifest=JSON.parse(readFileSync('media/generated/manifest.json','utf8'));
const spec=JSON.parse(readFileSync('media/scene-spec.json','utf8'));
const requireAll=process.argv.includes('--complete');
const records=JSON.parse(readFileSync('media/generation-records.json','utf8'));
const expected=spec.scenes.map(s=>s.id).sort();
assert.ok(Object.keys(manifest).every(id=>expected.includes(id)),'Unknown scene in manifest');
if(requireAll)assert.deepEqual(Object.keys(manifest).sort(),expected);
for(const scene of spec.scenes){
 const entry=manifest[scene.id];if(!entry){assert.ok(!requireAll,'Missing generated scene '+scene.id);continue;}
 assert.equal(entry.status,'generated');assert.equal(entry.id,scene.id);
 for(const variant of ['desktop','mobile','rtl']){
  if(!scene[variant])continue;
  const item=entry[variant],cfg=scene[variant];assert.ok(item,'Missing '+scene.id+'/'+variant);
  assert.deepEqual(item.focalPoint,[50,50]);assert.equal(item.width,cfg.width);assert.equal(item.height,cfg.height);assert.equal(entry.provenance[variant].taskId,records.tasks[scene.id+(variant==='desktop'?'':'-'+variant)]);
  const master='media/masters/'+scene.id+'/'+variant+'.png';assert.ok(existsSync(master),master);assert.equal(createHash('sha256').update(readFileSync(master)).digest('hex'),entry.provenance[variant].sha256);
  for(const fmt of ['webp','avif']){
   const entries=item.variants[fmt];assert.ok(entries.length>=2);
   assert.equal(item[fmt==='webp'?'srcset':'avifSrcset'],entries.map(f=>f.src+' '+f.width+'w').join(', '));
   if(fmt==='webp')assert.equal(item.src,entries.at(-1).src);
   let prev=0;
   for(const file of entries){assert.ok(file.src.startsWith('/media/scenes/'+scene.id+'/')&&file.src.endsWith('.'+fmt)&&!file.src.includes('..'));assert.ok(file.width>prev);assert.equal(file.height,Math.round(file.width*cfg.height/cfg.width/2)*2);assert.equal(file.src,'/media/scenes/'+scene.id+'/'+variant+'-'+file.width+'.'+fmt);prev=file.width;const path='public'+file.src;assert.ok(existsSync(path),path);assert.equal(statSync(path).size,file.bytes);assert.ok(file.bytes<=cfg.budget,path+' over budget');assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),file.sha256);}
   assert.equal(prev,cfg.width);
  }
 }
}
console.log('Media integrity verified for '+Object.keys(manifest).length+' generated scenes');
