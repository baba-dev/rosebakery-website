import {site,type Locale} from './site.ts';
export type Category='pastries'|'sambosas'|'drinks'|'sweet-bites';
export interface Product {slug:string;category:Category;name:Record<Locale,string>;status:'placeholder'|'approved';price?:{amount:number;currency:string}}
export function whatsappOrder(product:Product,quantity:number,locale:Locale):string|null{
 const number=site.whatsapp;
 if(!number||!/^\d{8,15}$/.test(number)||product.status!=='approved'||!Number.isInteger(quantity)||quantity<1||quantity>99)return null;
 const message=locale==='ar'?`مرحباً روز بيكري، أود الاستفسار عن طلب ${quantity} × ${product.name.ar}.`:`Hello Rose Bakery! I would like to enquire about ordering ${quantity} × ${product.name.en}.`;
 return 'https://wa.me/'+number+'?text='+encodeURIComponent(message)
}
