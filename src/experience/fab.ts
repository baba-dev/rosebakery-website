import {gsap} from 'gsap';
import type {Ctx,Teardown} from './ctx';
import {attachMagnetic} from './magnetic.ts';
export type FabState='hidden'|'shown'|'tucked';
// Pure: hidden until the intro is behind the viewer, tucked away while the "reach us" scene (which has its own WhatsApp line) is in view.
export function fabState(s:{pastIntro:boolean;reachInView:boolean}):FabState{
 if(!s.pastIntro)return 'hidden';
 return s.reachInView?'tucked':'shown';
}
// The floating WhatsApp button. No data-fab attribute means the engine is not running and the button is plainly visible;
// hidden and tucked are visibility:hidden in CSS, so an invisible control never takes keyboard focus.
export function mount(ctx:Ctx):Teardown{
 const fab=document.querySelector<HTMLElement>('.wa-fab');
 if(!fab)return ()=>{};
 const after=document.querySelector<HTMLElement>('[data-fab-after]');
 const tuck=document.querySelector<HTMLElement>('[data-fab-tuck]');
 let alive=true,ready=false,entered=false,pastIntro=!after,reachInView=false;
 const observers:IntersectionObserver[]=[];
 let tween:gsap.core.Tween|null=null;
 // First application of "hidden": no fade (the button would otherwise flash visible, then fade, on every load).
 fab.style.transition='none';
 fab.dataset.fab='hidden';
 void fab.offsetWidth;
 fab.style.removeProperty('transition');
 const apply=()=>{
  if(!ready)return;
  const next=fabState({pastIntro,reachInView});
  if(fab.dataset.fab===next)return;
  fab.dataset.fab=next;
  if(next==='shown'&&!entered){
   entered=true;
   // gsap owns transform for the entrance, so the CSS transition steps aside until it finishes
   fab.style.transition='none';
   tween=gsap.fromTo(fab,{scale:.6},{scale:1,duration:.7,ease:'back.out(1.7)',clearProps:'transform',onComplete:()=>{
    fab.style.removeProperty('transition');
    if(alive){fab.classList.add('is-pulsing')}
   }});
  }
 };
 const onPulseEnd=()=>fab.classList.remove('is-pulsing');
 fab.addEventListener('animationend',onPulseEnd);
 if(after){
  const io=new IntersectionObserver(entries=>{
   const e=entries[entries.length-1];
   pastIntro=e.boundingClientRect.bottom<=0;
   apply();
  });
  io.observe(after);observers.push(io);
 }
 if(tuck){
  const io=new IntersectionObserver(entries=>{
   reachInView=entries[entries.length-1].isIntersecting;
   apply();
  });
  io.observe(tuck);observers.push(io);
 }
 const cleanMagnet=attachMagnetic(fab,ctx);
 ctx.ready.then(()=>{if(!alive)return;ready=true;apply()});
 return ()=>{
  alive=false;
  observers.forEach(o=>o.disconnect());
  fab.removeEventListener('animationend',onPulseEnd);
  tween?.kill();
  cleanMagnet();
  fab.classList.remove('is-pulsing');
  fab.style.removeProperty('transition');
  fab.style.removeProperty('transform');
  fab.style.removeProperty('scale');
  fab.style.removeProperty('opacity');
  fab.style.removeProperty('visibility');
  delete fab.dataset.fab;
 };
}
