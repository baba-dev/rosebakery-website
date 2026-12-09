import {test,expect} from '@playwright/test';
const paths=/\/media\/(layers|depth|effects|plates|motion)\//;
for(const locale of ['en','ar'])test(`B04 mobile story playback and static restore ${locale}`,async({page})=>{
 await page.setViewportSize({width:390,height:844});const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto(locale==='ar'?'/ar/':'/');
 const root=page.locator('#baking-story'),toggle=root.locator('[data-story-toggle]');await expect(toggle).toBeVisible();await expect(root.locator('h2')).toBeVisible();expect(requests.filter(r=>paths.test(r))).toEqual([]);
 await toggle.click();await expect(root).toHaveAttribute('data-story-engine','video',{timeout:25000});await expect(root).toHaveAttribute('data-story-motion','playing',{timeout:25000});
 const video=root.locator('video.baking-story-surface');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime),{timeout:10000}).toBeGreaterThan(.08);
 expect(await video.evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/media\/motion\/story\/mobile\.(webm|mp4)$/);
 await page.locator('#handcrafted-finale').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-story-motion','suspended');await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 await toggle.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-story-motion','playing');await toggle.click();await expect(root).toHaveAttribute('data-story-motion','static');await expect(video).toHaveCount(0);await expect(root.locator('picture img')).toBeVisible();
});
test('B04 reduced motion and no optional media',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto('/');await expect(page.locator('[data-story-toggle]')).toBeHidden();await expect(page.locator('#baking-story h2')).toBeVisible();expect(requests.filter(r=>paths.test(r))).toEqual([]);
});
test('B04 mutually exclusive story and hero',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 const hero=page.locator('#artisan-hero'),story=page.locator('#baking-story');
 await hero.locator('[data-hero-toggle]').click();await expect(hero).toHaveAttribute('data-hero-motion','playing',{timeout:25000});
 await story.locator('[data-story-toggle]').click();await expect(story).toHaveAttribute('data-story-motion','playing',{timeout:25000});await expect(hero).toHaveAttribute('data-hero-motion','static');await expect(hero.locator('.living-hero-surface')).toHaveCount(0);
 await hero.locator('[data-hero-toggle]').click();await expect(hero).toHaveAttribute('data-hero-motion','playing',{timeout:25000});await expect(story).toHaveAttribute('data-story-motion','static');await expect(story.locator('.baking-story-surface')).toHaveCount(0);
});
test('B04 GPU failure falls back and blocked video restores static',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return Reflect.apply(original,this,[type,...args])} as typeof original});
 await page.goto('/ar/');const root=page.locator('#baking-story'),toggle=root.locator('[data-story-toggle]');await toggle.click();await expect(root).toHaveAttribute('data-story-engine','video',{timeout:25000});await expect(root).toHaveAttribute('data-story-motion','playing');
 expect(await root.locator('video').evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/media\/motion\/story\/desktop\.(webm|mp4)$/);await toggle.click();await expect(root.locator('video')).toHaveCount(0);
 await page.route('**/media/motion/story/*',r=>r.abort());await toggle.click();await expect(root).toHaveAttribute('data-story-motion','unavailable',{timeout:25000});await expect(root.locator('.baking-story-surface')).toHaveCount(0);await expect(root.locator('picture img')).toBeVisible();await expect(root.locator('h2')).toBeVisible();
});
for(const locale of ['en','ar'])test(`B04 desktop flour shader and lifecycle ${locale}`,async({page},info)=>{
 test.skip(info.project.name!=='chromium','Reference WebGL lifecycle coverage');
 await page.setViewportSize({width:1440,height:900});await page.goto(locale==='ar'?'/ar/':'/');const root=page.locator('#baking-story'),toggle=root.locator('[data-story-toggle]');
 const gpu=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl');const ok=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return ok});test.skip(!gpu,'No GPU context; fallback separately tested');
 await toggle.click();await expect(root).toHaveAttribute('data-story-engine','webgl',{timeout:25000});await expect(root).toHaveAttribute('data-story-motion','playing');await expect.poll(async()=>Number(await root.getAttribute('data-story-frames'))).toBeGreaterThan(3);
 const canvas=root.locator('canvas');const size=await canvas.evaluate((c:HTMLCanvasElement)=>({w:c.width,h:c.height}));expect(size.w).toBeLessThanOrEqual(1920);expect(size.h).toBeLessThanOrEqual(1080);await expect(root.locator('h2')).toBeVisible();
 await page.waitForTimeout(950);await root.screenshot({path:info.outputPath(`baking-story-active-${locale}.png`),animations:'allow'});
 await page.locator('#handcrafted-finale').scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-story-motion','suspended');const frozen=await root.getAttribute('data-story-frames');await page.waitForTimeout(250);expect(await root.getAttribute('data-story-frames')).toBe(frozen);
 await toggle.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-story-motion','playing');
 const lost=await canvas.evaluate((c:HTMLCanvasElement)=>{const ext=c.getContext('webgl')?.getExtension('WEBGL_lose_context');ext?.loseContext();return !!ext});
 if(lost){await expect(root).toHaveAttribute('data-story-engine','video',{timeout:25000});await expect(canvas).toHaveCount(0)}
 await page.emulateMedia({reducedMotion:'reduce'});await expect(root).toHaveAttribute('data-story-motion','static');await expect(root.locator('.baking-story-surface')).toHaveCount(0);await expect(toggle).toBeHidden();
});

