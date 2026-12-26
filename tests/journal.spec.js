const {test,expect}=require('@playwright/test');
test.beforeEach(async({page})=>{await page.route('**/rest/v1/**',r=>r.fulfill({json:[]}));await page.route('**/auth/v1/**',r=>r.fulfill({status:401,json:{message:'Test environment'}}));await page.goto('/');});
test('journal and navigation render',async({page})=>{await expect(page.locator('#stationView')).toBeVisible();await expect(page.locator('#brew')).toBeVisible();await page.locator('#navHistory').click();await expect(page.locator('#historyView')).toBeVisible();await page.locator('#navEntry').click();await expect(page.locator('#stationView')).toBeVisible();});
test('no horizontal overflow',async({page})=>{expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBeTruthy()});
