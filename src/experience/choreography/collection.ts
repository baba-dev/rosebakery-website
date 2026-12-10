import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import type {Ctx,Teardown} from '../ctx';
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
export function mount(ctx:Ctx):Teardown{
 const section=document.querySelector<HTMLElement>('#collection');
 const track=section?.querySelector<HTMLElement>('.gallery-track');
 const cards=section?[...section.querySelectorAll<HTMLElement>('[data-card]')]:[];
 if(!section||!track||!cards.length)return ()=>{};
 const mm=gsap.matchMedia();
 // Horizontal pinned rail: desktop widths on GL tiers only.
 if(ctx.cfg.gl&&ctx.cfg.pin){
  mm.add('(min-width: 768px)',()=>{
   section.dataset.layout='rail';
   const sign=ctx.dir==='rtl'?1:-1;
   const distance=()=>Math.max(0,track.scrollWidth-section.clientWidth+parseFloat(getComputedStyle(section).paddingInlineStart)*2);
   const slide=gsap.to(track,{x:()=>sign*distance(),ease:'none'});
   ScrollTrigger.create({trigger:section,start:'top top',end:()=>`+=${distance()}`,pin:true,pinSpacing:true,anticipatePin:1,scrub:.8,animation:slide,invalidateOnRefresh:true});
   const skew=gsap.quickTo(track,'skewX',{duration:.5,ease:'power3.out'});
   const off=ctx.scroll.onScroll((_y,v)=>skew(clamp(-v*.25,-7,7)));
   gsap.fromTo(cards,{autoAlpha:0,y:60},{autoAlpha:1,y:0,stagger:.06,duration:.8,ease:'power3.out',scrollTrigger:{trigger:section,start:'top 70%',once:true}});
   return ()=>{off();delete section.dataset.layout;gsap.set(track,{clearProps:'transform'})};
  });
 }
 // Vertical grid: everything else gets staggered fade-ins.
 mm.add(ctx.cfg.gl&&ctx.cfg.pin?'(max-width: 767px)':'all',()=>{
  gsap.set(cards,{autoAlpha:0,y:40});
  ScrollTrigger.batch(cards,{start:'top 92%',once:true,onEnter:batch=>{gsap.to(batch,{autoAlpha:1,y:0,stagger:.08,duration:.7,ease:'power3.out',overwrite:true})}});
  return ()=>{gsap.set(cards,{clearProps:'opacity,visibility,transform'})};
 });
 // Pointer tilt, fine pointers only.
 const tilts:Array<()=>void>=[];
 if(matchMedia('(pointer: fine)').matches){
  for(const card of cards){
   const rx=gsap.quickTo(card,'rotationX',{duration:.5,ease:'power3.out'});
   const ry=gsap.quickTo(card,'rotationY',{duration:.5,ease:'power3.out'});
   gsap.set(card,{transformPerspective:900});
   const move=(e:PointerEvent)=>{const r=card.getBoundingClientRect();ry(((e.clientX-r.left)/r.width-.5)*10);rx(-((e.clientY-r.top)/r.height-.5)*10)};
   const leave=()=>{rx(0);ry(0)};
   card.addEventListener('pointermove',move);card.addEventListener('pointerleave',leave);
   tilts.push(()=>{card.removeEventListener('pointermove',move);card.removeEventListener('pointerleave',leave)});
  }
 }
 return ()=>{tilts.forEach(fn=>fn());mm.revert()};
}