test('B04 cancels a pending load and retries without stale surface',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 const root=page.locator('#baking-story'),toggle=root.locator('[data-story-toggle]');
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve});
 let requested!:()=>void;const started=new Promise<void>(resolve=>{requested=resolve});
 await page.route('**/media/motion/story/*',async route=>{requested();await gate;await route.abort().catch(()=>{})});
 try{await toggle.click();await started;await expect(toggle).toHaveAccessibleName('Cancel loading');await toggle.click();await expect(root).toHaveAttribute('data-story-motion','static');await expect(root.locator('.baking-story-surface')).toHaveCount(0)}finally{release();await page.unrouteAll({behavior:'wait'})}
 await toggle.click();await expect(root).toHaveAttribute('data-story-motion','playing',{timeout:25000});await expect(root.locator('video')).toHaveCount(1);await toggle.click();await expect(root.locator('.baking-story-surface')).toHaveCount(0);
});
test('B04 photo visibility suspends even while copy is visible',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');const root=page.locator('#baking-story'),toggle=root.locator('[data-story-toggle]'),stage=root.locator('.story-media');
 await toggle.click();await expect(root).toHaveAttribute('data-story-motion','playing',{timeout:25000});
 await stage.evaluate(e=>window.scrollTo(0,window.scrollY+e.getBoundingClientRect().bottom+4));
 await expect(root).toHaveAttribute('data-story-motion','suspended');await expect.poll(()=>root.locator('video').evaluate((v:HTMLVideoElement)=>v.paused)).toBe(true);
 expect(await root.locator('h2').evaluate(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight})).toBe(true);
 await stage.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-story-motion','playing');await toggle.click();
});
test('B04 data saver and no-script static path',async({browser})=>{
 const c=await browser.newContext({javaScriptEnabled:false});const page=await c.newPage();await page.goto('/');await expect(page.locator('[data-story-toggle]')).toBeHidden();await expect(page.locator('#baking-story h2')).toBeVisible();await c.close();
 const d=await browser.newContext();await d.addInitScript(()=>{Object.defineProperty(navigator,'connection',{configurable:true,value:{saveData:true,addEventListener(){},removeEventListener(){}}})});const saver=await d.newPage();const requests:string[]=[];saver.on('request',r=>requests.push(r.url()));await saver.goto('/ar/');await expect(saver.locator('[data-story-toggle]')).toBeHidden();await expect(saver.locator('#baking-story h2')).toBeVisible();expect(requests.filter(r=>paths.test(r))).toEqual([]);await d.close();
});
test('B04 switches tablet video to desktop GPU and back',async({page},info)=>{
 test.skip(info.project.name!=='chromium','Reference breakpoint GPU test');
 await page.setViewportSize({width:900,height:900});await page.goto('/');const root=page.locator('#baking-story'),toggle=root.locator('[data-story-toggle]'),stage=root.locator('.story-media');
 const gpu=await page.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl');const ok=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return ok});test.skip(!gpu,'No GPU context');
 await toggle.click();await expect(root).toHaveAttribute('data-story-engine','video',{timeout:25000});
 await page.setViewportSize({width:1440,height:900});await stage.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-story-engine','webgl',{timeout:25000});await expect(root.locator('video')).toHaveCount(0);await expect.poll(async()=>Number(await root.getAttribute('data-story-frames'))).toBeGreaterThan(3);
 await page.setViewportSize({width:390,height:844});await stage.scrollIntoViewIfNeeded();await expect(root).toHaveAttribute('data-story-engine','video',{timeout:25000});await expect(root.locator('canvas')).toHaveCount(0);expect(await root.locator('video').evaluate((v:HTMLVideoElement)=>v.currentSrc)).toMatch(/\/story\/mobile\.(webm|mp4)$/);await toggle.click();await expect(root.locator('.baking-story-surface')).toHaveCount(0);
});
