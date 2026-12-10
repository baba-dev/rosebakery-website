import Lenis from 'lenis';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import type {TierConfig} from './capabilities';
export interface ScrollHandle {
 lenis:Lenis|null;
 scrollTo(target:string|number,opts?:{immediate?:boolean}):void;
 onScroll(cb:(y:number,velocity:number)=>void):()=>void;
 destroy():void;
}
type Listener=(y:number,velocity:number)=>void;
export function createScroll(cfg:TierConfig):ScrollHandle{
 gsap.registerPlugin(ScrollTrigger);
 const listeners=new Set<Listener>();
 const emit=(y:number,v:number)=>listeners.forEach(cb=>cb(y,v));
 const subscribe=(cb:Listener)=>{listeners.add(cb);return ()=>{listeners.delete(cb)}};
 if(!cfg.lenis){
  const onScroll=()=>emit(window.scrollY,0);
  window.addEventListener('scroll',onScroll,{passive:true});
  return {
   lenis:null,
   scrollTo(target,opts){
    if(typeof target==='number')window.scrollTo({top:target,behavior:'auto'});
    else document.querySelector(target)?.scrollIntoView({behavior:opts?.immediate?'auto':'smooth'});
   },
   onScroll:subscribe,
   destroy(){window.removeEventListener('scroll',onScroll);listeners.clear()}
  };
 }
 const lenis=new Lenis({autoRaf:false,lerp:.1,smoothWheel:true,anchors:false});
 lenis.on('scroll',()=>{ScrollTrigger.update();emit(lenis.scroll,lenis.velocity)});
 const tick=(time:number)=>lenis.raf(time*1000);
 gsap.ticker.add(tick);
 gsap.ticker.lagSmoothing(0);
 return {
  lenis,
  scrollTo(target,opts){lenis.scrollTo(target,{immediate:!!opts?.immediate})},
  onScroll:subscribe,
  destroy(){gsap.ticker.remove(tick);lenis.destroy();listeners.clear()}
 };
}
