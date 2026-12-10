import {Texture} from 'ogl';
import type {OGLRenderingContext} from 'ogl';
const caches=new WeakMap<object,Map<string,Promise<Texture>>>();
async function fetchImage(src:string):Promise<HTMLImageElement>{
 const img=new Image();
 img.decoding='async';
 img.src=src;
 await img.decode();
 return img;
}
const abortError=()=>new DOMException('Texture load aborted','AbortError');
export function loadTexture(gl:OGLRenderingContext,src:string,signal?:AbortSignal):Promise<Texture>{
 let map=caches.get(gl);
 if(!map){map=new Map();caches.set(gl,map)}
 let pending=map.get(src);
 if(!pending){
  const store=map;
  pending=fetchImage(src).then(image=>new Texture(gl,{image,generateMipmaps:false,minFilter:gl.LINEAR,magFilter:gl.LINEAR}));
  pending.catch(()=>store.delete(src));
  store.set(src,pending);
 }
 if(!signal)return pending;
 const shared=pending;
 return new Promise<Texture>((resolve,reject)=>{
  if(signal.aborted)return reject(abortError());
  const onAbort=()=>reject(abortError());
  signal.addEventListener('abort',onAbort,{once:true});
  shared.then(resolve,reject).finally(()=>signal.removeEventListener('abort',onAbort));
 });
}
export function clearTextures(gl:OGLRenderingContext):void{caches.delete(gl)}
