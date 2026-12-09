import { readFileSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const manifest=JSON.parse(readFileSync('media/generated/manifest.json','utf8'));
const spec=JSON.parse(readFileSync('media/scene-spec.json','utf8'));
const requireAll=process.argv.includes('--complete');
for(const scene of spec.scenes){
 const entry=manifest[scene.id];if(!entry){assert.ok(!requireAll,'Missing generated scene '+scene.id);continue;}
 assert.equal(entry.status,'generated');assert.equal(entry.id,scene.id);
 for(const variant of ['desktop','mobile','rtl']){
  if(!scene[variant])continue;
  const item=entry[variant],cfg=scene[variant];assert.ok(item,'Missing '+scene.id+'/'+variant);
  const master='media/masters/'+scene.id+'/'+variant+'.png';assert.ok(existsSync(master),master);assert.equal(createHash('sha256').update(readFileSync(master)).digest('hex'),entry.provenance[variant].sha256);
  for(const fmt of ['webp','avif']){
   const entries=item.variants[fmt];assert.ok(entries.length>=2);
   let prev=0;
   for(const file of entries){assert.ok(file.src.startsWith('/media/scenes/'+scene.id+'/')&&file.src.endsWith('.'+fmt)&&!file.src.includes('..'));assert.ok(file.width>prev);prev=file.width;const path='public'+file.src;assert.ok(existsSync(path),path);assert.equal(statSync(path).size,file.bytes);assert.ok(file.bytes<=cfg.budget,path+' over budget');assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),file.sha256);}
   assert.equal(prev,cfg.width);
  }
 }
}
console.log('Media integrity verified for '+Object.keys(manifest).length+' generated scenes');
