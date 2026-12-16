import { localizedPath, routeLabels, site, whatsappContactUrl, type Locale, type RouteSlug } from '../content/site.ts';
export const origin = 'https://rosebakery.co';
export type SearchRoute = RouteSlug | '';
/** Organization contactPoint: telephone only when the WhatsApp number is valid (digits, 8-15), otherwise omitted. */
export const organizationContactPoint = (number: string | null | undefined = site.whatsapp) => {
 const valid = whatsappContactUrl(number) !== null;
 return {'@type':'ContactPoint',contactType:'customer service',email:site.email,...(valid?{telephone:'+'+number}:{}),availableLanguage:['en','ar']};
};
export const canonical = (locale: Locale, route: SearchRoute = '') => new URL(localizedPath(locale, route), origin).href;
const descriptions: Record<Locale, Record<SearchRoute, string>> = {
 en: {
  '': 'Discover Rose Bakery and explore its story, baking craft and catalogue in English and Arabic. The website is in preparation.',
  'our-story': 'Learn about Rose Bakery. Our story page is in preparation.',
  'the-bakery': 'Explore Rose Bakery. Details about the bakery are in preparation.',
  'our-craft': 'Discover the baking craft at Rose Bakery. More details are coming soon.',
  catalogue: 'Explore the Rose Bakery catalogue. Product information and ordering details are in preparation.',
  visit: 'Visit Rose Bakery at Al Khuwair or Al Qurm in Muscat. Get directions, WhatsApp and email contact details. Opening hours are awaiting confirmation.'
 },
 ar: {
  '': 'تعرّف على روز بيكري واستكشف قصته وحرفة الخَبز والمنتجات باللغتين العربية والإنجليزية. الموقع قيد الإعداد.',
  'our-story': 'تعرّف على روز بيكري. صفحة قصتنا قيد الإعداد.',
  'the-bakery': 'استكشف روز بيكري. تفاصيل المخبز قيد الإعداد.',
  'our-craft': 'اكتشف حرفة الخَبز في روز بيكري. المزيد من التفاصيل قريبًا.',
  catalogue: 'استكشف منتجات روز بيكري. معلومات المنتجات والطلب قيد الإعداد.',
  visit: 'زوروا روز بيكري في الخوير أو القرم في مسقط. احصلوا على الاتجاهات وبيانات التواصل عبر واتساب والبريد. ساعات العمل بانتظار التأكيد.'
 }
};
export function getSeo(locale: Locale, route: SearchRoute = '') {
 const name = site.name[locale];
 const title = route ? routeLabels[locale][route] + ' | ' + name : locale === 'ar' ? 'روز بيكري | المخبز والمنتجات' : 'Rose Bakery | Bakery & Catalogue';
 const url = canonical(locale, route);
 const description = descriptions[locale][route];
 const schema = {
  '@context': 'https://schema.org',
  '@graph': [
   {'@type':'Organization','@id':origin+'/#organization',name:'Rose Bakery',alternateName:'روز بيكري',url:origin+'/',logo:origin+'/brand/rose-logo-transparent.webp',sameAs:[site.social.instagram,site.social.facebook],contactPoint:organizationContactPoint()},
   {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Rose Bakery',alternateName:'روز بيكري',inLanguage:['en','ar'],publisher:{'@id':origin+'/#organization'}},
   {'@type':'WebPage','@id':url+'#webpage',url,name:title,description,inLanguage:locale,isPartOf:{'@id':origin+'/#website'},about:{'@id':origin+'/#organization'}}
  ]
 };
 return {title,description,url,name,english:canonical('en',route),arabic:canonical('ar',route),image:origin+'/social-card.png',imageAlt:locale==='ar'?'شعار روز بيكري':'Rose Bakery logo',ogLocale:locale==='ar'?'ar_OM':'en_OM',alternateOgLocale:locale==='ar'?'en_OM':'ar_OM',schema};
}
