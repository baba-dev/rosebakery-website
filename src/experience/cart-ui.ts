import {site,type Locale} from '../content/site.ts';
import type {Product} from '../content/catalogue.ts';
import {formatOmr} from '../content/menu.ts';
import {loadLines,saveLines,addItem,setQty,removeItem,count,resolve,totalBaisa,CART_KEY,type Lines} from '../lib/cart.ts';
import {newOrderRef,submitOrder,type OrderDraft} from '../lib/order.ts';
type I18n={qty:string;added:string;remove:string;open:string;items1:string;itemsN:string};
const fill=(tpl:string,vars:Record<string,string|number>)=>tpl.replace(/\{(\w+)\}/g,(_,k)=>String(vars[k]));
const json=<T,>(sel:string):T=>JSON.parse(document.querySelector(sel)!.textContent!);
/** Mounts the cart: add buttons, header count and the checkout dialog. Returns a teardown. */
export function mountCart():()=>void{
 const panel=document.querySelector<HTMLDialogElement>('[data-cart-panel]');
 if(!panel)return ()=>{};
 const locale:Locale=document.documentElement.lang==='ar'?'ar':'en';
 const t=json<I18n>('[data-cart-i18n]');
 const catalogue=json<Product[]>('[data-cart-catalogue]');
 const q=<E extends Element>(sel:string)=>panel.querySelector<E>(sel)!;
 const listEl=q<HTMLUListElement>('[data-cart-lines]'),emptyEl=q<HTMLElement>('[data-cart-empty]'),totalEl=q('[data-cart-total]'),form=q<HTMLFormElement>('[data-cart-form]'),sendBtn=q<HTMLButtonElement>('[data-cart-send]'),errorEl=q<HTMLElement>('[data-cart-error]');
 const titleEl=q<HTMLElement>('#cart-title');
 const live=document.querySelector<HTMLElement>('[data-cart-live]');
 const openers=[...document.querySelectorAll<HTMLElement>('[data-cart-open]')];
 const store=(()=>{try{return window.localStorage}catch{return null}})();
 const numberOk=/^\d{8,15}$/.test(site.whatsapp??'');
 const prune=(l:Lines):Lines=>Object.fromEntries(resolve(l,catalogue).map(r=>[r.product.slug,r.qty]));
 let lines=prune(loadLines(store));
 const itemsText=(n:number)=>n===1?t.items1:fill(t.itemsN,{c:n});
 function render(){
  const rows=resolve(lines,catalogue),n=count(lines);
  const active=document.activeElement as HTMLElement|null;
  const keep=active&&listEl.contains(active)?{slug:active.dataset.slug??'',act:active.dataset.act??''}:null;
  listEl.replaceChildren(...rows.map(r=>{
   const li=document.createElement('li');li.className='cart-line';li.dataset.slug=r.product.slug;
   const name=document.createElement('span');name.textContent=r.product.name[locale];
   const price=document.createElement('strong');price.textContent=formatOmr(r.lineBaisa/1000,locale);
   const ctl=document.createElement('div');ctl.className='cart-line-ctl';
   const btn=(act:string,label:string,text:string,cls='')=>{const b=document.createElement('button');b.type='button';b.dataset.act=act;b.dataset.slug=r.product.slug;b.setAttribute('aria-label',label);b.textContent=text;if(cls)b.className=cls;return b};
   const lbl=fill(t.qty,{n:r.product.name[locale]});
   const qty=document.createElement('span');qty.textContent=new Intl.NumberFormat(locale==='ar'?'ar-OM-u-nu-arab':'en',{useGrouping:false}).format(r.qty);
   ctl.append(btn('dec','− '+lbl,'−'),qty,btn('inc','+ '+lbl,'+'),btn('rm',t.remove+' '+r.product.name[locale],t.remove,'cart-rm'));
   li.append(name,price,ctl);return li;
  }));
  emptyEl.hidden=rows.length>0;listEl.hidden=rows.length===0;
  if(keep){(listEl.querySelector<HTMLElement>(`[data-slug="${CSS.escape(keep.slug)}"][data-act="${keep.act}"]`)??listEl.querySelector<HTMLElement>('[data-act]')??titleEl)?.focus()}
  totalEl.textContent=formatOmr(totalBaisa(rows)/1000,locale);
  sendBtn.disabled=rows.length===0||!numberOk;
  for(const o of openers){
   o.hidden=o.classList.contains('cart-fab')&&n===0;const badge=o.querySelector<HTMLElement>('[data-cart-count]');
   if(badge){badge.textContent=n?new Intl.NumberFormat(locale==='ar'?'ar-OM-u-nu-arab':'en').format(n):''}
   o.setAttribute('aria-label',n?`${t.open} (${itemsText(n)})`:t.open);
  }
 }
 function set(next:Lines){lines=next;saveLines(store,lines);render()}
 const onClick=(e:MouseEvent)=>{
  const el=e.target as Element|null;if(!el?.closest)return;
  const add=el.closest<HTMLElement>('[data-cart-add]');
  if(add){
   const slug=add.dataset.cartAdd!,p=catalogue.find(x=>x.slug===slug);if(!p)return;
   set(addItem(lines,slug));if(live)live.textContent=fill(t.added,{n:p.name[locale]});return;
  }
  if(el.closest('[data-cart-open]')){render();if(!panel.open)panel.showModal();return}
  if(el.closest('[data-cart-close]')||el===panel){panel.close();return}
  const act=el.closest<HTMLElement>('[data-act]');
  if(act&&panel.contains(act)){
   const slug=act.dataset.slug!,cur=lines[slug]??0;
   set(act.dataset.act==='inc'?setQty(lines,slug,cur+1):act.dataset.act==='dec'?setQty(lines,slug,cur-1):removeItem(lines,slug));
  }
 };
 const onSubmit=(e:Event)=>{
  e.preventDefault();
  const rows=resolve(lines,catalogue);if(!rows.length)return;
  const fd=new FormData(form);
  const draft:OrderDraft={ref:newOrderRef(),locale,lines:rows.map(r=>({name:r.product.name,qty:r.qty,unitBaisa:Math.round(r.product.price!.amount*1000)})),totalBaisa:totalBaisa(rows),customer:{name:String(fd.get('name')??''),branchId:String(fd.get('branch')??''),pickup:String(fd.get('pickup')??''),note:String(fd.get('note')??'')}};
  const url=submitOrder(draft,{open:u=>{const w=window.open(u,'_blank');if(w)w.opener=null;else location.href=u}});
  errorEl.hidden=url!==null;
  if(url)panel.close();
 };
 const onStorage=(e:StorageEvent)=>{if(e.key===CART_KEY||e.key===null){lines=prune(loadLines(store));render()}};
 document.addEventListener('click',onClick);form.addEventListener('submit',onSubmit);window.addEventListener('storage',onStorage);
 saveLines(store,lines);render();
 return ()=>{document.removeEventListener('click',onClick);form.removeEventListener('submit',onSubmit);window.removeEventListener('storage',onStorage)};
}
