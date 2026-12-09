import {gsap} from 'gsap';
import {canEnhanceMotion} from './contracts';
import {heroAssets,selectHeroVariant,clamp,type HeroVariant} from './hero-assets';
import {createHeroRenderer,type HeroRenderer} from './hero-renderer';
export type HeroState='static'|'loading'|'playing'|'suspended'|'unavailable';
export interface LivingHero{play:()=>void;stop:()=>void;dispose:()=>void}
type Assets=ReturnType<typeof heroAssets>;
const isAbort=(error:unknown)=>error instanceof DOMException&&error.name==='AbortError';
function prepareVideo(asset:Assets,signal:AbortSignal):Promise<HTMLVideoElement>{
 return new Promise((resolve,reject)=>{
  const video=document.createElement('video');video.className='living-hero-surface';video.setAttribute('aria-hidden','true');video.tabIndex=-1;
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.preload='none';video.poster=asset.poster;
  const sources=video.canPlayType('video/webm; codecs="vp9"')?[asset.webm,asset.mp4]:[asset.mp4,asset.webm];
  let index=0;let timer=0;
  const cleanup=()=>{window.clearTimeout(timer);video.removeEventListener('loadeddata',ready);video.removeEventListener('error',retry);signal.removeEventListener('abort',abort)};
  const release=()=>{video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();video.remove()};
  const abort=()=>{cleanup();release();reject(new DOMException('Aborted','AbortError'))};
  const fail=()=>{cleanup();release();reject(Error('Hero video unavailable'))};
  const ready=()=>{cleanup();resolve(video)};
  const retry=()=>{window.clearTimeout(timer);if(index>=sources.length){fail();return}video.src=sources[index++];video.preload='auto';video.load();timer=window.setTimeout(retry,10000)};
  if(signal.aborted){abort();return}
  signal.addEventListener('abort',abort,{once:true});video.addEventListener('loadeddata',ready);video.addEventListener('error',retry);retry();
 });
}
export function mountLivingHero(root:HTMLElement,onState:(state:HeroState)=>void):LivingHero{
 const found=root.querySelector<HTMLElement>('.hero-media');if(!found)throw Error('Hero stage missing');const stage:HTMLElement=found;
 let wanted=false,disposed=false,visible=false,variant:HeroVariant|null=null,generation=0;
 let request:AbortController|null=null,renderer:HeroRenderer|null=null,video:HTMLVideoElement|null=null,timeline:gsap.core.Timeline|null=null,fade:gsap.core.Tween|null=null;
 let state:HeroState='static',lastDraw=0,frameCount=0,point={x:0,y:0},target={x:0,y:0},scrollTarget=0;
 const phase={value:0};
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const connection=(navigator as Navigator&{connection?:EventTarget&{saveData?:boolean}}).connection;
 const currentVariant=()=>selectHeroVariant(window.innerWidth,document.documentElement.dir==='rtl');
 const eligible=()=>!disposed&&canEnhanceMotion();
 const active=()=>wanted&&visible&&!document.hidden&&eligible();
 const setState=(next:HeroState)=>{if(state===next)return;state=next;root.dataset.heroMotion=next;onState(next)};
 const release=()=>{request?.abort();request=null;timeline?.kill();timeline=null;fade?.kill();fade=null;renderer?.dispose();renderer=null;if(video){video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();video.remove();video=null}delete root.dataset.heroEngine;delete root.dataset.heroFrames;phase.value=0;point={x:0,y:0};target={x:0,y:0};lastDraw=0;frameCount=0};
 const stop=()=>{wanted=false;generation++;release();setState('static')};
 const fail=()=>{wanted=false;generation++;release();setState('unavailable')};
 const reveal=(element:HTMLElement)=>{fade?.kill();gsap.set(element,{opacity:0});stage.append(element);fade=gsap.to(element,{opacity:1,duration:.65,ease:'power2.out',paused:!active()})};
 const sync=()=>{
  if(!wanted)return;
  if(!eligible()){stop();return}
  if(!renderer&&!video)return;
  if(!active()){timeline?.pause();fade?.pause();video?.pause();setState('suspended');return}
  fade?.resume();timeline?.resume();
  if(video){const current=video;const id=generation;void current.play().then(()=>{if(!active()||id!==generation)current.pause()}).catch(()=>{if(id===generation&&active())fail()})}
  setState('playing');
 };
 const updateScroll=()=>{const rect=root.getBoundingClientRect();scrollTarget=clamp(-rect.top/Math.max(1,rect.height),0,1)};
 const updatePointer=(event:PointerEvent)=>{if(event.pointerType==='touch'||!active())return;const r=stage.getBoundingClientRect();target={x:clamp((event.clientX-r.left)/Math.max(1,r.width)*2-1,-1,1),y:clamp((event.clientY-r.top)/Math.max(1,r.height)*2-1,-1,1)}};
 const resetPointer=()=>{target={x:0,y:0}};
 const draw=()=>{if(!renderer||!active())return;const now=performance.now();if(now-lastDraw<33)return;lastDraw=now;point.x+=(target.x-point.x)*.09;point.y+=(target.y-point.y)*.09;renderer.draw(phase.value,point.x,point.y,scrollTarget);root.dataset.heroFrames=String(++frameCount)};
 async function start(forceVideo=false){
  if(!wanted||!eligible())return;
  const id=++generation;release();variant=currentVariant();const asset=heroAssets(variant);const aborter=new AbortController();request=aborter;setState('loading');
  const stale=()=>id!==generation||disposed||!wanted||aborter.signal.aborted;
  try{
   if(!forceVideo&&window.innerWidth>=1024&&asset.composite){
    try{
     const image=stage.querySelector<HTMLImageElement>('picture img');
     if(image&&!image.complete)await image.decode();
     if(stale())return;
     const created=await createHeroRenderer(stage,asset,aborter.signal,()=>{if(id===generation&&wanted)void start(true)});
     if(stale()){created.dispose();return}
     renderer=created;root.dataset.heroEngine='webgl';reveal(created.canvas);
     timeline=gsap.timeline({paused:true,repeat:-1,onUpdate:draw}).to(phase,{value:1,duration:10,ease:'none'});
     updateScroll();sync();return;
    }catch(error){if(stale()||isAbort(error))return;renderer?.dispose();renderer=null}
   }
   const prepared=await prepareVideo(asset,aborter.signal);
   if(stale()){prepared.pause();prepared.removeAttribute('src');prepared.load();prepared.remove();return}
   video=prepared;root.dataset.heroEngine='video';video.addEventListener('error',()=>{if(id===generation&&video===prepared)fail()},{once:true});reveal(prepared);sync();
  }catch(error){if(!stale()&&!isAbort(error))fail()}
 }
 const play=()=>{if(disposed||wanted||!eligible())return;wanted=true;visible=root.getBoundingClientRect().bottom>0&&root.getBoundingClientRect().top<window.innerHeight;void start()};
 const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>.02);sync()},{threshold:[0,.03]});io.observe(root);
 const resize=()=>{if(wanted&&(variant!==currentVariant()||(window.innerWidth<1024&&renderer)))void start();else if(renderer){renderer.resize();if(active()){lastDraw=0;draw()}}};
 const ro=new ResizeObserver(resize);ro.observe(stage);
 const preference=()=>{if(!eligible())stop();else sync()};
 const onHide=()=>stop();
 window.addEventListener('scroll',updateScroll,{passive:true});window.addEventListener('resize',resize,{passive:true});window.addEventListener('pagehide',onHide);
 root.addEventListener('pointermove',updatePointer,{passive:true});root.addEventListener('pointerleave',resetPointer);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',preference);connection?.addEventListener('change',preference);
 const dispose=()=>{if(disposed)return;stop();disposed=true;io.disconnect();ro.disconnect();window.removeEventListener('scroll',updateScroll);window.removeEventListener('resize',resize);window.removeEventListener('pagehide',onHide);root.removeEventListener('pointermove',updatePointer);root.removeEventListener('pointerleave',resetPointer);document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',preference);connection?.removeEventListener('change',preference)};
 return {play,stop,dispose};
}
