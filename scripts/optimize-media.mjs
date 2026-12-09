import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const spec=JSON.parse(readFileSync('media/scene-spec.json','utf8'));
const provenance=JSON.parse(readFileSync('media/generation-records.json','utf8'));
const manifestPath='media/generated/manifest.json';
const scene=spec.scenes.find(s=>s.id===process.argv[2]);
assert.ok(scene,'Specify a known scene ID');
function run(binary,args){const r=spawnSync(binary,args,{encoding:'utf8',maxBuffer:2*1024*1024});if(r.status!==0)throw Error(binary+' failed: '+(r.stderr||r.error?.message||r.status));return r.stdout;}
function probe(path){const r=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name','-of','json',path])).streams[0];assert.ok(r?.width&&r?.height,'Invalid image: '+path);return r;}
const outDir=resolve('public/media/scenes',scene.id);mkdirSync(outDir,{recursive:true});
const masterDir=resolve('media/masters',scene.id);
const output={id:scene.id,status:'generated',decorative:true,alt:'',provenance:{}};
for(const variant of ['desktop','mobile','rtl']){
 const cfg=scene[variant];if(!cfg)continue;
 const master=resolve(masterDir,variant+'.png');assert.ok(existsSync(master),'Missing '+master);
 const src=probe(master);assert.ok(['png','mjpeg','webp'].includes(src.codec_name),'Unsupported master');
 assert.ok(statSync(master).size<25*1024*1024,'Oversized master');
 const key=scene.id+(variant==='desktop'?'':'-'+variant);assert.ok(provenance.tasks[key],'Missing generation record');
 output.provenance[variant]={taskId:provenance.tasks[key],sha256:createHash('sha256').update(readFileSync(master)).digest('hex'),width:src.width,height:src.height};
 const widths=[...new Set([variant==='mobile'?480:960,variant==='mobile'?640:1280,cfg.width])].filter(w=>w<=cfg.width);
 const formats={webp:[],avif:[]};let finalHeight=0,finalWidth=0;
 for(const width of widths){
  const height=Math.round(width*cfg.height/cfg.width/2)*2;
  const scale=Math.max(width/src.width,height/src.height);
  assert.ok(scale<=1.15,'Source too small for requested output: '+key);
  const filter=`scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}:(in_w-out_w)*${cfg.focal[0]/100}:(in_h-out_h)*${cfg.focal[1]/100},setsar=1`;
  const budget=Math.max(35000,Math.floor(cfg.budget*(width/cfg.width)**1.2));
  for(const format of ['webp','avif']){
   const name=variant+'-'+width+'.'+format;const path=resolve(outDir,name);
   let ok=false;
   for(const q of format==='webp'?[83,76,69,62,55,48]:[29,34,39,44,49,54]){
    const args=format==='webp'?['-c:v','libwebp','-quality',String(q),'-compression_level','5']:['-c:v','libaom-av1','-still-picture','1','-crf',String(q),'-b:v','0','-cpu-used','6','-pix_fmt','yuv420p'];
    run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',master,'-frames:v','1','-vf',filter,...args,path]);
    if(statSync(path).size<=budget){ok=true;break;}
   }
   assert.ok(ok,'Cannot meet byte budget: '+name);
   const dimensions=probe(path);assert.equal(dimensions.width,width);assert.equal(dimensions.height,height);
   formats[format].push({src:'/media/scenes/'+scene.id+'/'+name,width,height,bytes:statSync(path).size,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')});
  }
  finalWidth=width;finalHeight=height;
 }
 const w=formats.webp.at(-1),a=formats.avif.at(-1);
 output[variant]={src:w.src,width:finalWidth,height:finalHeight,focalPoint:[50,50],srcset:formats.webp.map(x=>x.src+' '+x.width+'w').join(', '),avifSrcset:formats.avif.map(x=>x.src+' '+x.width+'w').join(', '),variants:formats};
}
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));manifest[scene.id]=output;writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');console.log('Optimized '+scene.id);
