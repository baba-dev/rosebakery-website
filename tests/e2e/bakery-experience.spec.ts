import {test,expect} from '@playwright/test';
const optional=/\/media\/(layers|depth|plates|effects|motion)\//;
for(const locale of ['en','ar'])test(`B06 mobile playback and original curved mask ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto(locale==='ar'?'/ar/':'/');
 const root=page.locator('#bakery-experience'),stage=root.locator('.bakery-media'),toggle=root.locator('[data-bakery-toggle]');
 await expect(toggle).toBeVisible();await expect(root.locator('h2')).toBeVisible();
 const clip=await stage.evaluate(e=>getComputedStyle(e).clipPath);
 expect(clip).toContain(locale==='ar'?'rose-bakery-rise-rtl':'rose-bakery-rise-ltr');
 expect(requests.filter(r=>optional.test(r))).toEqual([]);
 await toggle.click();await expect(root).toHaveAttribute('data-bakery-engine','video',{timeout:25000});await expect(root).toHaveAttribute('data-bakery-motion','playing',{timeout:25000});
 const video=root.locator('video');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.08);
 expect(await video.evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/motion\/bakery\/mobile\.(webm|mp4)$/);
 expect(await stage.evaluate(e=>getComputedStyle(e).clipPath)).toBe(clip);
 await page.locator('#artisan-hero').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-bakery-motion','suspended');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await stage.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-bakery-motion','playing');
 await toggle.click();await expect(root.locator('.bakery-motion-surface')).toHaveCount(0);await expect(root.locator('h2')).toBeVisible();await expect(stage.locator('picture img')).toBeVisible();
});
test('B06 coordinates ownership with earlier scenes',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 const bakery=page.locator('#bakery-experience'),toggle=bakery.locator('[data-bakery-toggle]');
 for(const [id,control,attr,surface] of [['artisan-hero','hero','hero','.living-hero-surface'],['baking-story','story','story','.baking-story-surface'],['pastry-interlude','pastry','pastry','.pastry-motion-surface']]){
  const root=page.locator('#'+id);await root.locator('[data-'+control+'-toggle]').click();await expect(root).toHaveAttribute('data-'+attr+'-motion','playing',{timeout:25000});await expect(bakery.locator('.bakery-motion-surface')).toHaveCount(0);
  await toggle.click();await expect(bakery).toHaveAttribute('data-bakery-motion','playing',{timeout:25000});await expect(root.locator(surface)).toHaveCount(0);
 }
 await toggle.click();await expect(bakery.locator('.bakery-motion-surface')).toHaveCount(0);
});
test('B06 reduced motion, no script and data saver preserve poster',async({page,browser})=>{
 await page.emulateMedia({reducedMotion:'reduce'});const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto('/ar/');await expect(page.locator('[data-bakery-toggle]')).toBeHidden();await expect(page.locator('#bakery-experience h2')).toBeVisible();expect(requests.filter(r=>optional.test(r))).toEqual([]);
 const nojs=await browser.newContext({javaScriptEnabled:false});try{const tab=await nojs.newPage();await tab.goto('/');await expect(tab.locator('[data-bakery-toggle]')).toBeHidden();await expect(tab.locator('#bakery-experience picture img')).toBeVisible()}finally{await nojs.close()}
 const saver=await browser.newContext();try{await saver.addInitScript(()=>{Object.defineProperty(navigator,'connection',{configurable:true,value:{saveData:true,addEventListener(){},removeEventListener(){}}})});const tab=await saver.newPage();await tab.goto('/');await expect(tab.locator('[data-bakery-toggle]')).toBeHidden()}finally{await saver.close()}
});
test('B06 GPU failure and blocked video preserve static composition and retry',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return Reflect.apply(original,this,[type,...args])} as typeof original});
 await page.goto('/');const root=page.locator('#bakery-experience'),toggle=root.locator('[data-bakery-toggle]');await toggle.click();await expect(root).toHaveAttribute('data-bakery-engine','video',{timeout:25000});await expect(root).toHaveAttribute('data-bakery-motion','playing');await toggle.click();
 await page.route('**/media/motion/bakery/*',r=>r.abort());await toggle.click();await expect(root).toHaveAttribute('data-bakery-motion','unavailable',{timeout:25000});await expect(toggle).toHaveAccessibleName('Retry the bakery scene');await expect(root.locator('.bakery-motion-surface')).toHaveCount(0);await expect(root.locator('picture img')).toBeVisible();
 await page.unrouteAll({behavior:'wait'});await toggle.click();await expect(root).toHaveAttribute('data-bakery-motion','playing',{timeout:25000});await toggle.click();
});
for(const locale of ['en','ar'])test(`B06 real architectural GPU and mask lifecycle ${locale}`,async({page},info)=>{
 test.skip(info.project.name!=='chromium','Reference GPU coverage');await page.setViewportSize({width:1440,height:900});await page.goto(locale==='ar'?'/ar/':'/');
 const root=page.locator('#bakery-experience'),stage=root.locator('.bakery-media'),toggle=root.locator('[data-bakery-toggle]');
 const gpu=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl');const ok=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return ok});test.skip(!gpu,'No GPU context');
 await stage.scrollIntoViewIfNeeded();await expect.poll(()=>stage.locator('img').evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0)).toBe(true);
 const clip=await stage.evaluate(e=>getComputedStyle(e).clipPath);expect(clip).toContain('ellipse');const before=await stage.boundingBox();
 await root.screenshot({path:info.outputPath(`bakery-static-${locale}.png`),animations:'disabled'});
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await toggle.click();await expect(root).toHaveAttribute('data-bakery-engine','webgl',{timeout:25000});await expect(root).toHaveAttribute('data-bakery-motion','playing');await expect.poll(async()=>Number(await root.getAttribute('data-bakery-frames'))).toBeGreaterThan(3);
 expect(requests.some(r=>r.endsWith('/media/depth/bakery/desktop.png'))).toBe(true);
 expect(requests.filter(r=>/\/media\/(layers|plates|effects|motion)\//.test(r))).toEqual([]);
 const canvas=root.locator('canvas');const size=await canvas.evaluate((c:HTMLCanvasElement)=>({w:c.width,h:c.height}));expect(size.w).toBeLessThanOrEqual(1920);expect(size.h).toBeLessThanOrEqual(1080);
 await page.waitForTimeout(1500);expect(await stage.evaluate(e=>getComputedStyle(e).clipPath)).toBe(clip);const after=await stage.boundingBox();expect(after?.width).toBe(before?.width);expect(after?.height).toBe(before?.height);
 await root.screenshot({path:info.outputPath(`bakery-active-${locale}.png`),animations:'allow'});
 await page.locator('#artisan-hero').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-bakery-motion','suspended');const frames=await root.getAttribute('data-bakery-frames');await page.waitForTimeout(250);expect(await root.getAttribute('data-bakery-frames')).toBe(frames);
 await stage.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-bakery-motion','playing');
 const lost=await canvas.evaluate((c:HTMLCanvasElement)=>{const ext=c.getContext('webgl')?.getExtension('WEBGL_lose_context');ext?.loseContext();return !!ext});if(lost){await expect(root).toHaveAttribute('data-bakery-engine','video',{timeout:25000});await expect(canvas).toHaveCount(0)}
 await page.emulateMedia({reducedMotion:'reduce'});await expect(root.locator('.bakery-motion-surface')).toHaveCount(0);await expect(toggle).toBeHidden();
});
test('B06 keyboard cancellation and resume',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');const root=page.locator('#bakery-experience'),toggle=root.locator('[data-bakery-toggle]');
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve});let started!:()=>void;const begin=new Promise<void>(resolve=>{started=resolve});
 await page.route('**/media/motion/bakery/*',async route=>{started();await gate;await route.abort().catch(()=>{})});
 try{await toggle.focus();await toggle.press('Enter');await begin;await expect(toggle).toHaveAccessibleName('Cancel loading');await toggle.press('Enter');await expect(root).toHaveAttribute('data-bakery-motion','static');await expect(root.locator('.bakery-motion-surface')).toHaveCount(0)}finally{release();await page.unrouteAll({behavior:'wait'})}
 await toggle.press('Enter');await expect(root).toHaveAttribute('data-bakery-motion','playing',{timeout:25000});await toggle.press('Enter');await expect(root.locator('.bakery-motion-surface')).toHaveCount(0);
});
test('B06 responsive engine transition',async({page},info)=>{
 test.skip(info.project.name!=='chromium','Reference GPU breakpoint coverage');await page.setViewportSize({width:900,height:900});await page.goto('/');
 const root=page.locator('#bakery-experience'),stage=root.locator('.bakery-media'),toggle=root.locator('[data-bakery-toggle]');
 const gpu=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl');const ok=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return ok});test.skip(!gpu,'No GPU context');
 await toggle.click();await expect(root).toHaveAttribute('data-bakery-engine','video',{timeout:25000});
 await page.setViewportSize({width:1440,height:900});await stage.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-bakery-engine','webgl',{timeout:25000});await expect(root.locator('video')).toHaveCount(0);await expect.poll(async()=>Number(await root.getAttribute('data-bakery-frames'))).toBeGreaterThan(3);
 await page.setViewportSize({width:390,height:844});await stage.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-bakery-engine','video',{timeout:25000});await expect(root.locator('canvas')).toHaveCount(0);expect(await root.locator('video').evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/bakery\/mobile\.(webm|mp4)$/);await toggle.click();
});
