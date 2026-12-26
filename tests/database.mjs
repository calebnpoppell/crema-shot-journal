import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
test('upgrade existing shots and enforce equipment isolation',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  const a='00000000-0000-4000-8000-000000000001', b=a.slice(0,-1)+'2'
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${a}'), ('${b}');
    create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
    create function auth.jwt() returns jsonb language sql as $$select current_setting('test.jwt')::jsonb$$;
    create table profiles(user_id uuid primary key);
    create table shots(grind integer not null check(grind between 1 and 16));
    insert into shots values(8);
  `)
  await db.exec(readFileSync('supabase/migrations/20261225150000_equipment.sql','utf8'))
  const rows=async q=>(await db.query(q)).rows
  assert.deepEqual(await rows('select * from shots'),[{grind:8,grind_text:null,equipment_snapshot:[]}])
  await db.exec("insert into shots(grind_text) values('3.5 clicks')")
  const insert=`insert into user_equipment(user_id,brand,model,type,environment,is_primary) values('${a}','Test','One','Machine','Home',true)`
  await db.exec(`set role authenticated; set test.uid='${a}'; set test.jwt='{}';`)
  await db.exec(insert)
  await assert.rejects(db.exec(insert),/unique/)
  assert.equal((await rows('select * from user_equipment')).length,1)
  await db.exec(`set test.uid='${b}'`)
  assert.deepEqual(await rows('select * from user_equipment'),[])
  await db.exec('delete from user_equipment')
  await assert.rejects(db.exec(insert.replace('true','false')),/row-level/)
  await db.exec(`set test.uid='${a}'; set test.jwt='{"is_anonymous":true}'`)
  assert.deepEqual(await rows('select * from user_equipment'),[])
  await db.exec("set test.jwt='{}'")
  assert.equal((await rows('delete from user_equipment returning id')).length,1)
  await db.exec('set role anon')
  await assert.rejects(rows('select * from user_equipment'),/permission denied/)
})
