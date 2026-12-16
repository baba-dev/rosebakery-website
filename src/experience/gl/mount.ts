import type {TierConfig} from '../capabilities';
import type {ScrollHandle} from '../scroll';
import type {SceneId} from '../../content/media.ts';
import {depthFor} from '../assets';
import {GLStage} from './stage';
import {Particles} from './particles';
export interface Mounted {stage:GLStage;teardown:()=>void}
export function mountStage(cfg:TierConfig,scroll:ScrollHandle,dir:'ltr'|'rtl'):Mounted|null{
 const host=document.querySelector<HTMLElement>('[data-gl-host]');
 if(!host)return null;
 const canvas=document.createElement('canvas');
 canvas.setAttribute('data-gl','');
 canvas.setAttribute('aria-hidden','true');
 host.prepend(canvas);
 let stage:GLStage;
 try{stage=new GLStage(canvas,cfg)}catch{canvas.remove();return null}
 const stopScroll=scroll.onScroll((y,v)=>stage.setScroll(y,v));
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   observer.unobserve(entry.target);
   void addScene(stage,entry.target as HTMLElement,dir);
  }
 },{rootMargin:'150% 0px'});
 document.querySelectorAll<HTMLElement>('[data-gl-scene]').forEach(el=>observer.observe(el));
 const petals=cfg.particles>0?new Particles(stage,'petals',Math.round(cfg.particles*0.7)):null;
 petals?.setIntensity(.55);
 if(petals)document.documentElement.classList.add('gl-particles');
 stage.start();
 return {stage,teardown:()=>{petals?.dispose();document.documentElement.classList.remove('gl-particles');observer.disconnect();stopScroll();stage.dispose();canvas.remove()}};
}
async function sourceOf(img:HTMLImageElement|null):Promise<string|null>{
 if(!img)return null;
 if(!img.complete){
  // Let the browser's own lazy loading pick the responsive file; force it only if that stalls.
  await Promise.race([new Promise<void>(resolve=>img.addEventListener('load',()=>resolve(),{once:true})),new Promise<void>(resolve=>setTimeout(resolve,2500))]);
  if(!img.complete||!img.currentSrc){
   img.loading='eager';
   try{await img.decode()}catch{return null}
  }
 }
 return img.currentSrc||null;
}
async function addScene(stage:GLStage,element:HTMLElement,dir:'ltr'|'rtl'):Promise<void>{
 const scene=element.dataset.glScene as SceneId;
 const src=await sourceOf(element.querySelector('img'));
 if(!src)return;
 const variant=innerWidth<768?'mobile':dir==='rtl'&&scene==='hero'?'rtl':'desktop';
 const fromScene=element.dataset.glFrom;
 const next=fromScene?(await sourceOf(document.querySelector<HTMLImageElement>(`[data-gl-scene="${fromScene}"] img`)))??undefined:undefined;
 stage.add({element,src,next,depth:depthFor(scene,variant)??undefined,grade:scene==='hero'?'rose':'none'}).catch(()=>{/* image stays visible */});
}
