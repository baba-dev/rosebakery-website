import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
type Clip={src:string;bytes:number;codec:string;sha256:string};
type Motion={width:number;height:number;duration:number;files:{mp4:Clip;webm:Clip}};
const manifest=JSON.parse(readFileSync(new URL('../../media/generated/motion.json',import.meta.url),'utf8')) as Record<string,Motion>;
for(const [id,m] of Object.entries(manifest))test(`motion decode ${id}`,async({page,request},info)=>{
 test.skip(info.project.name!=='chromium','Reference playback coverage in Chromium; cross-browser homepage and responsive image tests remain enabled');
 for(const file of Object.values(m.files)){const response=await request.head(file.src);expect(response.ok()).toBeTruthy();expect(response.headers()['content-type']).toMatch(/^video\//);}
 await page.goto('/');
 const result=await page.evaluate(async({webm,mp4})=>{
  const video=document.createElement('video');video.muted=true;video.playsInline=true;video.controls=true;video.preload='none';video.loop=true;
  const supported=video.canPlayType('video/webm; codecs="vp9"');
  video.src=supported?webm:mp4;document.body.append(video);
  try{
   await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Video metadata timeout')),12000);video.addEventListener('loadedmetadata',()=>{clearTimeout(timer);resolve()},{once:true});video.addEventListener('error',()=>{clearTimeout(timer);reject(Error(video.error?.message||'Video decode failed'))},{once:true});video.load()});
   await video.play();
   await new Promise<void>((resolve,reject)=>{const started=performance.now();const timer=setInterval(()=>{if(video.currentTime>.08){clearInterval(timer);resolve()}else if(performance.now()-started>5000){clearInterval(timer);reject(Error('Video did not advance'))}},50)});
   video.pause();
   return {width:video.videoWidth,height:video.videoHeight,duration:video.duration,current:video.currentTime,paused:video.paused,autoplay:video.autoplay,source:video.currentSrc};
  }finally{video.pause();video.removeAttribute('src');video.load();video.remove();}
 },{webm:m.files.webm.src,mp4:m.files.mp4.src});
 expect(result.width).toBe(m.width);expect(result.height).toBe(m.height);expect(Math.abs(result.duration-m.duration)).toBeLessThan(.15);expect(result.current).toBeGreaterThan(.08);expect(result.paused).toBe(true);expect(result.autoplay).toBe(false);
});
