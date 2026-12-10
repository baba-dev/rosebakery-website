import {gsap} from 'gsap';
import {settleWithin} from './settle';
import type {Tier} from './capabilities';
export const PRELOAD_CAP_MS=3500;
const SEEN_KEY='rose:seen';
const seen=()=>{try{return sessionStorage.getItem(SEEN_KEY)==='1'}catch{return false}};
const markSeen=()=>{try{sessionStorage.setItem(SEEN_KEY,'1')}catch{/* storage unavailable */}};
const decode=(src:string)=>new Promise<void>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve();img.onerror=()=>reject(new Error('image failed'));img.src=src});
export async function runPreloader(root:HTMLElement,assets:string[],tier:Tier):Promise<'complete'|'timeout'|'skipped'>{
 if(tier==='css'||seen()){document.documentElement.classList.remove('preload-pending');root.remove();return 'skipped'}
 const ball=root.querySelector<HTMLElement>('.r-ball');
 const logo=root.querySelector<HTMLElement>('img');
 root.dataset.active='';
 document.documentElement.classList.remove('preload-pending');
 const html=document.documentElement;
 html.style.overflow='hidden';
 const intro=gsap.timeline();
 if(ball)intro.fromTo(ball,{yPercent:-900,scale:.6},{yPercent:0,scale:1,duration:.9,ease:'bounce.out'});
 if(logo)intro.fromTo(logo,{autoAlpha:0,y:20},{autoAlpha:1,y:0,duration:.7,ease:'power3.out'},.35);
 const minimum=new Promise<void>(resolve=>{intro.eventCallback('onComplete',()=>resolve())});
 const loads=[...assets.map(decode),document.fonts?.ready??Promise.resolve(),minimum];
 const result=await settleWithin(loads,PRELOAD_CAP_MS);
 intro.kill();
 await new Promise<void>(resolve=>{gsap.to(root,{yPercent:-100,duration:.8,ease:'power3.inOut',onComplete:()=>resolve()})});
 delete root.dataset.active;
 gsap.set(root,{clearProps:'all'});
 html.style.overflow='';
 markSeen();
 return result;
}
