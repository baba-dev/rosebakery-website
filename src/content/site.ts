// Client-supplied contact details (Dec 2026). Street addresses and opening hours are still unconfirmed and stay null: never publish invented ones.
const branch=(id:string,en:string,ar:string,mapUrl:string,lat:number,lng:number)=>({id,name:{en,ar},/** Placeholder art: swap the file at this path (keep the 3:2 ratio) when real photography exists. */image:`/media/placeholders/branch-${id}.svg`,mapUrl,geo:{lat,lng},directionsUrl:`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`});
export const site={
 name:{en:'Rose Bakery',ar:'روز بيكري'},
 /** Digits only, international format without "+": the wa.me form. */
 whatsapp:'96871718871' as string|null,
 phoneDisplay:'+968 7171 8871',
 email:'sales@rosebakery.co',
 social:{instagram:'https://www.instagram.com/rosebakery.om',facebook:'https://www.facebook.com/rosebakery.om'},
 instagramHandle:'@rosebakery.om',
 branches:[
  branch('al-khuwair','Al Khuwair','الخويير','https://maps.app.goo.gl/68tLZ38sqnpH6KcC7',23.5865625,58.4226875),
  branch('al-qurm','Al Qurm','القرم','https://maps.app.goo.gl/qeSipxcCkojDv9ck6',23.6113274,58.4948924)
 ],
 address:null,openingHours:null,contentStatus:'placeholder'
} as const;
/** Plain contact link (no product text). Product order links come only from whatsappOrder(). */
export const whatsappContactUrl=(number:string|null|undefined=site.whatsapp):string|null=>number&&/^\d{8,15}$/.test(number)?'https://wa.me/'+number:null;
export const contactCopy={
 en:{visitTitle:'Visit us',visitLede:'Two branches in Muscat. Find the one nearest you and come in for something fresh from the oven.',branch:'Branch',viewMap:'View on map',directions:'Get directions',hours:'Opening hours to be confirmed.',contact:'Contact',whatsapp:'WhatsApp',email:'Email',follow:'Follow us',instagram:'Instagram',facebook:'Facebook',branches:'Our branches',opensNewTab:'(opens in a new tab)',chatWhatsApp:'Chat on WhatsApp'},
 ar:{visitTitle:'زورونا',visitLede:'فرعان في مسقط. اختاروا الأقرب إليكم وتفضلوا بزيارتنا لتجدوا الطازج من الفرن.',branch:'فرع',viewMap:'عرض على الخريطة',directions:'احصل على الاتجاهات',hours:'ساعات العمل بانتظار التأكيد.',contact:'تواصل معنا',whatsapp:'واتساب',email:'البريد الإلكتروني',follow:'تابعونا',instagram:'إنستغرام',facebook:'فيسبوك',branches:'فروعنا',opensNewTab:'(يفتح في نافذة جديدة)',chatWhatsApp:'تحدث معنا عبر واتساب'}
} as const;
export const locales={en:{lang:'en',dir:'ltr',prefix:''},ar:{lang:'ar',dir:'rtl',prefix:'/ar'}} as const;
export type Locale=keyof typeof locales;
export const routeSlugs=['our-story','the-bakery','our-craft','catalogue','visit'] as const;
export type RouteSlug=typeof routeSlugs[number];
export const routeLabels:Record<Locale,Record<RouteSlug,string>>={en:{'our-story':'Our Story','the-bakery':'The Bakery','our-craft':'Our Craft',catalogue:'Catalogue',visit:'Visit'},ar:{'our-story':'قصتنا','the-bakery':'المخبز','our-craft':'حرفتنا',catalogue:'المنتجات',visit:'زورونا'}};
export function localizedPath(locale:Locale,route=''){return locales[locale].prefix+(route?'/'+route:'')+'/'}
export const homeCopy={en:{hero:['Artisan','Bakery'],categories:'Bread · Pastries · Sweets',story:['A Passion','for Baking'],bakeryLabel:'The Bakery',bakery:['More Than','Bread'],ingredientsLabel:'Our Ingredients',ingredients:['Naturally','Better'],signature:'Simple · Honest · Handcrafted',pastryAlt:'Illustrative pastry composition',draft:'Website content in preparation.'},ar:{hero:['مخبز','حرفي'],categories:'خبز · معجنات · حلويات',story:['شغف','بالخبز'],bakeryLabel:'المخبز',bakery:['أكثر من','مجرد خبز'],ingredientsLabel:'مكوناتنا',ingredients:['أفضل','بطبيعتها'],signature:'بساطة · أصالة · حرفة',pastryAlt:'تصوّر توضيحي للمعجنات',draft:'نعمل على إعداد محتوى الموقع.'}} as const;
