import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SONGS, degreeNote, eventsAt, midiHz, songFor } from '../src/arcade/kart/music.ts'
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
