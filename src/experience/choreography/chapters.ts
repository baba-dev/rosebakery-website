import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import type {Ctx,Teardown} from '../ctx';
import {Particles} from '../gl/particles';
type Build=(tl:gsap.core.Timeline,parts:Parts,ctx:Ctx)=>void;
interface Parts {section:HTMLElement;media:HTMLElement;words:Element[];rule:Element|null;body:Element|null}
const coarse=()=>matchMedia('(pointer: coarse)').matches;
function copyIn(tl:gsap.core.Timeline,p:Parts,at:number,rtl:boolean){
 tl.from(p.words,{y:46,autoAlpha:0,stagger:.05,duration:.3,ease:'power3.out'},at);
 if(p.rule)tl.from(p.rule,{scaleX:0,transformOrigin:rtl?'right center':'left center',duration:.2,ease:'power2.out'},at+.25);
 if(p.body)tl.from(p.body,{y:26,autoAlpha:0,duration:.3,ease:'power2.out'},at+.3);
}
const dough:Build=(tl,p,ctx)=>{
 tl.fromTo(p.media,{scale:.72,borderTopLeftRadius:'3rem',borderTopRightRadius:'3rem'},{scale:1,borderTopLeftRadius:'20rem',borderTopRightRadius:'20rem',ease:'none',duration:.6},0);
 copyIn(tl,p,.08,ctx.dir==='rtl');
 const stage=ctx.stage;
 if(stage&&stage.particleBudget()>0){
  const flour=new Particles(stage,'flour',Math.min(360,stage.particleBudget()));
  flour.setIntensity(0);
  const o={v:0};
  tl.to(o,{v:1,duration:.5,ease:'none',onUpdate:()=>flour.setIntensity(o.v)},0).to(o,{v:0,duration:.35,ease:'none',onUpdate:()=>flour.setIntensity(o.v)},.65);
  teardownExtra.push(()=>flour.dispose());
 }
};
const fire:Build=(tl,p,ctx)=>{
 const liq={v:1};
 const stage=ctx.stage;
 let handle:{setUniform(n:string,v:number):void}|null=null;
 const off=stage?.withPlane(p.media,h=>{handle=h;h.setUniform('uLiquid',liq.v)});
 if(off)teardownExtra.push(off);
 tl.to(liq,{v:0,duration:.6,ease:'none',onUpdate:()=>handle?.setUniform('uLiquid',liq.v)},0);
 tl.fromTo(p.media,{scale:1.12},{scale:1,ease:'none',duration:1},0);
 copyIn(tl,p,.3,ctx.dir==='rtl');
};
const finish:Build=(tl,p,ctx)=>{
 const side=ctx.dir==='rtl'?'borderStartEndRadius':'borderStartStartRadius';
 tl.fromTo(p.media,{xPercent:ctx.dir==='rtl'?-14:14,scale:.78,[side]:'2rem'},{xPercent:0,scale:1,[side]:'22rem',ease:'none',duration:.7},0);
 copyIn(tl,p,.15,ctx.dir==='rtl');
};
const teardownExtra:Array<()=>void>=[];
export function mount(ctx:Ctx):Teardown{
 if(!ctx.cfg.pin)return ()=>{};
 const specs:Array<[string,Build]>=[['dough',dough],['fire',fire],['finish',finish]];
 const home=document.querySelector<HTMLElement>('.home');
 const scope=gsap.context(()=>{
  for(const [name,build] of specs){
   const section=document.querySelector<HTMLElement>(`#chapter-${name}`);
   const pin=section?.querySelector<HTMLElement>('.chapter-pin');
   const media=section?.querySelector<HTMLElement>('.chapter-media');
   if(!section||!pin||!media)continue;
   media.setAttribute('data-gl-live','');
   const parts:Parts={section,media,words:[...section.querySelectorAll('h2 .w')],rule:section.querySelector('.rule'),body:section.querySelector('.sp')};
   const tl=gsap.timeline({defaults:{ease:'none'}});
   build(tl,parts,ctx);
   ScrollTrigger.create({trigger:pin,start:'top top',end:coarse()?'+=100%':'+=150%',pin:true,pinSpacing:true,anticipatePin:1,scrub:.6,animation:tl,invalidateOnRefresh:true});
   if(name==='finish'&&home){
    const cs=getComputedStyle(home);
    const cream=cs.getPropertyValue('--cream').trim()||'#f2e8cf',ivory=cs.getPropertyValue('--ivory').trim()||'#f8f5ec';
    ScrollTrigger.create({trigger:section,start:'top 75%',end:'bottom 25%',onToggle:self=>{gsap.to(home,{backgroundColor:self.isActive?cream:ivory,duration:.8,overwrite:true})}});
   }
  }
 });
 const refresh=()=>ScrollTrigger.refresh();
 window.addEventListener('resize',refresh);
 window.addEventListener('orientationchange',refresh);
 window.addEventListener('load',refresh,{once:true});
 void document.fonts?.ready.then(refresh);
 return ()=>{
  window.removeEventListener('resize',refresh);
  window.removeEventListener('orientationchange',refresh);
  teardownExtra.splice(0).forEach(fn=>fn());
  scope.revert();
  if(home)home.style.backgroundColor='';
 };
}
