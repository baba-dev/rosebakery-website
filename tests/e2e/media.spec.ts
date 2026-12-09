import {test,expect} from '@playwright/test';
for(const locale of ['en','ar'])for(const width of [390,1440])test(`media integrity ${locale} ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto(locale==='ar'?'/ar/':'/');
 const pictures=page.locator('main picture[data-media-scene]');await expect(pictures).toHaveCount(6);
 const hero=pictures.first().locator('img');await expect(hero).toHaveAttribute('loading','eager');
 await expect(hero).toHaveAttribute('fetchpriority','high');
 for(const picture of await pictures.all()){
  await picture.scrollIntoViewIfNeeded();
  const image=picture.locator('img');
  await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  const status=await picture.getAttribute('data-media-status');
  const url=await image.evaluate((img:HTMLImageElement)=>img.currentSrc);
  expect(new URL(url).origin).toBe(new URL(page.url()).origin);
  if(status==='generated'){
   expect(url).toMatch(/\.(avif|webp)$/);
   expect(url).toContain(width<768?'/mobile-':locale==='ar'&&(await picture.getAttribute('data-media-scene'))==='hero'?'/rtl-':'/desktop-');
  }
 }
});
