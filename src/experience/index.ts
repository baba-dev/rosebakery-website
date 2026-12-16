import {readEnv,selectTier,tierConfig} from './capabilities';
import {createScroll} from './scroll';
import {runPreloader} from './preload';
import {mountStage} from './gl/mount';
import {mount as mountHero} from './choreography/hero';
import {mount as mountChapters} from './choreography/chapters';
import {mount as mountCollection} from './choreography/collection';
import {mount as mountFinale} from './choreography/finale';
import {mount as mountVisit} from './choreography/visit';
import {pageModules,pageOf} from './pages';
import type {Ctx,Teardown} from './ctx';
export type {Ctx,Teardown};
const mounts:Record<string,(ctx:Ctx)=>Teardown>={
 hero:mountHero,chapters:mountChapters,collection:mountCollection,finale:mountFinale,
 visit:mountVisit,
 fab:()=>()=>{}// replaced by the floating WhatsApp button module in Task 7
};
export async function boot():Promise<void>{
 const root=document.documentElement;
 const main=document.querySelector<HTMLElement>('main[data-experience]');
 if(!main)return;
 const teardowns:Teardown[]=[];
 try{
  const tier=selectTier(readEnv(window));
  const cfg=tierConfig(tier);
  if(tier==='css'){root.classList.remove('preload-pending');main.dataset.experience='css';return}
  root.classList.add('js-experience');
  const scroll=createScroll(cfg);
  teardowns.push(()=>scroll.destroy());
  let release:()=>void=()=>{};
  const ready=new Promise<void>(resolve=>{release=resolve});
  const ctx:Ctx={tier,cfg,stage:null,scroll,locale:root.lang==='ar'?'ar':'en',dir:root.dir==='rtl'?'rtl':'ltr',ready};
  let preloading=false;
  let pendingHash:string|null=null;
  const onClick=(event:MouseEvent)=>{
   const link=(event.target as Element|null)?.closest<HTMLAnchorElement>('a[href^="#"]');
   if(!link||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.button!==0)return;
   const hash=link.getAttribute('href')??'';
   if(hash.length<2||!document.querySelector(hash))return;
   event.preventDefault();
   history.pushState(null,'',hash);
   if(preloading){pendingHash=hash;return}
   ctx.scroll.scrollTo(hash);
  };
  if(cfg.gl){
   const mounted=mountStage(cfg,scroll,ctx.dir);
   if(mounted){ctx.stage=mounted.stage;teardowns.push(mounted.teardown)}
   else main.dataset.experience='dom';
  }
  document.addEventListener('click',onClick);
  teardowns.push(()=>document.removeEventListener('click',onClick));
  window.addEventListener('pagehide',()=>teardowns.splice(0).reverse().forEach(t=>t()),{once:true});
  if(main.dataset.experience!=='dom')main.dataset.experience=tier;
  for(const name of pageModules[pageOf(main)]){try{teardowns.push(mounts[name](ctx))}catch{/* module failure leaves the static page for that block */}}
  const preloader=document.querySelector<HTMLElement>('[data-preloader]');
  const heroImage=document.querySelector<HTMLImageElement>('#hero img');
  if(preloader){
   preloading=true;
   scroll.lenis?.stop();
   const assets=[heroImage?.currentSrc||heroImage?.src||'','/brand/rose-logo-transparent.webp'].filter(Boolean);
   await runPreloader(preloader,assets,tier);
   preloading=false;
   scroll.lenis?.start();
   if(pendingHash){scroll.scrollTo(pendingHash);pendingHash=null}
  }
  release();
 }catch{
  teardowns.splice(0).reverse().forEach(t=>{try{t()}catch{/* keep static page */}});
  root.classList.remove('js-experience','preload-pending');
  root.style.overflow='';
  document.querySelector('[data-preloader]')?.remove();
  main.dataset.experience='static';
 }
}
