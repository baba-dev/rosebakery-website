import {readFileSync,statSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const load=p=>JSON.parse(readFileSync(p,'utf8'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const photos=load('media/generated/manifest.json'),depth=load('media/generated/depth.json'),motion=load('media/generated/motion.json');
const spec=load('media/scene-spec.json');
const expected=Object.keys(depth).sort();
if(process.argv.includes('--complete'))assert.deepEqual(Object.keys(motion).sort(),expected);
for(const [id,m] of Object.entries(motion)){
 assert.ok(expected.includes(id));assert.equal(id,m.scene+'-'+m.variant);assert.equal(m.kind,'procedural-photo-motion');
 const s=photos[m.scene][m.variant],d=depth[id];
 assert.equal(m.source,s.src);assert.equal(m.sourceSha256,hash('public'+s.src));assert.equal(m.depthSha256,hash('public'+d.src));
 assert.equal(m.duration,spec.scenes.find(x=>x.id===m.scene).duration);assert.equal(m.fps,24);assert.equal(m.audio,false);assert.equal(m.autoplay,false);
 assert.equal(m.width,Math.floor(Math.min(m.variant==='mobile'?640:960,s.width)/2)*2);assert.equal(m.height,2*Math.floor((m.width*s.height+s.width)/(2*s.width)));
 assert.deepEqual(Object.keys(m.files).sort(),['mp4','webm']);
 for(const [ext,f] of Object.entries(m.files)){
  assert.equal(f.src,'/media/motion/'+m.scene+'/'+m.variant+'.'+ext);
  const p='public'+f.src;assert.ok(existsSync(p));assert.equal(statSync(p).size,f.bytes);assert.ok(f.bytes>0&&f.bytes<=(m.variant==='mobile'?2000000:4000000));assert.equal(hash(p),f.sha256);
  assert.equal(f.codec,ext==='mp4'?'h264':'vp9');
  const h=readFileSync(p).subarray(0,12);
  assert.equal(ext==='mp4'?h.subarray(4,8).toString():h.subarray(0,4).toString('hex'),ext==='mp4'?'ftyp':'1a45dfa3');
 }
}
console.log('Validated '+Object.keys(motion).length+' procedural photo-motion loops');
