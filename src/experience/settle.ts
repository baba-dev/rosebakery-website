// Pure: resolves 'complete' once every task has settled (resolved or rejected), or 'timeout' after capMs.
export function settleWithin(tasks:Promise<unknown>[],capMs:number):Promise<'complete'|'timeout'>{
 let timer:ReturnType<typeof setTimeout>;
 const cap=new Promise<'timeout'>(resolve=>{timer=setTimeout(()=>resolve('timeout'),capMs)});
 const done=Promise.allSettled(tasks).then(()=>'complete' as const);
 return Promise.race([done,cap]).finally(()=>clearTimeout(timer));
}
