import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, statSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const records=JSON.parse(readFileSync('media/layer-generation-records.json','utf8'));
const spec=JSON.parse(readFileSync('media/scene-spec.json','utf8'));
const scenes=JSON.parse(readFileSync('media/generated/manifest.json','utf8'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
function run(cmd,args,binary=false){const result=spawnSync(cmd,args,{maxBuffer:32*1024*1024,encoding:binary?null:'utf8'});assert.equal(result.status,0,String(result.stderr));return result.stdout;}
const probe=p=>JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,pix_fmt','-of','json',p])).streams[0];
const layers={};
for(const [id,record] of Object.entries(records)){
 const source='media/layer-masters/'+id+'.png';
 const master=scenes[record.scene].provenance[record.variant];
 const cfg=spec.scenes.find(s=>s.id===record.scene)[record.variant];
 const dimensions=probe(source);
 assert.equal(dimensions.width,master.width);assert.equal(dimensions.height,master.height);
 const width=Math.min(960,cfg.width),height=Math.round(width*cfg.height/cfg.width/2)*2;
 const filter=`scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}:(in_w-out_w)*${cfg.focal[0]/100}:(in_h-out_h)*${cfg.focal[1]/100},setsar=1,format=rgba`;
 const rgba=run('ffmpeg',['-v','error','-i',source,'-vf',filter,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','-'],true);
 assert.equal(rgba.length,width*height*4);
 let clear=0,solid=0;for(let i=3;i<rgba.length;i+=4){if(rgba[i]<=5)clear++;if(rgba[i]>=250)solid++;}
 const pixels=width*height;assert.ok(clear/pixels>.05&&solid/pixels>.001,id+' invalid alpha coverage');
 const dir='public/media/layers/'+record.scene;mkdirSync(dir,{recursive:true});
 const target=dir+'/'+id+'.png';
 run('ffmpeg',['-v','error','-y','-i',source,'-vf',filter,'-frames:v','1','-compression_level','9',target]);
 const result=probe(target);assert.equal(result.width,width);assert.equal(result.height,height);assert.ok(result.pix_fmt.includes('rgba'),'Alpha missing');
 assert.ok(statSync(target).size<1500000,id+' exceeds layer budget');
 layers[id]={...record,kind:'segmented-alpha',sourceTaskId:master.taskId,sourceSha256:master.sha256,masterSha256:hash(source),src:'/'+target.slice(7),width,height,bytes:statSync(target).size,sha256:hash(target),transparentFraction:Math.round(clear/pixels*10000)/10000,opaqueFraction:Math.round(solid/pixels*10000)/10000,alignment:'same crop as corresponding poster; top-left origin'};
}
writeFileSync('media/generated/layers.json',JSON.stringify(layers,null,2)+'\n');
console.log('Validated '+Object.keys(layers).length+' aligned alpha layers');
