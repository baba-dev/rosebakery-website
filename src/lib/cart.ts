import {isOrderable,type Product} from '../content/catalogue.ts';
export type Lines=Record<string,number>;
export type ResolvedLine={product:Product;qty:number;lineBaisa:number};
export const MAX_QTY=99;
export const CART_KEY='rose:cart:v1';
const clamp=(n:number)=>Math.min(MAX_QTY,Math.floor(n));
export function setQty(lines:Lines,slug:string,qty:number):Lines{
 const next={...lines};
 if(!Number.isFinite(qty)||qty<1)delete next[slug];else next[slug]=clamp(qty);
 return next;
}
export const addItem=(lines:Lines,slug:string,by=1):Lines=>setQty(lines,slug,(lines[slug]??0)+by);
export const removeItem=(lines:Lines,slug:string):Lines=>setQty(lines,slug,0);
export const count=(lines:Lines):number=>Object.values(lines).reduce((a,b)=>a+b,0);
export function resolve(lines:Lines,catalogue:Product[],number?:string|null):ResolvedLine[]{
 const out:ResolvedLine[]=[];
 for(const product of catalogue){
  const qty=lines[product.slug];
  if(!qty||!isOrderable(product,number))continue;
  out.push({product,qty,lineBaisa:Math.round(product.price!.amount*1000)*qty});
 }
 return out;
}
export const totalBaisa=(lines:ResolvedLine[]):number=>lines.reduce((a,l)=>a+l.lineBaisa,0);
export const baisaToOmr=(b:number):number=>b/1000;
export function loadLines(storage:Pick<Storage,'getItem'>|null):Lines{
 try{
  const raw=storage?.getItem(CART_KEY);
  const data=raw?JSON.parse(raw):null;
  if(!data||typeof data!=='object'||Array.isArray(data))return {};
  const out:Lines={};
  for(const [slug,qty] of Object.entries(data))if(Number.isInteger(qty)&&(qty as number)>=1&&(qty as number)<=MAX_QTY)out[slug]=qty as number;
  return out;
 }catch{return {}}
}
export function saveLines(storage:Pick<Storage,'setItem'|'removeItem'>|null,lines:Lines):void{
 try{if(Object.keys(lines).length)storage?.setItem(CART_KEY,JSON.stringify(lines));else storage?.removeItem(CART_KEY)}catch{}
}
