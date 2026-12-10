import {gsap} from 'gsap';
import type {Ctx,Teardown} from '../ctx';
export function mount(ctx:Ctx):Teardown{
 const hero=document.querySelector<HTMLElement>('#hero');
 if(!hero)return ()=>{};
 const scope=gsap.context(()=>{
  const words=hero.querySelectorAll('h1 .w');
  const fades=hero.querySelectorAll('.eyebrow,.lede,.cta-row');
  const enter=ctx.dir==='rtl'?14:-14;
  gsap.set(words,{yPercent:115,xPercent:enter});
  gsap.set(fades,{autoAlpha:0,y:28});
  const intro=gsap.timeline({paused:true})
   .to(words,{yPercent:0,xPercent:0,duration:1.15,stagger:.07,ease:'expo.out'})
   .to(fades,{autoAlpha:1,y:0,duration:.9,stagger:.12,ease:'power3.out'},.45);
  void ctx.ready.then(()=>intro.play());
  const ball=hero.querySelector('.hero-ball');
  if(ball){
   const hop=gsap.timeline({repeat:-1,defaults:{ease:'power2.out'}});
   hop.to(ball,{x:-70,y:-150,scaleY:1.12,scaleX:.9,duration:.9})
    .to(ball,{x:20,y:0,scaleY:.8,scaleX:1.2,duration:.7,ease:'bounce.out'})
    .to(ball,{x:80,y:-90,scaleY:1.1,scaleX:.92,duration:.75})
    .to(ball,{x:0,y:0,scaleY:.85,scaleX:1.15,duration:.65,ease:'bounce.out'});
  }
  const badge=hero.querySelector('.badge');
  const spin=badge?gsap.to(badge,{rotation:360,duration:18,ease:'none',repeat:-1}):null;
  const track=document.querySelector<HTMLElement>('.ticker-track');
  const march=track?gsap.to(track,{xPercent:-50,duration:30,ease:'none',repeat:-1}):null;
  const off=ctx.scroll.onScroll((_y,v)=>{
   const boost=1+Math.min(Math.abs(v)/5,8);
   march?.timeScale(boost);spin?.timeScale(1+Math.min(Math.abs(v)/8,5));
  });
  const settle=()=>{
   if(march)march.timeScale(march.timeScale()+(1-march.timeScale())*.05);
   if(spin)spin.timeScale(spin.timeScale()+(1-spin.timeScale())*.05);
  };
  gsap.ticker.add(settle);
  gsap.to(hero.querySelector('.hero-copy'),{yPercent:-14,autoAlpha:.15,ease:'none',scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true}});
  return ()=>{off();gsap.ticker.remove(settle)};
 },hero);
 return ()=>scope.revert();
}
