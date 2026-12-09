import depth from '../../media/generated/depth.json';
import motion from '../../media/generated/motion.json';
export type BakeryVariant='desktop'|'mobile';
export const selectBakeryVariant=(width:number):BakeryVariant=>width<768?'mobile':'desktop';
export function bakeryAssets(variant:BakeryVariant){
 const key=`bakery-${variant}` as const;
 const clip=motion[key];
 return {variant,poster:clip.source,width:clip.width,height:clip.height,webm:clip.files.webm.src,mp4:clip.files.mp4.src,depth:depth[key].src,depthWidth:depth[key].width,depthHeight:depth[key].height};
}
