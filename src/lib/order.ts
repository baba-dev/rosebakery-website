import {site,type Locale} from '../content/site.ts';
import {formatOmr} from '../content/menu.ts';
export const LIMITS={name:60,pickup:60,note:300,maxUrl:4000};
export type OrderDraft={ref:string;locale:Locale;lines:{name:Record<Locale,string>;qty:number;unitBaisa:number}[];totalBaisa:number;customer:{name:string;branchId:string;pickup:string;note:string}};
export type OrderSink=(draft:OrderDraft)=>void|Promise<void>;
const copy={
 en:{hello:'Hello Rose Bakery! New pickup order',total:'Total',tax:'excl. tax',name:'Name',branch:'Branch',pickup:'Pickup',note:'Note',asap:'As soon as possible'},
 ar:{hello:'مرحباً روز بيكري! طلب استلام جديد',total:'الإجمالي',tax:'غير شامل الضريبة',name:'الاسم',branch:'الفرع',pickup:'وقت الاستلام',note:'ملاحظة',asap:'في أقرب وقت'}
} as const;
const ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function newOrderRef(rand:()=>number=Math.random):string{
 let s='RB-';for(let i=0;i<4;i++)s+=ALPHABET[Math.min(ALPHABET.length-1,Math.floor(rand()*ALPHABET.length))];
 return s;
}
export const defaultPickup=(locale:Locale):string=>copy[locale].asap;
/** One flat line of plain text: newlines become spaces, WhatsApp formatting characters are removed, length capped by code point. */
export function sanitize(text:string,max:number):string{
 return Array.from(text.replace(/[*_~`]/g,'').replace(/\s+/g,' ').trim()).slice(0,max).join('').trim();
}
const qtyText=(n:number,locale:Locale)=>locale==='ar'?new Intl.NumberFormat('ar-OM-u-nu-arab',{useGrouping:false}).format(n):String(n);
export function buildMessage(d:OrderDraft):string{
 const t=copy[d.locale],c=d.customer;
 const branch=site.branches.find(b=>b.id===c.branchId)?.name[d.locale]??c.branchId;
 const out=[`${t.hello} ${d.ref}:`,
  ...d.lines.map(l=>`${qtyText(l.qty,d.locale)} × ${l.name[d.locale]} — ${formatOmr(l.unitBaisa*l.qty/1000,d.locale)}`),
  `${t.total}: ${formatOmr(d.totalBaisa/1000,d.locale)} (${t.tax})`,
  `${t.name}: ${sanitize(c.name,LIMITS.name)}`,
  `${t.branch}: ${branch}`,
  `${t.pickup}: ${sanitize(c.pickup,LIMITS.pickup)||t.asap}`];
 const note=sanitize(c.note,LIMITS.note);
 if(note)out.push(`${t.note}: ${note}`);
 return out.join('\n');
}
export function whatsappOrderUrl(d:OrderDraft,number:string|null|undefined=site.whatsapp):string|null{
 if(!number||!/^\d{8,15}$/.test(number))return null;
 const url='https://wa.me/'+number+'?text='+encodeURIComponent(buildMessage(d));
 return url.length>LIMITS.maxUrl?null:url;
}
/** Builds the WhatsApp link and opens it. Sinks (the future order log) run alongside and can never block or break the hand-off. */
export function submitOrder(d:OrderDraft,deps:{open:(url:string)=>void;sinks?:OrderSink[]}):string|null{
 const url=whatsappOrderUrl(d);
 if(!url)return null;
 for(const sink of deps.sinks??[]){try{Promise.resolve(sink(d)).catch(()=>{})}catch{}}
 deps.open(url);
 return url;
}
