import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LOUNGE, SONGS, degreeNote, eventsAt, midiHz, songFor } from '../src/arcade/kart/music.ts'
import { TRACKS, type TrackId } from '../src/arcade/kart/engine.ts'

test('Every circuit has its own original loop',()=>{
  const ids=Object.keys(TRACKS) as TrackId[]
  for(const id of ids){const s=songFor(id);assert.equal(s,SONGS[id],id);assert.equal(s.bass.length,16);assert.equal(s.lead.length,16);assert.ok(s.bpm>=90&&s.bpm<=160)}
  assert.equal(new Set(ids.map(id=>songFor(id).name)).size,ids.length,'names are unique')
  assert.equal(new Set(ids.map(id=>JSON.stringify([songFor(id).bpm,songFor(id).kick,songFor(id).bass]))).size,ids.length,'grooves are unique')
})

test('Loops stay in key, in range and get busier on the last lap',()=>{
  for(const song of Object.values(SONGS)){
    let normal=0,final=0
    for(let bar=0;bar<song.chords.length;bar++)for(let step=0;step<16;step++){
      const events=eventsAt(song,bar,step);normal+=events.length;final+=eventsAt(song,bar,step,true).length
      for(const e of events){if(e.note===undefined)continue;const hz=midiHz(e.note);assert.ok(hz>30&&hz<2500,`${song.name} ${hz}`);assert.ok(song.scale.includes(((e.note-song.root)%12+12)%12),`${song.name} off key`);assert.ok(e.length>0)}
    }
    assert.ok(normal>song.chords.length*8,`${song.name} has a groove`);assert.ok(final>normal)
  }
  assert.equal(degreeNote(SONGS.terraza,7),SONGS.terraza.root+12)
})
test('v14: every other pass is a B section with a fill, and RING TECHNO has a snare',()=>{
  for(const id of Object.keys(TRACKS) as TrackId[]){const song=songFor(id),bar=song.chords.length-1
    const a=[12,13,14,15].flatMap(s=>eventsAt(song,bar,bar*16+s,false,0)).filter(e=>e.voice==='snare').length,b=[12,13,14,15].flatMap(s=>eventsAt(song,bar,bar*16+s,false,1)).filter(e=>e.voice==='snare').length
    assert.ok(b>a,`${id}: the B pass ends in a fill`)
    assert.ok(Array.from({length:16},(_,s)=>eventsAt(song,0,s)).flat().some(e=>e.voice==='snare'),`${id} has a snare`)}
})

test('v15: menus and results have their own songs, calmer than any circuit', () => {
  const slowest = Math.min(...Object.values(SONGS).map(s => s.bpm))
  assert.ok(LOUNGE.menu.bpm < slowest, 'SALA DE ESPERA is the calmest song')
  assert.ok(LOUNGE.podium.scale.includes(4), 'PODIO is in a major key')
  for (const song of Object.values(LOUNGE)) {
    assert.equal(song.bass.length, 16); assert.equal(song.lead.length, 16)
    const loop = Array.from({ length: 16*song.chords.length }, (_, i) => eventsAt(song, Math.floor(i/16), i)).flat()
    assert.ok(loop.some(e => e.voice === 'kick') && loop.some(e => e.voice === 'lead'))
  }
})
