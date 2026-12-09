export const site = { name: { en: 'Rose Bakery', ar: 'روز بيكري' }, whatsapp: null as string | null, address: null, openingHours: null, contentStatus: 'placeholder' } as const;
export const locales = { en: { lang: 'en', dir: 'ltr', prefix: '' }, ar: { lang: 'ar', dir: 'rtl', prefix: '/ar' } } as const;
export type Locale = keyof typeof locales;
