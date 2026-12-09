// Document-local ownership only. Do not persist or broadcast across tabs.
const EVENT='rose:cinematic-intent';
export function claimScene(id:string){document.dispatchEvent(new CustomEvent(EVENT,{detail:id}))}
export function onOtherScene(id:string,stop:()=>void){
 const handler=(event:Event)=>{if(event instanceof CustomEvent&&typeof event.detail==='string'&&event.detail!==id)stop()};
 document.addEventListener(EVENT,handler);return ()=>document.removeEventListener(EVENT,handler);
}
