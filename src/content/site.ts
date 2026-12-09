export const site={name:{en:'Rose Bakery',ar:'روز بيكري'},whatsapp:null as string|null,address:null,openingHours:null,contentStatus:'placeholder'} as const;
export const locales={en:{lang:'en',dir:'ltr',prefix:''},ar:{lang:'ar',dir:'rtl',prefix:'/ar'}} as const;
export type Locale=keyof typeof locales;
export const routeSlugs=['our-story','the-bakery','our-craft','catalogue','visit'] as const;
export type RouteSlug=typeof routeSlugs[number];
export const routeLabels:Record<Locale,Record<RouteSlug,string>>={en:{'our-story':'Our Story','the-bakery':'The Bakery','our-craft':'Our Craft',catalogue:'Catalogue',visit:'Visit'},ar:{'our-story':'قصتنا','the-bakery':'المخبز','our-craft':'حرفتنا',catalogue:'المنتجات',visit:'زورونا'}};
export function localizedPath(locale:Locale,route=''){return locales[locale].prefix+(route?'/'+route:'')+'/'}
export const homeCopy={en:{hero:['Artisan','Bakery'],categories:'Bread · Pastries · Sweets',story:['A Passion','for Baking'],bakeryLabel:'The Bakery',bakery:['More Than','Bread'],ingredientsLabel:'Our Ingredients',ingredients:['Naturally','Better'],signature:'Simple · Honest · Handcrafted',pastryAlt:'Illustrative pastry composition',draft:'Website content in preparation.'},ar:{hero:['مخبز','حرفي'],categories:'خبز · معجنات · حلويات',story:['شغف','بالخبز'],bakeryLabel:'المخبز',bakery:['أكثر من','مجرد خبز'],ingredientsLabel:'مكوناتنا',ingredients:['أفضل','بطبيعتها'],signature:'بساطة · أصالة · حرفة',pastryAlt:'تصوّر توضيحي للمعجنات',draft:'نعمل على إعداد محتوى الموقع.'}} as const;
