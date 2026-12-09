import {gsap} from 'gsap';
import {canEnhanceMotion} from './contracts';
import {clamp} from './hero-assets';
import {bakeryAssets,selectBakeryVariant,type BakeryVariant} from './bakery-assets';
import {createBakeryRenderer,type BakeryRenderer} from './bakery-renderer';
import {prepareLocalVideo,releaseLocalVideo} from './local-video';
import type {HeroState,LivingHero} from './living-hero';
export function mountBakeryExperience(root:HTMLElement,onState:(state:HeroState)=>void):LivingHero{
 const found=root.querySelector<HTMLElement>('.bakery-media');if(!found)throw Error('Bakery stage missing');const stage:HTMLElement=found;
 let wanted=false,disposed=false,visible=false,variant:BakeryVariant|null=null,generation=0;
 let request:AbortController|null=null,renderer:BakeryRenderer|null=null,video:HTMLVideoElement|null=null,timeline:gsap.core.Timeline|null=null,reveal:gsap.core.Timeline|null=null;
 let state:HeroState='static',lastDraw=0,frames=0,scroll=0,playEpoch=0,videoPending=false,desktopBand=false;
 const phase={value:0},strength={value:0};
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const connection=(navigator as Navigator&{connection?:EventTarget}).connection;
 const eligible=()=>!disposed&&canEnhanceMotion();
 const active=()=>wanted&&visible&&!document.hidden&&eligible();
 const currentVariant=()=>selectBakeryVariant(window.innerWidth);
 const setState=(next:HeroState)=>{if(state===next)return;state=next;root.dataset.bakeryMotion=next;onState(next)};
 const release=()=>{playEpoch++;videoPending=false;request?.abort();request=null;timeline?.kill();timeline=null;reveal?.kill();reveal=null;root.querySelectorAll('.bakery-copy h2,.bakery-copy .editorial-rule').forEach(el=>gsap.set(el,{clearProps:'transform,transformOrigin'}));renderer?.dispose();renderer=null;if(video){releaseLocalVideo(video);video=null}delete root.dataset.bakeryEngine;delete root.dataset.bakeryFrames;phase.value=0;strength.value=0;lastDraw=0;frames=0};
 const stop=()=>{wanted=false;generation++;release();setState('static')};
 const fail=()=>{wanted=false;generation++;release();detach();setState('unavailable')};
 const revealMedia=(element:HTMLElement)=>{
  stage.append(element);
  reveal=gsap.timeline({paused:!active(),defaults:{ease:'power2.out'}});
  reveal.fromTo(element,{opacity:0},{opacity:1,duration:.75},0);
  reveal.to(strength,{value:1,duration:1.4},0);
  const heading=root.querySelector('.bakery-copy h2'),rule=root.querySelector('.bakery-copy .editorial-rule');
  if(heading)reveal.fromTo(heading,{y:3},{y:0,duration:.8,clearProps:'transform'},.12);
  if(rule)reveal.fromTo(rule,{scaleX:.65,transformOrigin:document.documentElement.dir==='rtl'?'right center':'left center'},{scaleX:1,duration:.9,clearProps:'transform,transformOrigin'},.20);
 };
 const sync=()=>{
  if(!wanted)return;if(!eligible()){stop();return}if(!renderer&&!video)return;
  if(!active()){playEpoch++;videoPending=false;timeline?.pause();reveal?.pause();video?.pause();setState('suspended');return}
  timeline?.resume();reveal?.resume();
  if(video){
   if(!video.paused&&!videoPending){setState('playing');return}if(videoPending)return;
   const current=video,id=generation,ticket=++playEpoch;videoPending=true;
   void current.play().then(()=>{if(ticket!==playEpoch||id!==generation)return;videoPending=false;if(!active()){current.pause();return}setState('playing')}).catch(()=>{if(ticket!==playEpoch||id!==generation)return;videoPending=false;if(active())fail()});return;
  }
  setState('playing');
 };
 const updateScroll=()=>{const rect=root.getBoundingClientRect();scroll=clamp((window.innerHeight-rect.top)/(window.innerHeight+Math.max(1,rect.height)),0,1)};
 const draw=()=>{if(!renderer||!active())return;const now=performance.now();if(now-lastDraw<1000/30)return;lastDraw=now;renderer.draw(phase.value,scroll,strength.value);root.dataset.bakeryFrames=String(++frames)};
 async function start(forceVideo=false){
  if(!wanted||!eligible())return;const id=++generation;release();variant=currentVariant();desktopBand=window.innerWidth>=1024;const asset=bakeryAssets(variant);const aborter=new AbortController();request=aborter;setState('loading');
  const stale=()=>id!==generation||disposed||!wanted||aborter.signal.aborted;
  try{
   if(!forceVideo&&desktopBand){
    try{if(stale())return;
     const gpuAbort=new AbortController();const cancelGpu=()=>gpuAbort.abort();aborter.signal.addEventListener('abort',cancelGpu,{once:true});const timeout=window.setTimeout(cancelGpu,8000);
     let created:BakeryRenderer;try{created=await createBakeryRenderer(stage,asset,gpuAbort.signal,()=>{if(id===generation&&wanted)void start(true)})}finally{window.clearTimeout(timeout);aborter.signal.removeEventListener('abort',cancelGpu)}
     if(stale()){created.dispose();return}renderer=created;root.dataset.bakeryEngine='webgl';revealMedia(created.canvas);
     timeline=gsap.timeline({paused:true,repeat:-1,onUpdate:draw}).to(phase,{value:1,duration:10,ease:'none'});updateScroll();sync();return;
    }catch(error){if(stale())return;renderer?.dispose();renderer=null}
   }
   const prepared=await prepareLocalVideo(asset,aborter.signal,'bakery-motion-surface');
   if(stale()){releaseLocalVideo(prepared);return}video=prepared;root.dataset.bakeryEngine='video';video.addEventListener('error',()=>{if(id===generation&&video===prepared)fail()},{once:true});revealMedia(prepared);sync();
  }catch{if(!stale())fail()}
 }
 const play=()=>{if(disposed||wanted||!eligible())return;wanted=true;const rect=stage.getBoundingClientRect();visible=rect.bottom>0&&rect.top<window.innerHeight;void start()};
 const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.02);sync()},{threshold:[0,.02]});io.observe(stage);
 const resize=()=>{if(wanted&&(variant!==currentVariant()||desktopBand!==(window.innerWidth>=1024)))void start();else if(renderer){renderer.resize();if(active()){lastDraw=0;draw()}}};
 const ro=new ResizeObserver(resize);ro.observe(stage);
 const preference=()=>{if(!eligible())stop();else sync()};
 window.addEventListener('scroll',updateScroll,{passive:true});window.addEventListener('resize',resize,{passive:true});window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',preference);connection?.addEventListener('change',preference);
 const detach=()=>{if(disposed)return;disposed=true;io.disconnect();ro.disconnect();window.removeEventListener('scroll',updateScroll);window.removeEventListener('resize',resize);window.removeEventListener('pagehide',stop);document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',preference);connection?.removeEventListener('change',preference)};
 const dispose=()=>{if(disposed)return;stop();detach()};
 return {play,stop,dispose};
}
