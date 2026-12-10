import { test, expect } from '@playwright/test';
for(const [locale,path] of [['en','/'],['ar','/ar/catalogue/']] as const){
 test('social preview without on-page sharing UI '+locale,async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(path+'?utm_source=share-test');
  const url='https://rosebakery.co'+path;
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',url);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content',url);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://rosebakery.co/social-card.png');
  await expect(page.locator('[data-share-chip]')).toHaveCount(0);
 });
}
