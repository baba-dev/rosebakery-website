import {gsap} from 'gsap';
import type {Ctx} from './ctx';
const clamp=(v:number,max:number)=>Math.max(-max,Math.min(max,v));
// Pure pull: dx,dy are pointer offsets from the element centre (physical, so identical in LTR and RTL).
export function pull(dx:number,dy:number,w:number,h:number,strength=.35,max=12):{x:number;y:number}{
 if(!w||!h)return {x:0,y:0};
 return {x:clamp(dx*strength,max)+0,y:clamp(dy*strength,max)+0};
}
// Fine pointers only; the css tier never boots the engine, but is guarded anyway.
// The pull drives the CSS `translate` property (not `transform`), so it composes with the .btn hover lift
// and with any scrubbed timeline tween on x/y. Returns a cleanup that clears it.
export function attachMagnetic(el:HTMLElement,ctx:Ctx):()=>void{
 if(ctx.tier==='css'||!matchMedia('(pointer: fine)').matches)return ()=>{};
 const o={x:0,y:0};
 const write=()=>{el.style.translate=o.x||o.y?`${o.x}px ${o.y}px`:''};
 const x=gsap.quickTo(o,'x',{duration:.5,ease:'power3.out',onUpdate:write});
 const y=gsap.quickTo(o,'y',{duration:.5,ease:'power3.out',onUpdate:write});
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
  gsap.killTweensOf(o);
  el.style.removeProperty('translate');
 };
}
