import depth from '../../media/generated/depth.json';
import plates from '../../media/generated/plates.json';
import layers from '../../media/generated/layers.json';
import motion from '../../media/generated/motion.json';
export type HeroVariant='desktop'|'mobile'|'rtl';
export function selectHeroVariant(width:number,rtl:boolean):HeroVariant{return width<768?'mobile':rtl?'rtl':'desktop'}
export function heroAssets(variant:HeroVariant){
 const key=`hero-${variant}` as const;
 const clip=motion[key];
 const composite=variant==='mobile'?null:{plate:plates[variant==='rtl'?'hero-rtl':'hero-desktop'].src,subject:layers[variant==='rtl'?'croissant-rtl':'croissant'].src,depth:depth[key].src};
 return {variant,poster:clip.source,width:clip.width,height:clip.height,webm:clip.files.webm.src,mp4:clip.files.mp4.src,composite};
}
export function coverScale(viewWidth:number,viewHeight:number,imageWidth:number,imageHeight:number):[number,number]{
 const view=viewWidth/Math.max(1,viewHeight),image=imageWidth/Math.max(1,imageHeight);
 return view>image?[1,image/view]:[view/image,1];
}
export function renderSize(width:number,height:number,dpr:number):[number,number]{
 const scale=Math.min(Math.max(1,dpr),1.5,1920/Math.max(1,width),1080/Math.max(1,height));
 return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];
}
export const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
