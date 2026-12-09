import {test,expect} from '@playwright/test';
const optional=/\/media\/(layers|depth|plates|effects|motion)\//;
for(const locale of ['en','ar'])test(`B05 mobile pastry playback ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto(locale==='ar'?'/ar/':'/');
 const root=page.locator('#pastry-interlude'),toggle=root.locator('[data-pastry-toggle]');await toggle.scrollIntoViewIfNeeded();await expect(toggle).toBeVisible();expect(requests.filter(r=>optional.test(r))).toEqual([]);
 await toggle.click();await expect(root).toHaveAttribute('data-pastry-engine','video',{timeout:25000});await expect(root).toHaveAttribute('data-pastry-motion','playing',{timeout:25000});
 const video=root.locator('video');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.08);expect(await video.evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/motion\/pastry\/mobile\.(webm|mp4)$/);
 await page.locator('#handcrafted-finale').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-pastry-motion','suspended');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await toggle.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-pastry-motion','playing');await toggle.click();await expect(root.locator('.pastry-motion-surface')).toHaveCount(0);await expect(root.locator('picture img')).toBeVisible();
});
test('B05 scene ownership across all three scenes',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 const hero=page.locator('#artisan-hero'),story=page.locator('#baking-story'),pastry=page.locator('#pastry-interlude');
 await hero.locator('[data-hero-toggle]').click();await expect(hero).toHaveAttribute('data-hero-motion','playing',{timeout:25000});
 await pastry.locator('[data-pastry-toggle]').click();await expect(pastry).toHaveAttribute('data-pastry-motion','playing',{timeout:25000});await expect(hero.locator('.living-hero-surface')).toHaveCount(0);
 await story.locator('[data-story-toggle]').click();await expect(story).toHaveAttribute('data-story-motion','playing',{timeout:25000});await expect(pastry.locator('.pastry-motion-surface')).toHaveCount(0);
 await pastry.locator('[data-pastry-toggle]').click();await expect(pastry).toHaveAttribute('data-pastry-motion','playing',{timeout:25000});await expect(story.locator('.baking-story-surface')).toHaveCount(0);
});
test('B05 reduced motion keeps the interlude static',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto('/ar/');await expect(page.locator('[data-pastry-toggle]')).toBeHidden();await expect(page.locator('#pastry-interlude picture img')).toBeVisible();expect(requests.filter(r=>optional.test(r))).toEqual([]);
});
test('B05 GPU and video failure preserve photograph',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return Reflect.apply(original,this,[type,...args])} as typeof original});
 await page.goto('/');const root=page.locator('#pastry-interlude'),toggle=root.locator('[data-pastry-toggle]');await toggle.click();await expect(root).toHaveAttribute('data-pastry-engine','video',{timeout:25000});await expect(root).toHaveAttribute('data-pastry-motion','playing');await toggle.click();
 await page.route('**/media/motion/pastry/*',r=>r.abort());await toggle.click();await expect(root).toHaveAttribute('data-pastry-motion','unavailable',{timeout:25000});await expect(root.locator('.pastry-motion-surface')).toHaveCount(0);await expect(root.locator('picture img')).toBeVisible();
});
for(const locale of ['en','ar'])test(`B05 actual GPU compositing and lifecycle ${locale}`,async({page},info)=>{
 test.skip(info.project.name!=='chromium','Reference GPU coverage');await page.setViewportSize({width:1440,height:900});await page.goto(locale==='ar'?'/ar/':'/');
 const root=page.locator('#pastry-interlude'),toggle=root.locator('[data-pastry-toggle]');
 const gpu=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl');const ok=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return ok});test.skip(!gpu,'No GPU context');
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await toggle.click();await expect(root).toHaveAttribute('data-pastry-engine','webgl',{timeout:25000});await expect(root).toHaveAttribute('data-pastry-motion','playing');await expect.poll(async()=>Number(await root.getAttribute('data-pastry-frames'))).toBeGreaterThan(3);
 for(const path of ['/media/layers/pastry/danish.png','/media/layers/pastry/blossoms.png','/media/plates/pastry/desktop.png','/media/effects/sugar.png','/media/depth/pastry/desktop.png'])expect(requests.some(r=>r.endsWith(path))).toBe(true);
 const canvas=root.locator('canvas');const size=await canvas.evaluate((c:HTMLCanvasElement)=>({w:c.width,h:c.height}));expect(size.w).toBeLessThanOrEqual(1920);expect(size.h).toBeLessThanOrEqual(1080);
 await page.waitForTimeout(850);await root.screenshot({path:info.outputPath(`pastry-active-${locale}.png`),animations:'allow'});
 await page.locator('#artisan-hero').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-pastry-motion','suspended');const frames=await root.getAttribute('data-pastry-frames');await page.waitForTimeout(250);expect(await root.getAttribute('data-pastry-frames')).toBe(frames);
 await toggle.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-pastry-motion','playing');
 const lost=await canvas.evaluate((c:HTMLCanvasElement)=>{const ext=c.getContext('webgl')?.getExtension('WEBGL_lose_context');ext?.loseContext();return !!ext});if(lost){await expect(root).toHaveAttribute('data-pastry-engine','video',{timeout:25000});await expect(canvas).toHaveCount(0)}
 await page.emulateMedia({reducedMotion:'reduce'});await expect(root.locator('.pastry-motion-surface')).toHaveCount(0);await expect(toggle).toBeHidden();
});
