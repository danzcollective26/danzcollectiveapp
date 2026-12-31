import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

const source = readFileSync(new URL('../scripts/service-worker.js', import.meta.url), 'utf8')

function workerFile(mime: string, url = 'https://danz.example/brand/danz-flower.svg') {
  const response = { ok: true, redirected: false, url, headers: new Headers({ 'content-type': mime }) }
  const context = createContext({
    BUILD: { version: 'test', paths: ['/brand/danz-flower.svg'] },
    URL,
    self: { location: { origin: 'https://danz.example' }, addEventListener() {} },
    fetch: async () => response,
  })
  runInContext(source, context)
  return { response, load: () => runInContext("staticResponse('/brand/danz-flower.svg')", context) as Promise<unknown> }
}

test('the offline shell accepts the bundled SVG flower with its image MIME', async () => {
  const file = workerFile('image/svg+xml; charset=utf-8')
  assert.equal(await file.load(), file.response)
})

test('the SVG cache guard still rejects HTML, other MIME types and another origin', async () => {
  await assert.rejects(workerFile('text/html').load(), /Unexpected application file type/)
  await assert.rejects(workerFile('application/json').load(), /Unexpected application file type/)
  await assert.rejects(workerFile('image/svg+xml', 'https://another.example/brand/danz-flower.svg').load(), /Application file unavailable/)
})

test('offline navigation includes the local kart and solo Arena without accepting credential or photo queries',()=>{
  const context=createContext({BUILD:{version:'test',paths:[]},URL,self:{location:{origin:'https://danz.example'},addEventListener(){}}})
  runInContext(source,context)
  for(const game of ['kart','danzporter','arena-solo']){
    context.candidate=new URL(`https://danz.example/test?seccion=arcade&juego=${game}`)
    assert.equal(runInContext('publicGameNavigation(candidate)',context),true)
  }
  for(const path of ['/test?seccion=arcade&juego=kart&token=private','/?token_hash=private&type=email','/private-photo.jpg?token=private','/test?seccion=arcade&juego=kart&juego=jack','/test?seccion=admin']){
    context.candidate=new URL(`https://danz.example${path}`)
    assert.equal(runInContext('publicGameNavigation(candidate)',context),false)
  }
})

test('LA MALETA opens without a connection from its short address and with a dare, and nothing else gets in',()=>{
  const context=createContext({BUILD:{version:'test',paths:[]},URL,self:{location:{origin:'https://danz.example'},addEventListener(){}}})
  runInContext(source,context)
  const ask=(call:string,path:string)=>{context.candidate=new URL(`https://danz.example${path}`);return runInContext(`${call}(candidate)`,context) as unknown}
  assert.equal(ask('publicGameNavigation','/?seccion=arcade&juego=la-maleta&r=l3107-abc'),true)
  for(const path of ['/?seccion=arcade&juego=la-maleta&r=token','/?seccion=arcade&juego=kart&r=l3107-abc','/?seccion=arcade&juego=la-maleta&r=l3107-abc&token=x'])assert.equal(ask('publicGameNavigation',path),false,path)
  assert.equal(ask('shortMaleta','/maleta?r=b1-2'),'/?seccion=arcade&juego=la-maleta&r=b1-2')
  assert.equal(ask('shortMaleta','/maleta?r=<b>'),'/?seccion=arcade&juego=la-maleta')
  assert.equal(ask('shortMaleta','/photo?r=b1-2'),null)
})

test('a challenge of ¿Y LAS LLAVES? opens offline from its link, and only if it is made of letters, digits and dashes',()=>{
  const context=createContext({BUILD:{version:'test',paths:[]},URL,self:{location:{origin:'https://danz.example'},addEventListener(){}}})
  runInContext(source,context)
  const opens=(path:string)=>{context.candidate=new URL(`https://danz.example${path}`);return runInContext('publicGameNavigation(candidate)',context)}
  assert.equal(opens('/?seccion=arcade&juego=witzmi&pique=2-5-0-7-1s0-abc-UUVV'),true)
  for(const bad of ['/?seccion=arcade&juego=witzmi&pique=a%20b','/?seccion=arcade&juego=jack&pique=2-5','/?seccion=arcade&juego=witzmi&pique=2-5&token=private',`/?seccion=arcade&juego=witzmi&pique=${'a'.repeat(2701)}`])assert.equal(opens(bad),false,bad.slice(0,60))
})

