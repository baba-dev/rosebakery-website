import manifest from '../../media/generated/manifest.json';
export type SceneId='hero'|'story'|'pastry'|'bakery'|'ingredients'|'finale';
export interface MediaSource {src:string;width:number;height:number;focalPoint:[number,number];srcset?:string;avifSrcset?:string;type?:string}
export interface SceneMedia {id:SceneId;status:'placeholder'|'generated'|'approved';decorative:boolean;alt:string;desktop:MediaSource;mobile:MediaSource;rtl?:MediaSource;tablet?:MediaSource;rtlFocalPoint?:[number,number];poster?:string;video?:{webm?:string;mp4?:string}}
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const local=(value:unknown):value is string=>typeof value==='string'&&/^\/media\/scenes\/[a-z0-9-]+\/[a-z0-9-]+\.(webp|avif)$/.test(value);
const finite=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
function source(value:unknown):MediaSource {
 if(!isRecord(value))throw Error('Invalid media source');
 const {src,width,height,focalPoint,srcset,avifSrcset}=value;
 if(!local(src)||!finite(width)||!finite(height)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||!Array.isArray(focalPoint)||focalPoint.length!==2||!focalPoint.every(n=>finite(n)&&n>=0&&n<=100))throw Error('Invalid media dimensions or focal point');
 function candidates(value:unknown,format:string){if(typeof value!=='string'||!value.split(', ').every(s=>{const [path,descriptor]=s.split(' ');return local(path)&&path.endsWith('.'+format)&&/^\d+w$/.test(descriptor)}))throw Error('Invalid '+format+' candidates');return value}
 return {src,width,height,focalPoint:[focalPoint[0],focalPoint[1]],srcset:candidates(srcset,'webp'),avifSrcset:candidates(avifSrcset,'avif')};
}
function make(id:SceneId,focus:[number,number]):SceneMedia {
 const generated:unknown=manifest;
 if(!isRecord(generated))throw Error('Invalid media manifest');
 const entry=generated[id];
 if(entry===undefined)return {id,status:'placeholder',decorative:true,alt:'',desktop:{src:`/media/placeholders/${id}.svg`,width:1200,height:700,focalPoint:focus},mobile:{src:`/media/placeholders/${id}.svg`,width:1200,height:700,focalPoint:focus}};
 if(!isRecord(entry)||entry.id!==id||entry.status!=='generated'||typeof entry.decorative!=='boolean'||typeof entry.alt!=='string')throw Error('Invalid generated scene '+id);
 return {id,status:'generated',decorative:entry.decorative,alt:entry.alt,desktop:source(entry.desktop),mobile:source(entry.mobile),...(entry.rtl?{rtl:source(entry.rtl)}:{})};
}
export const media={hero:make('hero',[72,62]),story:make('story',[50,55]),pastry:make('pastry',[62,60]),bakery:make('bakery',[62,55]),ingredients:make('ingredients',[30,55]),finale:make('finale',[50,55])};
