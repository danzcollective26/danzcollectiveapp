import { memo } from 'react'
import { ROOM_DEFS, WORLD_H, WORLD_W, roomPolys, topOf, type RoomId, type RoomStyle } from './habbo-room'

/** Painted into the static map layer; walking, working and camera ticks only move the sprites above it. */
export const RoomShell = memo(function RoomShell({ rooms }: { rooms: Record<RoomId, RoomStyle> }) {
  const plan = roomPolys(rooms)
  return <svg className="hb-rooms" viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} aria-hidden="true">
    <defs>
      <g id="idle-tiles">{plan.floors.map(p => <polygon key={p.id} points={p.points} />)}</g>
      <g id="idle-masonry">{plan.walls.map(p => <polygon key={p.id} points={p.points} />)}</g>
      <pattern id="idle-grain" width="32" height="24" patternUnits="userSpaceOnUse" patternTransform="skewY(26.56)">
        <path d="M0 5h16m6 0h8M8 16h21" stroke="#fff1cd" strokeOpacity=".15" strokeWidth="1"/>
        <path d="M4 8h10m3 13h8" stroke="#231714" strokeOpacity=".20" strokeWidth=".8"/>
      </pattern>
      <linearGradient id="idle-window" x2=".82" y2="1"><stop stopColor="#c8eadd"/><stop offset=".52" stopColor="#7aa3a3"/><stop offset="1" stopColor="#38535f"/></linearGradient>
      <pattern id="idle-wall-weave" width="9" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 7.5h9" stroke="#241e22" opacity=".10"/><path d="M2 3h2" stroke="#f4e3bf" opacity=".17"/>
      </pattern>
      <g id="idle-window-frame">
        <rect width="94" height="50" y="2" rx="2" fill="#222e32"/><rect x="3" y="5" width="88" height="43" fill="url(#idle-window)"/>
        <path d="m8 43 23-38h6L14 43zm46-1L76 5h3L58 42z" fill="#e1fff1" opacity=".3"/>
        <path d="M33 5v44m28-44v44M3 27h88" stroke="#314346" strokeWidth="3"/><path d="M-2 52h98" stroke="#e1d7bc" strokeWidth="3"/>
      </g>
      <g id="idle-acoustic">
        <rect x="0" y="0" width="98" height="52" rx="2" fill="#222427"/>
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${3+i*7} 3v46`} stroke={i % 3 === 0 ? '#b39270' : '#70574a'} strokeWidth="4"/>)}
        <path d="M-2 54h101" stroke="#352e2b" strokeWidth="4"/>
      </g>
      <g id="idle-gold-record"><rect width="48" height="48" rx="2" fill="#352f25"/><rect x="3" y="3" width="42" height="42" fill="#161c22"/><circle cx="24" cy="21" r="13" fill="#d8ae5b"/><circle cx="24" cy="21" r="9" fill="none" stroke="#a57f48"/><circle cx="24" cy="21" r="4" fill="#343738"/><path d="M16 40h16" stroke="#bdab7c" strokeWidth="2"/></g>
    </defs>
    {plan.floors.map(p => <polygon key={p.id} points={p.points} fill={p.fill}/>)}
    {plan.floorTrim.map(p => <polygon key={p.id} points={p.points} fill={p.fill} opacity=".6"/>)}
    <use href="#idle-tiles" fill="url(#idle-grain)"/>
    {plan.walls.map(p => <polygon key={p.id} points={p.points} fill={p.fill}/>)}
    <use href="#idle-masonry" fill="url(#idle-wall-weave)"/>
    {plan.trim.map(p => <polygon key={p.id} points={p.points} fill={p.fill}/>)}
    {ROOM_DEFS.filter(room => room.x1 - room.x0 >= 2).map(room => {
      const wall = topOf(room.x0 + 1, room.y0)
      const acoustic = room.id === 'music' || room.id === 'video'
      return <g key={room.id} transform={`translate(${wall.x + 5},${wall.y - 78}) matrix(1 .5 0 1 0 0)`}>
        <use href={acoustic ? '#idle-acoustic' : room.id === 'sello' ? '#idle-gold-record' : '#idle-window-frame'}/>
        {room.id === 'sello' && <use href="#idle-gold-record" x="52"/>}
        {acoustic && <><rect x="4" y="-6" width="90" height="3" fill="#302b28"/><rect x="7" y="-5" width="84" height="2" fill={room.id === 'music' ? '#ffd58e' : '#a9dbdd'}/></>}
      </g>
    })}
  </svg>
})
