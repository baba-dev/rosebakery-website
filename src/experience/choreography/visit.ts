import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import type {Ctx,Teardown} from '../ctx';
import type {PlaneHandle} from '../gl/stage';
import {Particles} from '../gl/particles';
import {petalBurst} from './burst';
import {attachMagnetic} from '../magnetic';
// The Visit page ("Two doors"): a threshold, two pinned branch doors and a closing "reach us" scene,
// told in the homepage's idiom (hero line masks, dough arch, fire liquid dissolve, finish corner, finale burst).
interface Door {section:HTMLElement;pin:HTMLElement;media:HTMLElement;copy:HTMLElement;words:Element[];rule:Element|null;body:Element|null;eyebrow:Element|null;glyph:SVGPathElement|null;hours:Element|null;actions:Element[]}
const coarse=()=>matchMedia('(pointer: coarse)').matches;
function doorOf(section:HTMLElement):Door|null{
 const pin=section.querySelector<HTMLElement>('.door-pin');
 const media=section.querySelector<HTMLElement>('.door-media');
 const copy=section.querySelector<HTMLElement>('.door-copy');
 if(!pin||!media||!copy)return null;
 return {section,pin,media,copy,words:[...copy.querySelectorAll('h2 .w')],rule:copy.querySelector('.rule'),body:copy.querySelector('.sp'),eyebrow:copy.querySelector('.eyebrow'),
  glyph:copy.querySelector<SVGPathElement>('.pin-glyph path'),hours:copy.querySelector('.door-note span'),actions:[...copy.querySelectorAll('.door-actions .btn')]};
}
// Identical to copyIn() in chapters.ts: the name rises word by word, the rule draws, the body follows.
function copyIn(tl:gsap.core.Timeline,p:Door,at:number,rtl:boolean){
 tl.from(p.words,{y:46,autoAlpha:0,stagger:.05,duration:.3,ease:'power3.out'},at);
 if(p.rule)tl.from(p.rule,{scaleX:0,transformOrigin:rtl?'right center':'left center',duration:.2,ease:'power2.out'},at+.25);
 if(p.body)tl.from(p.body,{y:26,autoAlpha:0,duration:.3,ease:'power2.out'},at+.3);
}
// Interactive elements (door actions, reach lines) fade with opacity only, never visibility, so they stay in the tab order;
// focusing one brings its scene in (see the focusin handlers in mount).
// The door's own details: the kicker leads, the map pin draws itself, the hours slide in from the inline start, the actions settle.
function details(tl:gsap.core.Timeline,p:Door,at:number,rtl:boolean){
 if(p.eyebrow)tl.from(p.eyebrow,{y:18,autoAlpha:0,duration:.25,ease:'power2.out'},Math.max(0,at-.06));
 if(p.glyph)tl.fromTo(p.glyph,{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:.32,ease:'power1.inOut'},at+.38);
 if(p.hours)tl.from(p.hours,{x:rtl?14:-14,autoAlpha:0,duration:.25,ease:'power2.out'},at+.46);
 if(p.actions.length)tl.from(p.actions,{y:24,opacity:0,stagger:.08,duration:.3,ease:'power3.out',clearProps:'transform'},at+.5);
}
export function mount(ctx:Ctx):Teardown{
 const main=document.querySelector<HTMLElement>('main[data-visit]');
 if(!main)return ()=>{};
 const rtl=ctx.dir==='rtl';
 const home=document.querySelector<HTMLElement>('.home');
 const threshold=main.querySelector<HTMLElement>('[data-threshold]');
 const doors=[...main.querySelectorAll<HTMLElement>('[data-door]')].map(doorOf).filter((d):d is Door=>!!d);
 const reach=main.querySelector<HTMLElement>('[data-reach]');
 const cleanups:Array<()=>void>=[];
 // How each door shows its finished state when keyboard focus lands in it; set by the active matchMedia variant.
 const reveal=new Map<HTMLElement,()=>void>();
 const listen=(el:EventTarget,type:string,fn:EventListener)=>{el.addEventListener(type,fn);cleanups.push(()=>el.removeEventListener(type,fn))};
 doors.forEach(d=>listen(d.copy,'focusin',()=>reveal.get(d.copy)?.()));
 doors.forEach(d=>d.media.setAttribute('data-gl-live',''));
 doors.forEach(d=>{const b=d.copy.querySelector<HTMLElement>('.door-actions .btn.btn-light');if(b)cleanups.push(attachMagnetic(b,ctx))});
 // Door two opens on door one's image: a decorative copy of it sits over door two's own and dissolves away.
 // The DOM crossfade always runs; on GL tiers the plane's liquid transition (uLiquid, as the homepage "fire") carries it.
 let ghost:HTMLElement|null=null;
 const liq={v:1};
 let plane:PlaneHandle|null=null;
 const [first,second]=doors;
 const fromImg=first?.media.querySelector('img');
 if(second&&fromImg){
  ghost=document.createElement('div');
  ghost.className='door-ghost';
  ghost.setAttribute('aria-hidden','true');
  ghost.style.cssText='position:absolute;inset:0;pointer-events:none';
  const img=fromImg.cloneNode() as HTMLImageElement;
  img.alt='';
  ghost.append(img);
  second.media.append(ghost);
  const off=ctx.stage?.withPlane(second.media,h=>{plane=h;h.setUniform('uLiquid',liq.v)});
  if(off)cleanups.push(off);
 }
 const dissolve=(tl:gsap.core.Timeline,at:number,duration:number)=>{
  if(!ghost)return;
  tl.fromTo(ghost,{autoAlpha:1},{autoAlpha:0,duration,ease:'power1.inOut'},at);
  tl.fromTo(liq,{v:1},{v:0,duration,ease:'none',onUpdate:()=>plane?.setUniform('uLiquid',liq.v)},at);
 };
 const mm=gsap.matchMedia();
 const scope=gsap.context(()=>{
  // I. Threshold: "Visit us" rises line by line through its mask, then eyebrow, lede and the scroll cue.
  if(threshold){
   const words=threshold.querySelectorAll('h1 .w');
   const fades=threshold.querySelectorAll('.eyebrow,.lede,.threshold-cue');
   const cue=threshold.querySelector('.cue-line');
   const origin=rtl?'right center':'left center';
   gsap.set(words,{y:46,autoAlpha:0});
   gsap.set(fades,{opacity:0,y:28});// the cue is a link: opacity only, it stays focusable
   const pulse=cue?gsap.timeline({paused:true,repeat:-1,repeatDelay:.5})
    .fromTo(cue,{scaleX:0,autoAlpha:1,transformOrigin:origin},{scaleX:1,duration:1.2,ease:'power2.inOut'})
    .to(cue,{autoAlpha:0,duration:.6,ease:'power1.out'}):null;
   const intro=gsap.timeline({paused:true,onComplete:()=>{pulse?.play()}})
    .to(words,{y:0,autoAlpha:1,duration:1.1,stagger:.05,ease:'expo.out'})
    .to(fades,{opacity:1,y:0,duration:.9,stagger:.12,ease:'power3.out'},.45);
   void ctx.ready.then(()=>intro.play());
   const copy=threshold.querySelector('.threshold-copy');
   if(copy)gsap.to(copy,{yPercent:-14,autoAlpha:.15,ease:'none',scrollTrigger:{trigger:threshold,start:'top top',end:'bottom top',scrub:true}});
  }
  // These triggers sit below the door pins, which are created afterwards: refreshPriority:-1 measures them once the pin spacers exist.
  // Between the doors the page eases from ivory to cream and back, as the homepage "finish" chapter does.
  if(second&&home){
   const cs=getComputedStyle(home);
   const cream=cs.getPropertyValue('--cream').trim()||'#f2e8cf',ivory=cs.getPropertyValue('--ivory').trim()||'#f8f5ec';
   ScrollTrigger.create({trigger:second.section,start:'top 75%',end:'bottom 25%',refreshPriority:-1,onToggle:self=>{gsap.to(home,{backgroundColor:self.isActive?cream:ivory,duration:.8,overwrite:true})}});
  }
  // IV. Reach us: a petal burst on arrival and the contact lines cascade in.
  if(reach){
   const words=reach.querySelectorAll('h2 .w');
   const fades=reach.querySelectorAll('.reach-head .eyebrow,.reach-lede');
   const lines=reach.querySelectorAll('.reach-line');
   reach.setAttribute('data-arm','');
   gsap.set(words,{y:46,autoAlpha:0});
   gsap.set(fades,{y:24,autoAlpha:0});
   gsap.set(lines,{y:30,opacity:0});
   const arrival=gsap.timeline({paused:true})
    .to(words,{y:0,autoAlpha:1,stagger:.05,duration:1,ease:'expo.out'},0)
    .to(fades,{y:0,autoAlpha:1,stagger:.12,duration:.8,ease:'power3.out'},.2)
    .to(lines,{y:0,opacity:1,stagger:.12,duration:.8,ease:'power3.out'},.45);
   const arrive=()=>{
    if(reach.hasAttribute('data-arrived'))return;
    reach.setAttribute('data-arrived','');
    petalBurst(ctx);
    arrival.play();
   };
   ScrollTrigger.create({trigger:reach,start:'top 70%',once:true,refreshPriority:-1,onEnter:arrive});
   listen(reach,'focusin',arrive);
  }
 });
 // II–III. Desktop: each door pins while its arch opens and its copy is choreographed against the scroll.
 mm.add(ctx.cfg.pin?'(min-width: 768px) and (min-height: 600px)':'not all',()=>{
  const extras:Array<()=>void>=[];
  doors.forEach((door,i)=>{
   const tl=gsap.timeline({defaults:{ease:'none'}});
   if(i===0){
    // the dough arch: scales up while its top radius opens into a full arch
    tl.fromTo(door.media,{scale:.72,borderTopLeftRadius:'3rem',borderTopRightRadius:'3rem'},{scale:1,borderTopLeftRadius:'20rem',borderTopRightRadius:'20rem',duration:.6},0);
    copyIn(tl,door,.08,rtl);
    details(tl,door,.08,rtl);
    const stage=ctx.stage;
    if(stage&&stage.particleBudget()>0){
     // flour lifts off the dough as the arch opens, then settles
     const flour=new Particles(stage,'flour',Math.min(360,stage.particleBudget()));
     flour.setIntensity(0);
     const o={v:0};
     tl.to(o,{v:1,duration:.5,onUpdate:()=>flour.setIntensity(o.v)},0).to(o,{v:0,duration:.35,onUpdate:()=>flour.setIntensity(o.v)},.65);
     extras.push(()=>flour.dispose());
    }
   }else{
    // the finish corner: slides in from the inline end; its single large corner (logical start-start) faces the copy in both directions
    tl.fromTo(door.media,{xPercent:rtl?-14:14,scale:.72,borderStartStartRadius:'3rem'},{xPercent:0,scale:1,borderStartStartRadius:'20rem',duration:.7},0);
    dissolve(tl,0,.6);
    copyIn(tl,door,.15,rtl);
    details(tl,door,.15,rtl);
   }
   // a short hold so the finished composition rests before the pin releases
   tl.to({},{duration:.15});
   const st=ScrollTrigger.create({trigger:door.pin,start:'top top',end:coarse()?'+=100%':'+=150%',pin:true,pinSpacing:true,anticipatePin:1,scrub:.6,animation:tl,invalidateOnRefresh:true});
   // keyboard focus inside a door that has not played yet: scroll to its finished, still-pinned composition
   reveal.set(door.copy,()=>{if(st.progress<.9)ctx.scroll.scrollTo(st.start+(st.end-st.start)*.95)});
  });
  return ()=>{reveal.clear();extras.splice(0).forEach(fn=>fn())};
 });
 // Mobile and coarse narrow screens: no pins. A short scrubbed arch morph and batched copy reveals; no skew.
 mm.add(ctx.cfg.pin?'(max-width: 767px), (max-height: 599px)':'all',()=>{
  const reveals=new Map<Element,gsap.core.Timeline>();
  doors.forEach((door,i)=>{
   const morph=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:door.media,start:'top 95%',end:'top 35%',scrub:.6,invalidateOnRefresh:true}});
   if(i===0)morph.fromTo(door.media,{scale:.86,borderTopLeftRadius:'3rem',borderTopRightRadius:'3rem'},{scale:1,borderTopLeftRadius:'12rem',borderTopRightRadius:'12rem',duration:1},0);
   else{
    morph.fromTo(door.media,{scale:.86,borderStartStartRadius:'2rem'},{scale:1,borderStartStartRadius:'8rem',duration:1},0);
    dissolve(morph,.1,.8);
   }
   const tl=gsap.timeline({paused:true});
   copyIn(tl,door,0,rtl);
   details(tl,door,0,rtl);
   tl.timeScale(.55);
   reveals.set(door.copy,tl);
   reveal.set(door.copy,()=>{tl.delay(0).play()});
  });
  ScrollTrigger.batch([...reveals.keys()],{start:'top 85%',once:true,onEnter:batch=>batch.forEach((el,i)=>{reveals.get(el)?.delay(i*.12).play()})});
  return ()=>reveal.clear();
 });
 const refresh=()=>ScrollTrigger.refresh();
 window.addEventListener('resize',refresh);
 window.addEventListener('orientationchange',refresh);
 window.addEventListener('load',refresh,{once:true});
 void document.fonts?.ready.then(refresh);
 return ()=>{
  window.removeEventListener('resize',refresh);
  window.removeEventListener('orientationchange',refresh);
  window.removeEventListener('load',refresh);
  cleanups.splice(0).forEach(fn=>fn());
  mm.revert();
  scope.revert();
  if(home){gsap.killTweensOf(home);home.style.backgroundColor=''}
  ghost?.remove();
  reach?.removeAttribute('data-arm');
  doors.forEach(d=>d.media.removeAttribute('data-gl-live'));
  // Nothing may stay hidden after teardown (pagehide, back/forward cache): clear any transform or visibility left behind.
  // HTML only: the pin glyph's stroke is restored by revert, and parsing an SVG element's transform would itself write an inline origin.
  const touched=[...main.querySelectorAll('.threshold-copy,.threshold-copy *,.door-media,.door-copy *,.reach-copy *')].filter(el=>el instanceof HTMLElement);
  if(touched.length)gsap.set(touched,{clearProps:'opacity,visibility,transform,translate,scale,rotate'});
 };
}
