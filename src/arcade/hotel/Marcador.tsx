/** Qué es cada juego y el cartel de arriba durante la partida. */
import { useRef } from "react"
import { COLORS, dangerTime, HECHO, type Kind } from "./partida.ts"
import { TEAM_NAMES, type Hud } from "./world.ts"

export const GAMES: Record<Kind, { name: string; line: string; how: string }> = {
  silla: { name: "La Silla", line: "Cuando pare la música, siéntate", how: "Da vueltas con la música. Al parar, toca una silla libre." },
  colores: { name: "Colores", line: "Corre al color que se cante", how: "Toca una baldosa del color que salga antes de que se apague el resto." },
  tiburon: { name: "Tiburones", line: "Nada lejos de las franjas rojas", how: "Las franjas rojas son su camino. Toca agua azul para apartarte." },
  karts: { name: "Karts", line: "Tres vueltas al circuito", how: "Mantén pulsado para acelerar y suelta antes de cada curva. Si entras pasado, trompo." },
  bomba: { name: "La Bomba", line: "Pásala antes de que explote", how: "Toca el suelo para correr. Si la llevas, choca con alguien; si no, aléjate." },
  pintura: { name: "Pintura", line: "Pisa más baldosas que nadie", how: "Todo lo que pisas se queda de tu color. A los 30 segundos se cuenta." },
  futbol: { name: "Fútbol", line: "Dos equipos, noventa segundos", how: "Arrastra el dedo por el campo para correr y llevar el balón. Chuta cerca de la portería: de lejos se va fuera o rebota." },
  bolos: { name: "Bolos", line: "Tres turnos, dos bolas cada uno", how: "Lanza la bola hacia arriba con el dedo. Pleno: 15 puntos. Tirarlos todos en dos bolas: 13." },
  pato: { name: "El Pato", line: "Avanza cuando no te mire", how: "Mantén pulsado para andar. Suelta en cuanto el pato se gire." },
}

export function Banner({ hud }: { hud: Hud }) {
  const out = hud.mine && !hud.alive
  const left = hud.seats.filter((s) => s.alive).length
  const color = COLORS[hud.target], act = hud.mine && hud.alive
  const still = hud.kind === "silla" ? `${hud.free} ${hud.free === 1 ? "silla" : "sillas"}` : GAMES[hud.kind].line
  const titles: Partial<Record<Hud["phase"], [string, string]>> = hud.kind === "silla" ? {
    music: ["Dando vueltas", act ? "Cuando pare, toca una silla" : `Quedan ${left}`],
    stop: act && !hud.seated ? ["¡SIÉNTATE!", "Toca una silla libre"] : [hud.seated ? "¡Tienes silla!" : "¡Se paró!", `Quedan ${hud.free} libres`],
    out: [out ? "Sin silla" : hud.mine ? "¡Sigues dentro!" : "Uno menos", out ? "A la grada a mirar" : `Quedan ${left}`],
  } : hud.kind === "colores" ? {
    music: ["Atención…", act ? "Mira dónde está cada color" : `Quedan ${left}`],
    stop: [`${color?.mark ?? ""} ${color?.name.toUpperCase() ?? ""}`, act ? "¡Corre a ese color!" : `Quedan ${left}`],
    out: [out ? "¡Al vacío!" : act ? "¡Sigues dentro!" : "Se apaga", `Quedan ${left}`],
  } : hud.kind === "tiburon" ? {
    music: ["Agua tranquila", act ? "De momento" : `Quedan ${left}`],
    stop: ["¡TIBURÓN!", act ? "Sal de las franjas rojas" : `Quedan ${left}`],
    out: [out ? "¡Ñam!" : act ? "¡Sigues nadando!" : "Pasan…", `Quedan ${left}`],
  } : hud.kind === "karts" ? {
    music: [act ? hud.stat : "¡Carrera!", act ? "Suelta antes de la curva" : "Tres vueltas"],
  } : hud.kind === "bomba" ? {
    music: [hud.held ? "¡LA LLEVAS TÚ!" : "¡Corre!", hud.held ? "Choca con alguien" : act ? "Lejos de la bomba" : `Quedan ${left}`],
    out: [out ? "¡BUM!" : act ? "¡Sigues dentro!" : "¡Bum!", `Quedan ${left}`],
  } : hud.kind === "futbol" ? {
    music: [hud.stat.split(" · ")[0]!, `${hud.team === null ? "Partido" : `Vas con el ${TEAM_NAMES[hud.team]!.toLowerCase()}`} · quedan ${hud.stat.split(" · ")[1] ?? ""}`],
  } : hud.kind === "bolos" ? {
    music: [act ? hud.stat : "Bolos", act ? (hud.turno === HECHO ? "Esperando al resto" : "Tira desde tu pista") : `Turno ${hud.round}`],
    out: [`Turno ${hud.round}`, [...hud.tanteo].sort((a, b) => b.puntos - a.puntos).slice(0, 3).map((p) => `${p.name} ${p.puntos}`).join(" · ")],
  } : hud.kind === "pintura" ? {
    music: [act ? hud.stat : "¡A pintar!", act ? "Toca el suelo y pisa" : "Gana quien más pise"],
  } : {
    music: ["Un, dos, tres…", act ? "¡Anda!" : "El pato no mira"],
    stop: ["¡PATO!", act ? "Ni un paso" : "Está mirando"],
  }
  const [title, line] =
    hud.corte ? ["Se ha cortado", "Volviendo a la partida…"]
    : hud.phase === "ready" ? [hud.kind === "silla" ? `Ronda ${hud.round}` : GAMES[hud.kind].name, `${left} personas. ${still}`]
    : hud.phase === "win" && hud.kind === "futbol" ? [hud.score[0] === hud.score[1] ? "¡EMPATE!" : `GANA EL ${TEAM_NAMES[hud.score[0] > hud.score[1] ? 0 : 1]!.toUpperCase()}`, `${hud.score[0]} - ${hud.score[1]}${hud.iWon ? " · ¡Es tu equipo!" : ""}`]
    : hud.phase === "win" ? [hud.iWon ? "¡LA CORONA ES TUYA!" : `Gana ${hud.champ ?? "alguien"}`, hud.iWon ? "La llevas hasta que te la quiten" : "Se lleva la corona"]
    : titles[hud.phase] ?? ["", ""]
  // en voz alta solo cuando pasa algo, no a cada segundo del marcador
  const paso = `${hud.kind}|${hud.phase}|${hud.round}|${hud.corte}|${hud.held}|${hud.seated}|${out}|${hud.phase === "win" || hud.kind === "futbol" ? hud.score.join() : ""}`, dicho = useRef({ paso: "", text: "" })
  if (dicho.current.paso !== paso) dicho.current = { paso, text: title ? `${title}. ${line}` : "" }
  const paint = hud.phase === "stop" && color ? { background: color.hex, color: "#17131c" } : undefined
  const timed = hud.phase === "stop" && (hud.kind === "colores" || hud.kind === "tiburon")
  return <><p className="hd-oculto" role="status">{dicho.current.text}</p>{title ? <div className={`hd-banner is-${hud.phase === "music" && hud.held ? "stop" : hud.phase}`} style={paint} aria-hidden="true">{hud.bots && <em>Prueba con bots</em>}<strong>{title}</strong><span>{line}</span>{timed && <i key={hud.round} style={{ animationDuration: `${dangerTime(hud.round)}ms` }} />}</div> : null}</>
}
