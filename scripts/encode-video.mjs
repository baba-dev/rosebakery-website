import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const [scene,variant,source]=process.argv.slice(2);
assert.ok(['hero','story','pastry','bakery','ingredients','finale'].includes(scene),'Invalid scene');
assert.ok(['desktop','mobile'].includes(variant),'Invalid variant');
assert.ok(source&&existsSync(source),'Supply a genuine locally generated source video');
const dest=resolve('public/media/scenes',scene);
mkdirSync(dest,{recursive:true});
const budget=variant==='mobile'?2000000:4000000;
const width=variant==='mobile'?768:1440;
const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','json',source],{encoding:'utf8'});
assert.equal(probe.status,0,probe.stderr);
const duration=Number(JSON.parse(probe.stdout).format.duration);
assert.ok(duration>=5&&duration<=15,'Expected a 5–15 second cinematic source');
const bitrate=Math.floor((budget*8/duration/1000)*0.85);
for(const [ext,codec,extra] of [['webm','libvpx-vp9',['-deadline','good','-cpu-used','4']],['mp4','libx264',['-preset','medium','-movflags','+faststart']]]){
 const out=resolve(dest,variant+'.'+ext);
 const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',source,'-an','-vf',`scale=${width}:-2:force_original_aspect_ratio=decrease,fps=24`,'-c:v',codec,'-b:v',bitrate+'k','-maxrate',bitrate+'k','-bufsize',bitrate*2+'k','-pix_fmt','yuv420p',...extra,out],{stdio:'inherit'});
 assert.equal(r.status,0,'Encoder failed');assert.ok(statSync(out).size<=budget,out+' exceeds budget');
}
console.log('Video encoded. Register files in manifest only after visual loop and accessibility review.');
