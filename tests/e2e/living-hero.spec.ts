import {test,expect} from '@playwright/test';
const activePaths=/\/media\/(layers|depth|plates|motion)\//;
for(const locale of ['en','ar'])test(`B03 static opt-in and local fallback ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
 await page.goto(locale==='ar'?'/ar/':'/');
 const root=page.locator('#artisan-hero');const toggle=root.locator('[data-hero-toggle]');
 await expect(toggle).toBeVisible();await expect(root.locator('h1')).toBeVisible();
 expect(requests.filter(r=>activePaths.test(r))).toEqual([]);
 await toggle.click();await expect(root).toHaveAttribute('data-hero-engine','video',{timeout:25000});
 await expect(root).toHaveAttribute('data-hero-motion','playing',{timeout:25000});
 const video=root.locator('video.living-hero-surface');await expect(video).toHaveCount(1);
 await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime),{timeout:10000}).toBeGreaterThan(.08);
 expect(await video.evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/media\/motion\/hero\/mobile\.(webm|mp4)$/);
 await page.locator('#handcrafted-finale').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-hero-motion','suspended');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await root.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-hero-motion','playing');
 await toggle.click();await expect(root).toHaveAttribute('data-hero-motion','static');await expect(video).toHaveCount(0);await expect(root.locator('picture img')).toBeVisible();
});
test('B03 reduced motion prevents optional downloads',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto('/');await expect(page.locator('[data-hero-toggle]')).toBeHidden();await expect(page.locator('#artisan-hero h1')).toBeVisible();expect(requests.filter(r=>activePaths.test(r))).toEqual([]);
});
test('B03 desktop GPU fallback preserves Arabic crop',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return Reflect.apply(original,this,[type,...args])} as typeof original});
 await page.goto('/ar/');const root=page.locator('#artisan-hero');await root.locator('[data-hero-toggle]').click();await expect(root).toHaveAttribute('data-hero-engine','video',{timeout:25000});await expect(root).toHaveAttribute('data-hero-motion','playing');
 const video=root.locator('video');expect(await video.evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/media\/motion\/hero\/rtl\.(webm|mp4)$/);
 await page.emulateMedia({reducedMotion:'reduce'});await expect(root).toHaveAttribute('data-hero-motion','static');await expect(video).toHaveCount(0);
});
test('B03 desktop renderer, bounded surface and context-loss fallback',async({page},info)=>{
 test.skip(info.project.name!=='chromium','Reference WebGL lifecycle coverage');
 await page.setViewportSize({width:1440,height:900});await page.goto('/');const root=page.locator('#artisan-hero');
 const gpu=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl');const ok=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return ok});
 test.skip(!gpu,'Browser has no WebGL context; explicit fallback covered separately');
 await root.locator('[data-hero-toggle]').click();await expect(root).toHaveAttribute('data-hero-engine','webgl',{timeout:25000});await expect(root).toHaveAttribute('data-hero-motion','playing');
 await expect.poll(async()=>Number(await root.getAttribute('data-hero-frames'))).toBeGreaterThan(3);
 const canvas=root.locator('canvas');const size=await canvas.evaluate((c:HTMLCanvasElement)=>({w:c.width,h:c.height}));expect(size.w).toBeLessThanOrEqual(1920);expect(size.h).toBeLessThanOrEqual(1080);
 await page.screenshot({path:info.outputPath('living-hero-desktop.png'),animations:'allow'});
 await page.locator('#handcrafted-finale').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-hero-motion','suspended');const frozen=await root.getAttribute('data-hero-frames');await page.waitForTimeout(250);expect(await root.getAttribute('data-hero-frames')).toBe(frozen);
 await root.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-hero-motion','playing');
 const lost=await canvas.evaluate((c:HTMLCanvasElement)=>{const ext=c.getContext('webgl')?.getExtension('WEBGL_lose_context');ext?.loseContext();return !!ext});
 if(lost){await expect(root).toHaveAttribute('data-hero-engine','video',{timeout:25000});await expect(canvas).toHaveCount(0);}
 await root.locator('[data-hero-toggle]').click();await expect(root).toHaveAttribute('data-hero-motion','static');await expect(root.locator('.living-hero-surface')).toHaveCount(0);
});
