export interface LocalVideoAsset {poster:string;webm:string;mp4:string}
export function releaseLocalVideo(video:HTMLVideoElement){video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();video.remove()}
export function prepareLocalVideo(asset:LocalVideoAsset,signal:AbortSignal,className:string):Promise<HTMLVideoElement>{
 return new Promise((resolve,reject)=>{
  const video=document.createElement('video');video.className=className;video.setAttribute('aria-hidden','true');video.tabIndex=-1;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.preload='none';video.poster=asset.poster;
  const sources=video.canPlayType('video/webm; codecs="vp9"')?[asset.webm,asset.mp4]:[asset.mp4,asset.webm];let index=0,timer=0;
  const cleanup=()=>{window.clearTimeout(timer);video.removeEventListener('loadeddata',ready);video.removeEventListener('error',retry);signal.removeEventListener('abort',abort)};
  const abort=()=>{cleanup();releaseLocalVideo(video);reject(new DOMException('Aborted','AbortError'))};
  const fail=()=>{cleanup();releaseLocalVideo(video);reject(Error('Scene video unavailable'))};
  const ready=()=>{cleanup();resolve(video)};
  const retry=()=>{window.clearTimeout(timer);if(index>=sources.length){fail();return}video.src=sources[index++];video.preload='auto';video.load();timer=window.setTimeout(retry,10000)};
  if(signal.aborted){abort();return}
  signal.addEventListener('abort',abort,{once:true});video.addEventListener('loadeddata',ready);video.addEventListener('error',retry);retry();
 });
}
