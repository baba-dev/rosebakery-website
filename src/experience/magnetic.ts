import {gsap} from 'gsap';
import type {Ctx} from './ctx';
const clamp=(v:number,max:number)=>Math.max(-max,Math.min(max,v));
// Pure pull: dx,dy are pointer offsets from the element centre (physical, so identical in LTR and RTL).
export function pull(dx:number,dy:number,w:number,h:number,strength=.35,max=12):{x:number;y:number}{
 if(!w||!h)return {x:0,y:0};
 return {x:clamp(dx*strength,max)+0,y:clamp(dy*strength,max)+0};
}
// Fine pointers only; the css tier never boots the engine, but is guarded anyway. Returns a cleanup that clears the transform.
export function attachMagnetic(el:HTMLElement,ctx:Ctx):()=>void{
 if(ctx.tier==='css'||!matchMedia('(pointer: fine)').matches)return ()=>{};
 const x=gsap.quickTo(el,'x',{duration:.5,ease:'power3.out'});
 const y=gsap.quickTo(el,'y',{duration:.5,ease:'power3.out'});
 const move=(e:PointerEvent)=>{
  const r=el.getBoundingClientRect();
  const p=pull(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2),r.width,r.height);
  x(p.x);y(p.y);
 };
 const leave=()=>{x(0);y(0)};
 el.addEventListener('pointermove',move);
 el.addEventListener('pointerleave',leave);
 return ()=>{
  el.removeEventListener('pointermove',move);
  el.removeEventListener('pointerleave',leave);
  gsap.killTweensOf(el,'x,y');
  gsap.set(el,{clearProps:'x,y,transform'});
 };
}
