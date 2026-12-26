const {test,expect}=require('@playwright/test')
const html=require('node:fs').readFileSync('index.html','utf8')
const origin='https://cremajournal.netlify.app/'
test.beforeEach(async({page})=>{
  await page.route('**/*',r=>r.request().url()===origin?
    r.fulfill({contentType:'text/html',body:html}):r.abort())
})
test('Google provider, account switching, stale responses and logout with mock sessions',async({page})=>{
  await page.addInitScript(()=>{
    window.supabase={createClient:()=>({
      auth:{
        onAuthStateChange(cb){window.session=user=>cb('TEST',user?{user}:null);session(null)},
        async signInWithOAuth(opts){window.oauth=opts;return {}},
        async signOut(){session(null);return {}}
      },
      from(table){
        let id
        const q={select:()=>q,upsert:()=>q,order:()=>q,maybeSingle:()=>q,
          eq(k,v){id=v;return q},
          async then(resolve){
            if(id==='slow'&&table==='profiles')await new Promise(r=>window.releaseSlow=r)
            resolve({data:table==='profiles'?{display_name:id,username:id,bio:id+' bio'}:
              table==='user_equipment'?[{id,type:'Machine',brand:id,model:'One'}]:
              table==='user_preferences'?null:[]})
          }}
        return q
      }
    })}
  })
  await page.goto(origin)
  await page.waitForFunction(()=>window.session&&document.querySelector('#googleLogin').onclick)
  await page.evaluate(()=>document.querySelector('#googleLogin').click())
  expect(await page.evaluate(()=>window.oauth)).toEqual({provider:'google',options:{redirectTo:origin}})
  await page.evaluate(()=>session({id:'slow'}))
  await page.waitForFunction(()=>!!window.releaseSlow)
  await page.evaluate(()=>session({id:'second'}))
  await expect(page.locator('#profileTitle')).toHaveText('second')
  await page.evaluate(()=>releaseSlow())
  await expect(page.locator('#ownedList')).toContainText('second One')
  await expect(page.locator('#accountView')).not.toContainText('slow')
  await page.evaluate(()=>document.querySelector('#logout').click())
  await expect(page.locator('#profileTitle')).toHaveText('Guest')
  await expect(page.locator('#accountView')).not.toContainText('second')
})
test('catalog, optional pressure, snapshots and passport',async({page})=>{
  await page.goto(origin)
  await page.click('#navSettings')
  await page.click('#addEquipment')
  await page.selectOption('#eqType','Grinder')
  await page.fill('#eqBrand','bar')
  await page.click('#eqBrands button')
  await expect(page.locator('#eqModels button')).toHaveText(['Encore ESP'])
  await page.click('#eqModels button')
  await page.check('#eqPrimary')
  await page.click('#eqSave')
  await page.click('#navEntry')
  await page.click('#addCoffee')
  await page.fill('#roasterName','Sample')
  await page.fill('#coffeeName','Roast')
  await page.click('#saveCoffee')
  await page.fill('#dose','18')
  await page.fill('#freeGrind','12')
  await page.click('#brew')
  await page.click('#brew')
  await page.fill('#time','26')
  await page.fill('#yield','36')
  await page.click('#save')
  expect(await page.evaluate(()=>shots[0].pressure)).toBeNull()
  await page.click('#navSettings')
  await page.click('#ownedList button')
  await page.click('#navHistory')
  await expect(page.locator('#history')).toContainText('Encore ESP')
  await page.click('.snapshot')
  await expect(page.locator('#passport')).toContainText('Encore ESP')
  await expect(page.locator('#passport')).toContainText('12')
})
test('grind recommendations only use verified controls',async({page})=>{
  await page.goto(origin)
  const results=await page.evaluate(()=>[...verifiedModels.filter(e=>e.type==='Grinder'),{}].map(e=>
    dialAdvice({dose:18,yield:36,time:25,taste:'Sour',equipment:[e]}).action))
  expect(results[0]).toContain('adjacent')
  expect(results[1]).toContain('dial')
  expect(results[2]).toContain('burr-distance')
  expect(results[3]).toContain('If adjustable')
  expect(results[4]).toContain('If adjustable')
})
test('predictive brand and model picker resets on changes',async({page})=>{
  await page.goto(origin)
  await page.click('#navSettings')
  await page.click('#addEquipment')
  const brands=page.locator('#eqBrands button'), models=page.locator('#eqModels button')
  await expect(page.locator('#eqModel')).toBeDisabled()
  await page.fill('#eqBrand','marz')
  await expect(brands).toHaveText(['La Marzocco'])
  await brands.first().click()
  await expect(models).toHaveText(['Linea Mini'])
  await page.fill('#eqModel','mini')
  await models.first().click()
  await expect(page.locator('#eqModel')).toHaveValue('Linea Mini')
  await page.selectOption('#eqType','Grinder')
  await expect(brands).toHaveText(['Baratza','Eureka'])
  await brands.first().click()
  await expect(models).toHaveText(['Encore ESP'])
  await models.first().click()
  await page.fill('#eqBrand','eUR')
  await expect(page.locator('#eqModel')).toHaveValue('')
  await expect(models).toHaveCount(0)
  await brands.first().click()
  await page.fill('#eqModel','specialita')
  await expect(models).toHaveText(['Mignon Specialità'])
  await page.selectOption('#eqEnv','Commercial')
  await expect(page.locator('#eqBrand')).toHaveValue('')
  await expect(models).toHaveCount(0)
  await brands.first().click()
  await expect(models).toHaveCount(2)
  await page.fill('#eqModel','65w')
  await expect(models).toHaveText(['E65W GbS'])
})
