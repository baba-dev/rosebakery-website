import manifest from '../../media/generated/manifest.json';
export type SceneId='hero'|'story'|'pastry'|'bakery'|'ingredients'|'finale';
export interface MediaSource {src:string;width:number;height:number;focalPoint:[number,number];srcset?:string;avifSrcset?:string;type?:string}
export interface SceneMedia {id:SceneId;status:'placeholder'|'generated'|'approved';decorative:boolean;alt:string;desktop:MediaSource;mobile:MediaSource;rtl?:MediaSource;tablet?:MediaSource;rtlFocalPoint?:[number,number];poster?:string;video?:{webm?:string;mp4?:string}}
const generated=manifest as Partial<Record<SceneId,SceneMedia>>;
const make=(id:SceneId,focus:[number,number]):SceneMedia=>generated[id]??({id,status:'placeholder',decorative:true,alt:'',desktop:{src:`/media/placeholders/${id}.svg`,width:1200,height:700,focalPoint:focus},mobile:{src:`/media/placeholders/${id}.svg`,width:1200,height:700,focalPoint:focus}});
export const media={hero:make('hero',[72,62]),story:make('story',[50,55]),pastry:make('pastry',[62,60]),bakery:make('bakery',[62,55]),ingredients:make('ingredients',[30,55]),finale:make('finale',[50,55])};
