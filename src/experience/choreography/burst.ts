import {gsap} from 'gsap';
import type {Ctx} from '../ctx';
// A petal burst on arrival: the stage's petal layer flares, then settles back to its resting drift.
export function petalBurst(ctx:Ctx):void{
 const petals=ctx.stage?.layers.get('petals');
 if(petals){
  const o={e:4,i:1};
  petals.setEnergy(o.e);petals.setIntensity(o.i);
  gsap.to(o,{e:1,i:.55,duration:3,ease:'power2.out',delay:.4,onUpdate:()=>{petals.setEnergy(o.e);petals.setIntensity(o.i)}});
 }
}
