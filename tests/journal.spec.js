const {test,expect}=require('@playwright/test');
test.beforeEach(async({page})=>{await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({contentType:'text/html',body:require('fs').readFileSync('index.html')}):r.abort());await page.goto('http://localhost/');});
test('journal and navigation render',async({page})=>{await expect(page.locator('#stationView')).toBeVisible();await expect(page.locator('#brew')).toBeVisible();await page.locator('#navHistory').click();await expect(page.locator('#historyView')).toBeVisible();await page.locator('#navEntry').click();await expect(page.locator('#stationView')).toBeVisible();});
test('no horizontal overflow',async({page})=>{expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBeTruthy()});
