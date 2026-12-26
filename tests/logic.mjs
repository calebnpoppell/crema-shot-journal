import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
const source=readFileSync('index.html','utf8')
const lines=source.split('\n').filter(l=>/^function (sameRecipe|equipmentKey|fromRow)\(/.test(l))
const {sameRecipe,fromRow}=Function(lines.join('\n')+'\nreturn {sameRecipe,fromRow}')()
test('legacy shots retain grind and unknown pressure',()=>{
  const old=fromRow({grind:9})
  assert.equal(old.grind,9)
  assert.equal(old.pressureBar,null)
  assert.deepEqual(old.equipment,[])
})
test('recipe matches ignore accessories but distinguish grinders',()=>{
  const s={beans:'Coffee',shotType:'Double'}
  assert.ok(sameRecipe(s,{...s,equipment:[{type:'Accessory'}]}))
  assert.ok(!sameRecipe(s,{...s,equipment:[{type:'Grinder',brand:'Test',model:'One'}]}))
})
