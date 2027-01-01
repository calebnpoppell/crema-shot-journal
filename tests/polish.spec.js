const {test,expect}=require('@playwright/test')
const fs=require('node:fs')
const path=require('node:path')
const base='http://localhost/'
const manifestPath='manifest.webmanifest'

test('install metadata and published icons match the Crema wordmark',async({page})=>{
  const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))
  expect(manifest.short_name).toBe('Crema')
  expect(manifest.display).toBe('standalone')
  expect(manifest.start_url).toBe('/')
  const expected=[['icons/apple-touch-icon.png',180],['icons/icon-192.png',192],['icons/icon-512.png',512],['icons/favicon-32.png',32]]
  for (const [file,size] of expected){
    const bytes=fs.readFileSync(file)
    expect(bytes.readUInt32BE(16)).toBe(size)
    expect(bytes.readUInt32BE(20)).toBe(size)
    expect(fs.readFileSync(path.join('dist',file))).toEqual(bytes)
  }
  expect(fs.readFileSync('dist/'+manifestPath)).toEqual(fs.readFileSync(manifestPath))
  await page.route('**/*',r=>r.request().url()===base?r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html')}):r.abort())
  await page.goto(base)
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href','/icons/apple-touch-icon.png')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href','/manifest.webmanifest')
  await expect(page.locator('.side-brand')).toHaveText('crema.')
})

test('refined surfaces keep core workflows visible in both themes',async({page})=>{
  await page.route('**/*',r=>r.request().url()===base?r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html')}):r.abort())
  await page.goto(base)
  for(const id of ['mainRoaster','mainRoast','dose','freeGrind','brew'])await expect(page.locator('#'+id)).toBeVisible()
  const beans=await page.locator('#beforeInputs>.card').first().boundingBox()
  const dose=await page.locator('#dose').boundingBox()
  expect(beans.width).toBeGreaterThan(dose.width)
  await page.click('#navSettings')
  await page.click('#accountGear')
  await page.click('[data-theme-choice="dark"]')
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  await page.click('#saveSettings')
  await page.click('#navHistory')
  await expect(page.locator('#historyView')).toBeVisible()
  await page.click('#navEntry')
  await expect(page.locator('#brew')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBeTruthy()
})
