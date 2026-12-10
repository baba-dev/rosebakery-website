// Menu from the client's brand-kit menu card. All items stay 'placeholder' until the client confirms them.
import type {Product} from './catalogue.ts';
export const menuItems:Product[]=[
 {slug:"butter-croissant",category:"pastries",name:{en:"Butter Croissant",ar:"كرواسون بالزبدة"},status:'placeholder',price:{amount:1.2,currency:'OMR'}},
 {slug:"chocolate-danish",category:"pastries",name:{en:"Chocolate Danish",ar:"دانش بالشوكولاتة"},status:'placeholder',price:{amount:1.5,currency:'OMR'}},
 {slug:"cheese-puff",category:"pastries",name:{en:"Cheese Puff",ar:"بف الجبن"},status:'placeholder',price:{amount:0.9,currency:'OMR'}},
 {slug:"cinnamon-roll",category:"pastries",name:{en:"Cinnamon Roll",ar:"لفائف القرفة"},status:'placeholder',price:{amount:1.3,currency:'OMR'}},
 {slug:"cheese-sambosa",category:"sambosas",name:{en:"Cheese Sambosa",ar:"سمبوسة الجبن"},status:'placeholder',price:{amount:0.3,currency:'OMR'}},
 {slug:"chicken-sambosa",category:"sambosas",name:{en:"Chicken Sambosa",ar:"سمبوسة الدجاج"},status:'placeholder',price:{amount:0.4,currency:'OMR'}},
 {slug:"vegetable-sambosa",category:"sambosas",name:{en:"Vegetable Sambosa",ar:"سمبوسة الخضار"},status:'placeholder',price:{amount:0.3,currency:'OMR'}},
 {slug:"spiced-beef-sambosa",category:"sambosas",name:{en:"Spiced Beef Sambosa",ar:"سمبوسة اللحم المتبّل"},status:'placeholder',price:{amount:0.45,currency:'OMR'}},
 {slug:"spanish-latte",category:"drinks",name:{en:"Spanish Latte",ar:"سبانش لاتيه"},status:'placeholder',price:{amount:1.8,currency:'OMR'}},
 {slug:"rose-latte",category:"drinks",name:{en:"Rose Latte",ar:"لاتيه الورد"},status:'placeholder',price:{amount:2.0,currency:'OMR'}},
 {slug:"iced-matcha",category:"drinks",name:{en:"Iced Matcha",ar:"ماتشا مثلج"},status:'placeholder',price:{amount:2.2,currency:'OMR'}},
 {slug:"fresh-orange-juice",category:"drinks",name:{en:"Fresh Orange Juice",ar:"عصير برتقال طازج"},status:'placeholder',price:{amount:1.5,currency:'OMR'}},
 {slug:"mini-cookies",category:"sweet-bites",name:{en:"Mini Cookies",ar:"كوكيز صغيرة"},status:'placeholder',price:{amount:0.6,currency:'OMR'}},
 {slug:"chocolate-brownies",category:"sweet-bites",name:{en:"Chocolate Brownies",ar:"براوني الشوكولاتة"},status:'placeholder',price:{amount:1.2,currency:'OMR'}},
 {slug:"vanilla-cream-puffs",category:"sweet-bites",name:{en:"Vanilla Cream Puffs",ar:"بف الكريمة بالفانيلا"},status:'placeholder',price:{amount:0.8,currency:'OMR'}}
];
export function formatOmr(amount:number,locale:'en'|'ar'):string{
 if(locale==='en')return 'OMR '+new Intl.NumberFormat('en',{minimumFractionDigits:3,maximumFractionDigits:3,useGrouping:false}).format(amount);
 return new Intl.NumberFormat('ar-OM-u-nu-arab',{minimumFractionDigits:3,maximumFractionDigits:3,useGrouping:false}).format(amount)+' ر.ع.';
}
