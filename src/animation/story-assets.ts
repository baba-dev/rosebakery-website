import depth from '../../media/generated/depth.json';
import motion from '../../media/generated/motion.json';
import effects from '../../media/generated/effects.json';
export type StoryVariant='desktop'|'mobile';
export const selectStoryVariant=(width:number):StoryVariant=>width<768?'mobile':'desktop';
export function storyAssets(variant:StoryVariant){
 const key=`story-${variant}` as const;
 const clip=motion[key];
 return {variant,poster:clip.source,width:clip.width,height:clip.height,webm:clip.files.webm.src,mp4:clip.files.mp4.src,depth:depth[key].src,flour:effects.flour.src};
}
