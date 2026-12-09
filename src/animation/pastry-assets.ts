import depth from '../../media/generated/depth.json';
import motion from '../../media/generated/motion.json';
import effects from '../../media/generated/effects.json';
import layers from '../../media/generated/layers.json';
import plates from '../../media/generated/plates.json';
export type PastryVariant='desktop'|'mobile';
export const selectPastryVariant=(width:number):PastryVariant=>width<768?'mobile':'desktop';
export function pastryAssets(variant:PastryVariant){
 const key=`pastry-${variant}` as const;
 const clip=motion[key];
 return {variant,poster:clip.source,width:clip.width,height:clip.height,webm:clip.files.webm.src,mp4:clip.files.mp4.src,depth:depth[key].src,sugar:effects.sugar.src,composite:variant==='desktop'?{plate:plates['pastry-desktop'].src,danish:layers.danish.src,blossoms:layers.blossoms.src}:null};
}
