// Pure tier selection (no relative imports). readEnv is the only browser-facing function.
export type Tier='full'|'lite'|'dom'|'css';
export interface Env {reducedMotion:boolean;saveData:boolean;webgl:boolean;deviceMemory?:number;cores?:number;width:number;coarsePointer:boolean}
export interface TierConfig {dprCap:number;particles:number;distortion:boolean;pin:boolean;lenis:boolean;gl:boolean}
export function selectTier(env:Env):Tier{
 if(env.reducedMotion||env.saveData)return 'css';
 if(!env.webgl)return 'dom';
 const weak=(env.coarsePointer&&env.width<768)||(env.deviceMemory!==undefined&&env.deviceMemory<=4)||(env.cores!==undefined&&env.cores<=4);
 return weak?'lite':'full';
}
const CONFIG:Record<Tier,TierConfig>={
 full:{dprCap:1.5,particles:1200,distortion:true,pin:true,lenis:true,gl:true},
 lite:{dprCap:1.25,particles:300,distortion:false,pin:true,lenis:true,gl:true},
 dom:{dprCap:1,particles:0,distortion:false,pin:true,lenis:true,gl:false},
 css:{dprCap:1,particles:0,distortion:false,pin:false,lenis:false,gl:false}
};
export const tierConfig=(tier:Tier):TierConfig=>({...CONFIG[tier]});
function probeWebGL():boolean{
 try{
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
  if(!gl)return false;
  (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
  return true;
 }catch{return false}
}
export function readEnv(win:Window):Env{
 const nav=win.navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
 return {
  reducedMotion:win.matchMedia('(prefers-reduced-motion: reduce)').matches,
  saveData:!!nav.connection?.saveData,
  webgl:probeWebGL(),
  deviceMemory:nav.deviceMemory,
  cores:nav.hardwareConcurrency,
  width:win.innerWidth,
  coarsePointer:win.matchMedia('(pointer: coarse)').matches
 };
}
