import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
function makeEffects(){
 const u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
 const concat=(...a)=>{const out=new Uint8Array(a.reduce((s,x)=>s+x.length,0));let i=0;for(const x of a){out.set(x,i);i+=x.length}return out};
 const crc=a=>{let c=0xffffffff;for(const b of a){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0};
 const chunk=(type,data)=>{const tag=Uint8Array.from([...type].map(c=>c.charCodeAt(0)));const block=concat(tag,data);return concat(u32(data.length),block,u32(crc(block)))};
 function png(w,h,fn){const raw=new Uint8Array(h*(1+w*4));for(let y=0;y<h;y++)for(let x=0;x<w;x++)raw.set(fn(x,y,w,h),y*(1+w*4)+1+x*4);
  let a=1,b=0;for(const n of raw){a=(a+n)%65521;b=(b+a)%65521}
  const parts=[Uint8Array.from([0x78,0x01])];for(let i=0;i<raw.length;i+=65535){const bytes=raw.subarray(i,Math.min(raw.length,i+65535)),n=bytes.length,inv=(~n)&65535;parts.push(Uint8Array.from([i+n===raw.length?1:0,n&255,n>>>8,inv&255,inv>>>8]),bytes)}
  parts.push(Uint8Array.from(u32((b<<16)|a)));
  return concat([137,80,78,71,13,10,26,10],chunk('IHDR',Uint8Array.from([...u32(w),...u32(h),8,6,0,0,0])),chunk('IDAT',concat(...parts)),chunk('IEND',new Uint8Array()));
 }
 const byte=x=>Math.max(0,Math.min(255,Math.round(x))),tau=Math.PI*2;
 const noise=(x,y)=>{let n=Math.imul(x+137,374761393)^Math.imul(y+79,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const particle=(kind)=>(x,y,w,h)=>{const u=(2*(x+.5)/w-1),v=(2*(y+.5)/h-1),r=Math.hypot(u,v),angle=Math.atan2(v,u),n=noise(x,y);let alpha=0,rgb=[255,249,232];
 if(kind==='flour'){alpha=Math.exp(-r*r*7)*Math.max(0,1-r)*(.7+.3*n)*255}
 if(kind==='sugar'){const d=Math.abs(u)+Math.abs(v);alpha=Math.max(0,1-d*1.5)**1.5*255;rgb=[255,252,242]}
 if(kind==='crumb'){const edge=.57+.09*Math.sin(angle*5+.4)+.07*Math.cos(angle*9-.7);alpha=Math.max(0,Math.min(1,(edge-r)*w*.5))*255;rgb=[byte(191+35*n+24*(-v)),byte(123+38*n+22*(-v)),byte(59+29*n+14*(-v))]}
 return [...rgb,byte(alpha)]};
 const wind=(x,y,w,h)=>{const u=x/w*tau,v=y/h*tau;const a=.47*Math.sin(2*u+v)+.25*Math.cos(3*v-u)+.14*Math.sin(5*u+3*v);const b=.44*Math.cos(u-2*v)+.23*Math.sin(4*u+v)+.13*Math.cos(3*u-5*v);return[byte(127.5+125*a),byte(127.5+125*b),128,255]};
 return Object.fromEntries([['flour',64,64,particle('flour'),'procedural-alpha'],['sugar',64,64,particle('sugar'),'procedural-alpha'],['crumb',64,64,particle('crumb'),'procedural-alpha'],['wind-rg',128,128,wind,'procedural-tileable-rg-displacement']].map(([id,w,h,fn,kind])=>[id,{bytes:png(w,h,fn),width:w,height:h,kind}]));
}
const check=process.argv.includes('--check');const manifest={};for(const [id,v] of Object.entries(makeEffects())){const path='public/media/effects/'+id+'.png';if(check){assert.deepEqual(readFileSync(path),Buffer.from(v.bytes),path)}else{mkdirSync('public/media/effects',{recursive:true});writeFileSync(path,v.bytes)}manifest[id]={src:'/media/effects/'+id+'.png',width:v.width,height:v.height,bytes:v.bytes.length,kind:v.kind};}const output=JSON.stringify(manifest,null,2)+'\n';if(check)assert.equal(readFileSync('media/generated/effects.json','utf8'),output);else writeFileSync('media/generated/effects.json',output);console.log('Verified four deterministic procedural effect textures');
