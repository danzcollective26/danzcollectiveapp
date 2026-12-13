import { test } from 'node:test'
import assert from 'node:assert/strict'
import { installHornVault, memoryHornVault, saveHorn, listHorns, deleteHorn, packHorn, hornRef, MAX_HORN_BYTES } from '../src/arcade/kart/horn/store.ts'
import { normalizeBuild, micHornId, HORNS, DEFAULT_BUILD } from '../src/arcade/kart/garage.ts'

const ID='3f1c2a9e-5b7d-4c1e-9a2b-1c2d3e4f5a6b'
test('Recorded horns: short clips only, sane names, and builds keep a valid reference',async()=>{
  installHornVault(memoryHornVault())
  const bytes=new ArrayBuffer(4000)
  assert.throws(()=>packHorn({id:'nope',name:'x',mime:'audio/webm',bytes}))
  assert.throws(()=>packHorn({id:ID,name:'x',mime:'video/webm',bytes}),'audio only')
  assert.throws(()=>packHorn({id:ID,name:'x',mime:'audio/webm',bytes:new ArrayBuffer(MAX_HORN_BYTES+1)}),'two seconds, not a song')
  assert.equal(packHorn({id:ID,name:'<b>PIII</b> 🚗',mime:'audio/webm',bytes}).name,'bPIIIb')
  assert.equal(packHorn({id:ID,name:'x',mime:'audio/webm',bytes,cloudPath:'../otro.webm'}).cloudPath,undefined)
  const horn=await saveHorn({id:ID.toUpperCase(),name:'',mime:'audio/ogg',bytes})
  assert.equal(horn.name,'MI CLAXON');assert.equal((await listHorns()).length,1)
  assert.equal(normalizeBuild({...DEFAULT_BUILD,horn:hornRef(horn.id)}).horn,`mic:${ID}`)
  assert.equal(micHornId(`mic:${ID}`),ID);assert.equal(normalizeBuild({horn:'mic:../../x'}).horn,'clasica')
  await deleteHorn(horn.id);assert.equal((await listHorns()).length,0)
  assert.ok(HORNS.length>=10,'plenty of funny presets')
})
