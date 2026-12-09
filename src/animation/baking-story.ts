import {gsap} from 'gsap';
import {canEnhanceMotion} from './contracts';
import {clamp} from './hero-assets';
import {storyAssets,selectStoryVariant,type StoryVariant} from './story-assets';
import {createStoryRenderer,type StoryRenderer} from './story-renderer';
import {prepareLocalVideo,releaseLocalVideo} from './local-video';
import type {HeroState,LivingHero} from './living-hero';
export function mountBakingStory(root:HTMLElement,onState:(state:HeroState)=>void):LivingHero{
 const found=root.querySelector<HTMLElement>('.story-media');if(!found)throw Error('Story stage missing');const stage:HTMLElement=found;
 let wanted=false,disposed=false,visible=false,variant:StoryVariant|null=null,generation=0;
 let request:AbortController|null=null,renderer:StoryRenderer|null=null,video:HTMLVideoElement|null=null,timeline:gsap.core.Timeline|null=null,reveal:gsap.core.Timeline|null=null;
 let state:HeroState='static',lastDraw=0,frames=0,scroll=0,playEpoch=0,videoPending=false,desktopBand=false;
 const phase={value:0};
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const connection=(navigator as Navigator&{connection?:EventTarget}).connection;
 const eligible=()=>!disposed&&canEnhanceMotion();
 const active=()=>wanted&&visible&&!document.hidden&&eligible();
 const currentVariant=()=>selectStoryVariant(window.innerWidth);
 const setState=(next:HeroState)=>{if(state===next)return;state=next;root.dataset.storyMotion=next;onState(next)};
 const release=()=>{playEpoch++;videoPending=false;request?.abort();request=null;timeline?.kill();timeline=null;reveal?.kill();reveal=null;renderer?.dispose();renderer=null;if(video){releaseLocalVideo(video);video=null}root.querySelectorAll('.story-copy .wheat-motif,.story-copy .editorial-rule,.story-copy h2,.botanical-sprig').forEach(e=>gsap.set(e,{clearProps:'transform,opacity,transformOrigin'}));delete root.dataset.storyEngine;delete root.dataset.storyFrames;phase.value=0;lastDraw=0;frames=0};
 const stop=()=>{wanted=false;generation++;release();setState('static')};
 const fail=()=>{wanted=false;generation++;release();setState('unavailable')};
 const revealMedia=(element:HTMLElement)=>{
  stage.append(element);const wheat=root.querySelector('.story-copy .wheat-motif'),heading=root.querySelector('.story-copy h2'),rule=root.querySelector('.story-copy .editorial-rule'),sprig=root.querySelector('.botanical-sprig');
  reveal=gsap.timeline({paused:!active(),defaults:{ease:'power2.out'}});
  reveal.fromTo(element,{opacity:0,clipPath:'inset(3% 0 0 0 round 50% 50% 0 0)'},{opacity:1,clipPath:'inset(0% 0 0 0 round 0% 0% 0 0)',duration:.85},0);
  if(wheat)reveal.fromTo(wheat,{y:5,opacity:.65},{y:0,opacity:1,duration:.8,clearProps:'transform,opacity'},.1);
  if(heading)reveal.fromTo(heading,{y:4},{y:0,duration:.65,clearProps:'transform'},.18);
  if(rule)reveal.fromTo(rule,{scaleX:.55,transformOrigin:document.documentElement.dir==='rtl'?'right center':'left center'},{scaleX:1,duration:.8,clearProps:'transform,transformOrigin'},.25);
  if(sprig)reveal.fromTo(sprig,{opacity:.10},{opacity:.19,duration:1,clearProps:'opacity'},.15);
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
 const draw=()=>{if(!renderer||!active())return;const now=performance.now();if(now-lastDraw<33)return;lastDraw=now;renderer.draw(phase.value,scroll);root.dataset.storyFrames=String(++frames)};
 async function start(forceVideo=false){
  if(!wanted||!eligible())return;const id=++generation;release();variant=currentVariant();desktopBand=window.innerWidth>=1024;const asset=storyAssets(variant);const aborter=new AbortController();request=aborter;setState('loading');
  const stale=()=>id!==generation||disposed||!wanted||aborter.signal.aborted;
  try{
   if(!forceVideo&&desktopBand){
    try{const image=stage.querySelector<HTMLImageElement>('picture img');if(image&&!image.complete)await image.decode();if(stale())return;
     const created=await createStoryRenderer(stage,asset,aborter.signal,()=>{if(id===generation&&wanted)void start(true)});
     if(stale()){created.dispose();return}renderer=created;root.dataset.storyEngine='webgl';revealMedia(created.canvas);
     timeline=gsap.timeline({paused:true,repeat:-1,onUpdate:draw}).to(phase,{value:1,duration:8,ease:'none'});updateScroll();sync();return;
    }catch(error){if(stale())return;renderer?.dispose();renderer=null}
   }
   const prepared=await prepareLocalVideo(asset,aborter.signal,'baking-story-surface');
   if(stale()){releaseLocalVideo(prepared);return}video=prepared;root.dataset.storyEngine='video';video.addEventListener('error',()=>{if(id===generation&&video===prepared)fail()},{once:true});revealMedia(prepared);sync();
  }catch{if(!stale())fail()}
 }
 const play=()=>{if(disposed||wanted||!eligible())return;wanted=true;const rect=stage.getBoundingClientRect();visible=rect.bottom>0&&rect.top<window.innerHeight;void start()};
 const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>.02);sync()},{threshold:[0,.02]});io.observe(stage);
 const resize=()=>{if(wanted&&(variant!==currentVariant()||desktopBand!==(window.innerWidth>=1024)))void start();else if(renderer){renderer.resize();if(active()){lastDraw=0;draw()}}};
 const ro=new ResizeObserver(resize);ro.observe(stage);
 const preference=()=>{if(!eligible())stop();else sync()};
 window.addEventListener('scroll',updateScroll,{passive:true});window.addEventListener('resize',resize,{passive:true});window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',preference);connection?.addEventListener('change',preference);
 const dispose=()=>{if(disposed)return;stop();disposed=true;io.disconnect();ro.disconnect();window.removeEventListener('scroll',updateScroll);window.removeEventListener('resize',resize);window.removeEventListener('pagehide',stop);document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',preference);connection?.removeEventListener('change',preference)};
 return {play,stop,dispose};
}
