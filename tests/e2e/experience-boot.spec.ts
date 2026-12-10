import {test,expect} from '@playwright/test';
const main='main[data-experience]';
test('reduced motion boots the css tier and stays scrollable',async({browser})=>{
 const context=await browser.newContext({reducedMotion:'reduce'});const page=await context.newPage();
 await page.goto('http://127.0.0.1:4321/');
 await expect(page.locator(main)).toHaveAttribute('data-experience','css');
 expect(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight*2)).toBeTruthy();
 await context.close();
});
test('normal run reaches full or lite and anchors scroll',async({page})=>{
 await page.goto('/');
 await expect(page.locator(main)).toHaveAttribute('data-experience',/^(full|lite|dom)$/,{timeout:8000});
 await page.locator('a.btn-solid[href="#collection"]').first().click();
 await expect.poll(()=>page.evaluate(()=>Math.abs(document.querySelector('#collection')!.getBoundingClientRect().top)),{timeout:8000}).toBeLessThan(40);
 await expect(page).toHaveURL(/#collection$/);
});
test('skip link moves focus target into view',async({page})=>{
 await page.goto('/');await page.keyboard.press('Tab');
 await expect(page.locator('.skip-link')).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/#main$/);
});
test('boot failure leaves the static page intact',async({page})=>{
 await page.route(/\/_astro\/experience\.[^/]+\.js$/,route=>route.abort());
 await page.goto('/');
 await expect(page.locator('main')).toHaveAttribute('data-experience','static');
 await expect(page.locator('h1')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.classList.contains('js-experience'))).toBeFalsy();
});
