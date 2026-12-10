import {test,expect} from '@playwright/test';
const canvas='canvas[data-gl]';
const heroScene='#hero [data-gl-scene]';
test('stage canvas is hidden from AT, inert and DPR-capped',async({page})=>{
 await page.goto('/');
 await expect(page.locator(canvas)).toHaveCount(1,{timeout:12000});
 await expect(page.locator(canvas)).toHaveAttribute('aria-hidden','true');
 expect(await page.locator(canvas).evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');
 expect(await page.evaluate(()=>{const c=document.querySelector<HTMLCanvasElement>('canvas[data-gl]')!;return c.width<=1.5*innerWidth+1})).toBeTruthy();
});
test('hero plane becomes ready and the image fades but stays in the DOM',async({page})=>{
 await page.goto('/');
 await expect(page.locator(heroScene)).toHaveAttribute('data-gl-ready','',{timeout:12000});
 await expect.poll(()=>page.locator(`${heroScene} img`).evaluate(el=>getComputedStyle(el).opacity)).toBe('0');
 await expect(page.locator(`${heroScene} img`)).toHaveCount(1);
});
test('context loss and restore flip the state attribute',async({page})=>{
 await page.goto('/');
 await expect(page.locator(canvas)).toHaveAttribute('data-gl-state','running',{timeout:12000});
 await page.locator(canvas).evaluate(el=>el.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
 await expect(page.locator(canvas)).toHaveAttribute('data-gl-state','lost');
 await page.locator(canvas).evaluate(el=>el.dispatchEvent(new Event('webglcontextrestored')));
 await expect(page.locator(canvas)).toHaveAttribute('data-gl-state','running');
});
test('a hidden tab stops rendering frames',async({page})=>{
 await page.goto('/');
 await expect(page.locator(canvas)).toHaveAttribute('data-gl-state','running',{timeout:12000});
 const frames=()=>page.locator(canvas).evaluate(el=>Number(el.getAttribute('data-gl-frames')));
 const a=await frames();await page.waitForTimeout(300);
 expect(await frames()).toBeGreaterThan(a);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
 await expect(page.locator(canvas)).toHaveAttribute('data-gl-state','paused');
 const b=await frames();await page.waitForTimeout(300);
 expect(await frames()).toBe(b);
});
test('an aborted depth request leaves the hero image visible',async({page})=>{
 await page.route('**/media/depth/hero/**',route=>route.abort());
 await page.goto('/');
 await expect(page.locator('main[data-experience]')).toHaveAttribute('data-experience',/^(full|lite)$/,{timeout:12000});
 await page.waitForTimeout(1500);
 await expect(page.locator(heroScene)).not.toHaveAttribute('data-gl-ready','');
 expect(await page.locator(`${heroScene} img`).evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
});