test('the offline copy carries the cover and the lettering of ¿Y LAS LLAVES?',()=>{
  const list=readFileSync(new URL('../scripts/build-service-worker.mjs',import.meta.url),'utf8')
  for(const file of ['/arcade/butano/portada-y-las-llaves-v1.webp','/fonts/press-start-2p/press-start-2p-latin-400.woff2']){assert.ok(list.includes(`'${file}'`),file);assert.ok(existsSync(new URL(`../public${file}`,import.meta.url)),file)}
})

test('MERENDOLA BLINDADA opens without a connection from its short address, with a room or a mark and nothing else',()=>{
  const context=createContext({BUILD:{version:'test',paths:[]},URL,self:{location:{origin:'https://danz.example'},addEventListener(){}}})
  runInContext(source,context)
  const ask=(call:string,path:string)=>{context.candidate=new URL(`https://danz.example${path}`);return runInContext(`${call}(candidate)`,context) as unknown}
  assert.equal(ask('shortMerendola','/merendola?sala=K7QXP'),'/?seccion=arcade&juego=merendola&sala=K7QXP')
  assert.equal(ask('shortMerendola','/merendola?reto=2026-12-30_1640_Nora'),'/?seccion=arcade&juego=merendola&reto=2026-12-30_1640_Nora')
  assert.equal(ask('shortMerendola','/merendola?sala=<b>&reto=token'),'/?seccion=arcade&juego=merendola'); assert.equal(ask('shortMerendola','/photo?sala=K7QXP'),null)
  for(const path of ['&sala=K7QXP','&reto=2026-12-30_1640_Nora','&reto=hoy',''])assert.equal(ask('publicGameNavigation',`/?seccion=arcade&juego=merendola${path}`),true,path)
  for(const path of ['/?seccion=arcade&juego=merendola&token=x','/?seccion=arcade&juego=merendola&sala=private-token'])assert.equal(ask('publicGameNavigation',path),false,path)
})

test('a challenge of LA FUGA opens offline only in its own shape',()=>{
  const context=createContext({BUILD:{version:'test',paths:[]},URL,self:{location:{origin:'https://danz.example'},addEventListener(){}}})
  runInContext(source,context)
  const opens=(q:string)=>{context.candidate=new URL(`https://danz.example/?seccion=arcade&juego=jack&pique=${q}`);return runInContext('publicGameNavigation(candidate)',context)}
  assert.equal(opens('j1-abc-2-rs'),true)
  for(const bad of ['j1-abc-9-rs','j1-abcdefg-1-rs','2-5','j1-abc-2-rs&token=x'])assert.equal(opens(bad),false,bad)
})

test('TEKNO K.O. opens offline from its short links: a replay, a room and the big screen, and nothing else gets in',()=>{
  const context=createContext({BUILD:{version:'test',paths:[]},URL,self:{location:{origin:'https://danz.example'},addEventListener(){}}})
  runInContext(source,context)
  const ask=(call:string,path:string)=>{context.candidate=new URL(`https://danz.example${path}`);return runInContext(`${call}(candidate)`,context) as unknown}
  for(const more of ['','&ver=AQ-_b1','&ver=AQ-_b1&nivel=2','&sala=ABCDE','&pantalla=grande'])assert.equal(ask('publicGameNavigation',`/?seccion=arcade&juego=tekno-ko${more}`),true,more)
  for(const more of ['&ver=a%20b','&nivel=9','&sala=ABCDE1','&pantalla=otra','&sala=ABCDE&token=x'])assert.equal(ask('publicGameNavigation',`/?seccion=arcade&juego=tekno-ko${more}`),false,more)
  assert.equal(ask('publicGameNavigation','/?seccion=arcade&juego=jack&ver=AQ'),false)
  assert.equal(ask('shortTekno','/tekno?ver=AQ-1&nivel=3'),'/?seccion=arcade&juego=tekno-ko&ver=AQ-1&nivel=3'); assert.equal(ask('shortTekno','/tekno?sala=<b>'),'/?seccion=arcade&juego=tekno-ko'); assert.equal(ask('shortTekno','/photo?sala=ABCDE'),null)
})
