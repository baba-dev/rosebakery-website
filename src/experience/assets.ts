import type {SceneId} from '../content/media.ts';
export type DepthVariant='desktop'|'mobile'|'rtl';
// Depth maps live at /media/depth/<scene>/<variant>.png (see media/generated/depth.json); only hero ships an rtl map.
const AVAILABLE:Record<SceneId,DepthVariant[]>={
 hero:['desktop','mobile','rtl'],story:['desktop','mobile'],pastry:['desktop','mobile'],
 bakery:['desktop','mobile'],ingredients:['desktop','mobile'],finale:['desktop','mobile']
};
export function depthFor(scene:SceneId,variant:DepthVariant):string|null{
 return AVAILABLE[scene]?.includes(variant)?`/media/depth/${scene}/${variant}.png`:null;
}
