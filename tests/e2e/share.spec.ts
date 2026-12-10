import { test, expect } from '@playwright/test';
for(const [locale,path] of [['en','/'],['ar','/ar/catalogue/']] as const){
 test('canonical sharing '+locale,async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(path+'?utm_source=share-test');
  const url='https://rosebakery.co'+path;
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',url);
  const chip=page.locator('[data-share-chip]');
  await expect(chip).toHaveAttribute('data-url',url);
  await chip.locator('summary').click();
  await expect(chip).toHaveAttribute('open','');
  const whatsapp=chip.getByRole('link',{name:'WhatsApp'});
  const link=await whatsapp.getAttribute('href');
  expect(new URL(link!).searchParams.get('text')).toContain(url);
  expect(new URL(link!).searchParams.get('text')).not.toContain('utm_source');
  await expect(chip.getByRole('link',{name:'Facebook'})).toBeVisible();
  await chip.locator('summary').press('Escape');
  await expect(chip).not.toHaveAttribute('open','');
  await expect(chip.locator('summary')).toBeFocused();
 });
}
test('share links work without JavaScript',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,reducedMotion:'reduce'});
 const page=await context.newPage();
 await page.goto('http://127.0.0.1:4321/');
 const chip=page.locator('[data-share-chip]');
 await chip.locator('summary').click();
 await expect(chip.getByRole('link',{name:'WhatsApp'})).toBeVisible();
 await expect(chip.getByRole('link',{name:'Email'})).toBeVisible();
 await expect(chip.locator('[data-copy-share]')).toBeHidden();
 await context.close();
});
