import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import type {Ctx,Teardown} from '../ctx';
import {petalBurst} from './burst';
import {attachMagnetic} from '../magnetic';
export function mount(ctx:Ctx):Teardown{
 const cleanups:Array<()=>void>=[];
 const scope=gsap.context(()=>{
  const side=ctx.dir==='rtl'?-1:1;
  // Prestige: the curved rose panel slides over the ingredients scene.
  const prestige=document.querySelector<HTMLElement>('#prestige');
  const panel=prestige?.querySelector<HTMLElement>('.prestige-panel');
  if(prestige&&panel){
   const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:prestige,start:'top 85%',end:'top 20%',scrub:.6}});
   tl.fromTo(panel,{xPercent:side*38},{xPercent:0,duration:1},0)
     .from(panel.querySelectorAll('.sh,.rule,.sp'),{y:34,autoAlpha:0,stagger:.12,duration:.5,ease:'power3.out'},.35);
  }
  // Finale: foil-swept wordmark, title, CTA and a petal burst on arrival.
  const finale=document.querySelector<HTMLElement>('#finale');
  if(finale){
   const logo=finale.querySelector<HTMLElement>('.finale-logo');
   const rest=finale.querySelectorAll('.finale-copy .sh,.finale-copy .btn,.finale-copy p.address');
   // The branch links fade word by word with opacity only, so they stay keyboard-focusable throughout.
   const words=finale.querySelectorAll('.contact-finale .w');
   gsap.set([logo,...rest].filter(Boolean),{autoAlpha:0,y:30});
   gsap.set(words,{opacity:0,y:14});
   finale.querySelectorAll<HTMLElement>('.contact-finale a').forEach(a=>cleanups.push(attachMagnetic(a,ctx)));
   const arrive=()=>{
    finale.setAttribute('data-arrived','');
    const tl=gsap.timeline();
    if(logo)tl.to(logo,{autoAlpha:1,y:0,scale:1,duration:1,ease:'power3.out'},0).fromTo(logo,{scale:.88},{scale:1,duration:1.2,ease:'expo.out'},0);
    tl.to(rest,{autoAlpha:1,y:0,stagger:.14,duration:.8,ease:'power3.out'},.35);
    tl.to(words,{opacity:1,y:0,stagger:.06,duration:.6,ease:'power3.out'},.9);
    if(logo){
     tl.fromTo(finale,{'--foil':-.3},{'--foil':1.3,duration:1.6,ease:'power2.inOut'},.2);
    }
    petalBurst(ctx);
   };
   ScrollTrigger.create({trigger:finale,start:'top 70%',once:true,onEnter:arrive});
  }
 });
 // Cursor-reactive refraction on collection cards: full tier + fine pointer only.
 const collection=document.querySelector<HTMLElement>('#collection');
 if(collection&&ctx.tier==='full'&&matchMedia('(pointer: fine)').matches){
  collection.setAttribute('data-gl-refraction','on');
  for(const card of collection.querySelectorAll<HTMLElement>('[data-card]')){
   const move=(e:PointerEvent)=>{
    const r=card.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    card.style.setProperty('--mx',`${(x*100).toFixed(1)}%`);card.style.setProperty('--my',`${(y*100).toFixed(1)}%`);
    card.style.setProperty('--dx',((x-.5)*2).toFixed(2));card.style.setProperty('--dy',((y-.5)*2).toFixed(2));
   };
   card.addEventListener('pointermove',move);
   cleanups.push(()=>card.removeEventListener('pointermove',move));
  }
  cleanups.push(()=>collection.removeAttribute('data-gl-refraction'));
 }
 return ()=>{cleanups.forEach(fn=>fn());scope.revert()};
}
