import type { Ask } from './engine.ts'
import { HEAVY, needed, TWIN, WILD, type ShotLevel } from './shots.ts'

/**
 * The sixty levels of LA BOLA. They were generated and then chosen by throwing a ball from every position: none is impossible, none lets a ball
 * get stuck and, inside each zone, a simulated player with an unsteady hand wins less often as you climb. tests/maleta-shots.test.ts throws them again.
 */
export const ZONES = ['LA COLA', 'LA ESCALERA', 'LA BARRA', 'LA PISTA', 'EL VENTILADOR', 'LAS SEIS'] as const
/** One night, from the door to the morning: what somebody says in each place and what is new there. */
export const ZONE_LINES = ['Tu nombre no está. Mira otra vez.', 'El baño, abajo. Siempre abajo.', 'Ahora te atienden. Ahora no.', 'Aquí nadie se está quieto.', 'Es todo el aire que hay.', 'Se encienden las luces. Corre.'] as const
export const ZONE_NEWS: readonly { title: string; text: string }[] = [
  { title: 'PIVOTES', text: 'La bola rebota en lo rosa. Llévala hasta la caja del fondo.' }, { title: 'BALDAS', text: 'La bola rueda por ellas y cae por el hueco.' }, { title: 'BARRAS MÓVILES', text: 'Van y vienen. Espera tu momento y suelta.' },
  { title: 'TRAMPOLINES', text: 'Lo amarillo lanza la bola lejos. Y hay una bola nueva: la de espejos se une con cualquiera.' }, { title: 'ASPAS', text: 'Giran siempre hacia el mismo lado. Entra a favor.' }, { title: 'TODO A LA VEZ', text: 'La caja se mueve y la maleta se inclina. Respira.' },
]
export const zoneOf = (i: number) => Math.floor(i / 10)
const BOARDS: readonly Omit<ShotLevel, 'goal' | 'queue'>[] = [
  {box: {x: 2.2, w: 2.9}, bars: [{x1: 4.32, y1: 7.14, x2: 4.32, y2: 7.14, r: 0.3}, {x1: 7.32, y1: 7.08, x2: 7.32, y2: 7.08, r: 0.3}]},
  {box: {x: 1.86, w: 2.84}, bars: [{x1: 3.83, y1: 6.93, x2: 3.83, y2: 6.93, r: 0.3}, {x1: 6.63, y1: 6.86, x2: 6.63, y2: 6.86, r: 0.3}]},
  {box: {x: 8.3, w: 2.79}, bars: [{x1: 1.4, y1: 7.44, x2: 1.4, y2: 7.44, r: 0.3}, {x1: 7.19, y1: 7.44, x2: 7.19, y2: 7.44, r: 0.3}, {x1: 2.57, y1: 5.29, x2: 2.57, y2: 5.29, r: 0.3}, {x1: 5.7, y1: 5.31, x2: 5.7, y2: 5.31, r: 0.3}, {x1: 8.45, y1: 5.08, x2: 8.45, y2: 5.08, r: 0.3}]},
  {box: {x: 7.13, w: 3.14}, bars: [{x1: 0.83, y1: 8.43, x2: 0.83, y2: 8.43, r: 0.3}, {x1: 3.8, y1: 8.3, x2: 3.8, y2: 8.3, r: 0.3}, {x1: 6.36, y1: 8.58, x2: 6.36, y2: 8.58, r: 0.3}, {x1: 9.22, y1: 8.45, x2: 9.22, y2: 8.45, r: 0.3}, {x1: 2.32, y1: 6.24, x2: 2.32, y2: 6.24, r: 0.3}, {x1: 5.14, y1: 6.14, x2: 5.14, y2: 6.14, r: 0.3}, {x1: 7.48, y1: 6.17, x2: 7.48, y2: 6.17, r: 0.3}, {x1: 1.24, y1: 4.09, x2: 1.24, y2: 4.09, r: 0.3}, {x1: 4.02, y1: 3.86, x2: 4.02, y2: 3.86, r: 0.3}, {x1: 6.66, y1: 4.15, x2: 6.66, y2: 4.15, r: 0.3}]},
  {box: {x: 3.12, w: 3.28}, bars: [{x1: 0.88, y1: 7.48, x2: 0.88, y2: 7.48, r: 0.3}, {x1: 3.88, y1: 7.62, x2: 3.88, y2: 7.62, r: 0.3}, {x1: 6.79, y1: 7.5, x2: 6.79, y2: 7.5, r: 0.3}, {x1: 5.37, y1: 5.16, x2: 5.37, y2: 5.16, r: 0.3}, {x1: 8.22, y1: 5.29, x2: 8.22, y2: 5.29, r: 0.3}]},
  {box: {x: 3.01, w: 3.01}, bars: [{x1: 3.72, y1: 8.26, x2: 3.72, y2: 8.26, r: 0.3}, {x1: 6.53, y1: 8.39, x2: 6.53, y2: 8.39, r: 0.3}, {x1: 9.18, y1: 8.32, x2: 9.18, y2: 8.32, r: 0.3}, {x1: 2.23, y1: 6.16, x2: 2.23, y2: 6.16, r: 0.3}, {x1: 4.71, y1: 6.24, x2: 4.71, y2: 6.24, r: 0.3}, {x1: 7.47, y1: 6, x2: 7.47, y2: 6, r: 0.3}, {x1: 0.83, y1: 4.12, x2: 0.83, y2: 4.12, r: 0.3}, {x1: 3.33, y1: 4.12, x2: 3.33, y2: 4.12, r: 0.3}, {x1: 5.98, y1: 4.04, x2: 5.98, y2: 4.04, r: 0.3}, {x1: 8.59, y1: 4, x2: 8.59, y2: 4, r: 0.3}]},
  {box: {x: 8.32, w: 2.68}, bars: [{x1: 1.25, y1: 7.47, x2: 1.25, y2: 7.47, r: 0.3}, {x1: 3.77, y1: 7.51, x2: 3.77, y2: 7.51, r: 0.3}, {x1: 6.89, y1: 7.74, x2: 6.89, y2: 7.74, r: 0.3}, {x1: 5.37, y1: 5.23, x2: 5.37, y2: 5.23, r: 0.3}, {x1: 8.33, y1: 5.04, x2: 8.33, y2: 5.04, r: 0.3}]},
  {box: {x: 3.97, w: 2.88}, bars: [{x1: 1.27, y1: 8.44, x2: 1.27, y2: 8.44, r: 0.3}, {x1: 3.49, y1: 8.56, x2: 3.49, y2: 8.56, r: 0.3}, {x1: 6.16, y1: 8.27, x2: 6.16, y2: 8.27, r: 0.3}, {x1: 8.59, y1: 8.57, x2: 8.59, y2: 8.57, r: 0.3}, {x1: 2.5, y1: 6.3, x2: 2.5, y2: 6.3, r: 0.3}, {x1: 4.92, y1: 6.31, x2: 4.92, y2: 6.31, r: 0.3}, {x1: 7.23, y1: 6.25, x2: 7.23, y2: 6.25, r: 0.3}, {x1: 0.56, y1: 3.89, x2: 0.56, y2: 3.89, r: 0.3}, {x1: 3.37, y1: 3.98, x2: 3.37, y2: 3.98, r: 0.3}, {x1: 5.55, y1: 4.02, x2: 5.55, y2: 4.02, r: 0.3}, {x1: 8.19, y1: 3.97, x2: 8.19, y2: 3.97, r: 0.3}]},
  {box: {x: 5.23, w: 3.08}, bars: [{x1: 1.25, y1: 8.47, x2: 1.25, y2: 8.47, r: 0.3}, {x1: 3.9, y1: 8.22, x2: 3.9, y2: 8.22, r: 0.3}, {x1: 6.75, y1: 8.57, x2: 6.75, y2: 8.57, r: 0.3}, {x1: 9.33, y1: 8.54, x2: 9.33, y2: 8.54, r: 0.3}, {x1: 1.97, y1: 6.16, x2: 1.97, y2: 6.16, r: 0.3}, {x1: 4.87, y1: 6.3, x2: 4.87, y2: 6.3, r: 0.3}, {x1: 7.62, y1: 6.07, x2: 7.62, y2: 6.07, r: 0.3}, {x1: 0.71, y1: 3.96, x2: 0.71, y2: 3.96, r: 0.3}, {x1: 3.54, y1: 3.93, x2: 3.54, y2: 3.93, r: 0.3}, {x1: 6.25, y1: 4.09, x2: 6.25, y2: 4.09, r: 0.3}, {x1: 8.67, y1: 3.88, x2: 8.67, y2: 3.88, r: 0.3}]},
  {box: {x: 5.18, w: 2.95}, bars: [{x1: 0.89, y1: 8.4, x2: 0.89, y2: 8.4, r: 0.3}, {x1: 6.27, y1: 8.26, x2: 6.27, y2: 8.26, r: 0.3}, {x1: 8.51, y1: 8.57, x2: 8.51, y2: 8.57, r: 0.3}, {x1: 2.37, y1: 6.08, x2: 2.37, y2: 6.08, r: 0.3}, {x1: 4.89, y1: 6.29, x2: 4.89, y2: 6.29, r: 0.3}, {x1: 7.62, y1: 6.35, x2: 7.62, y2: 6.35, r: 0.3}, {x1: 0.74, y1: 3.99, x2: 0.74, y2: 3.99, r: 0.3}, {x1: 3.33, y1: 3.83, x2: 3.33, y2: 3.83, r: 0.3}, {x1: 6.13, y1: 3.96, x2: 6.13, y2: 3.96, r: 0.3}]},
  {box: {x: 2.71, w: 2.43}, bars: [{x1: 0, y1: 9.1, x2: 5.44, y2: 8.27, r: 0.2}, {x1: 10, y1: 6.19, x2: 4.84, y2: 4.99, r: 0.2}]},
  {box: {x: 4.75, w: 1.74}, bars: [{x1: 0, y1: 9.15, x2: 4.23, y2: 7.92, r: 0.2}, {x1: 10, y1: 6.89, x2: 5.8, y2: 5.79, r: 0.2}, {x1: 0, y1: 4.88, x2: 4.91, y2: 3.7, r: 0.2}, {x1: 6.4, y1: 2.75, x2: 6.4, y2: 2.75, r: 0.3}]},
  {box: {x: 2.6, w: 2}, bars: [{x1: 1.4, y1: 8.6, x2: 4.2, y2: 7.8, r: 0.2}, {x1: 9, y1: 8.2, x2: 6, y2: 7.4, r: 0.2}, {x1: 6.8, y1: 5.6, x2: 4, y2: 4.8, r: 0.2}]},
  {box: {x: 4.51, w: 1.78}, bars: [{x1: 10, y1: 8.89, x2: 4.53, y2: 7.77, r: 0.2}, {x1: 0, y1: 7.11, x2: 4.28, y2: 5.76, r: 0.2}, {x1: 10, y1: 5, x2: 4.59, y2: 3.95, r: 0.2}, {x1: 3.02, y1: 2.94, x2: 3.02, y2: 2.94, r: 0.3}]},
  {box: {x: 6.89, w: 1.95}, bars: [{x1: 10, y1: 9.08, x2: 5.96, y2: 7.69, r: 0.2}, {x1: 0, y1: 5.92, x2: 4.47, y2: 4.72, r: 0.2}]},
  {box: {x: 4.3, w: 1.9}, bars: [{x1: 0, y1: 9, x2: 3.6, y2: 6.6, r: 0.2}, {x1: 10, y1: 9, x2: 6.4, y2: 6.6, r: 0.2}, {x1: 5.5, y1: 4.7, x2: 5.5, y2: 4.7, r: 0.3}]},
  {box: {x: 7.32, w: 1.86}, bars: [{x1: 0, y1: 8.91, x2: 5.85, y2: 7.63, r: 0.2}, {x1: 10, y1: 7.18, x2: 5.44, y2: 5.91, r: 0.2}, {x1: 0, y1: 5.18, x2: 4.28, y2: 3.99, r: 0.2}, {x1: 7.07, y1: 2.56, x2: 7.07, y2: 2.56, r: 0.3}]},
  {box: {x: 2.73, w: 1.91}, bars: [{x1: 0, y1: 8.94, x2: 4.15, y2: 7.89, r: 0.2}, {x1: 10, y1: 6.14, x2: 4.88, y2: 4.93, r: 0.2}]},
  {box: {x: 3.22, w: 2.27}, bars: [{x1: 10, y1: 9.03, x2: 5.47, y2: 8.09, r: 0.2}, {x1: 0, y1: 6.83, x2: 4.69, y2: 5.44, r: 0.2}, {x1: 10, y1: 4.91, x2: 4.75, y2: 3.89, r: 0.2}, {x1: 2.73, y1: 2.74, x2: 2.73, y2: 2.74, r: 0.3}]},
  {box: {x: 3.25, w: 1.85}, bars: [{x1: 10, y1: 8.97, x2: 4.3, y2: 8.1, r: 0.2}, {x1: 0, y1: 6.83, x2: 5.32, y2: 5.55, r: 0.2}, {x1: 10, y1: 4.97, x2: 5.18, y2: 3.98, r: 0.2}, {x1: 7.43, y1: 3.19, x2: 7.43, y2: 3.19, r: 0.3}]},
  {box: {x: 5, w: 2.4}, bars: [{x1: 3.5, y1: 6.6, x2: 6.5, y2: 6.6, r: 0.24, move: {x: 2.6, y: 0, every: 6.2}}]},
  {box: {x: 4.84, w: 2.99}, bars: [{x1: 3.75, y1: 7.84, x2: 6.26, y2: 7.84, r: 0.24, move: {x: -2.09, y: 0, every: 5.57}}, {x1: 3.74, y1: 4.42, x2: 6.27, y2: 4.42, r: 0.24, move: {x: 2.74, y: 0, every: 4.01}}]},
  {box: {x: 3.5, w: 2.43}, bars: [{x1: 3.72, y1: 8.33, x2: 6.29, y2: 8.33, r: 0.24, move: {x: -2.86, y: 0, every: 5.55}}, {x1: 3.61, y1: 4.24, x2: 6.4, y2: 4.24, r: 0.24, move: {x: -2.75, y: 0, every: 4.6}}]},
  {box: {x: 5, w: 2.4}, bars: [{x1: 0.4, y1: 7.4, x2: 3.6, y2: 7.4, r: 0.24, move: {x: 1.5, y: 0, every: 5}}, {x1: 6.4, y1: 7.4, x2: 9.6, y2: 7.4, r: 0.24, move: {x: -1.5, y: 0, every: 5}}, {x1: 3.4, y1: 4.2, x2: 3.4, y2: 4.2, r: 0.3}, {x1: 6.6, y1: 4.2, x2: 6.6, y2: 4.2, r: 0.3}]},
  {box: {x: 3.32, w: 2.27}, bars: [{x1: 3.66, y1: 8.01, x2: 6.34, y2: 8.01, r: 0.24, move: {x: -1.64, y: 0, every: 5.67}}, {x1: 3.7, y1: 4.66, x2: 6.3, y2: 4.66, r: 0.24, move: {x: -2.48, y: 0, every: 3.76}}, {x1: 1.25, y1: 6.56, x2: 1.25, y2: 6.56, r: 0.3}, {x1: 4.14, y1: 6.36, x2: 4.14, y2: 6.36, r: 0.3}, {x1: 7.1, y1: 6.57, x2: 7.1, y2: 6.57, r: 0.3}]},
  {box: {x: 7.67, w: 2.21}, bars: [{x1: 3.64, y1: 7.84, x2: 6.36, y2: 7.84, r: 0.24, move: {x: 2.88, y: 0, every: 5}}, {x1: 3.78, y1: 4.91, x2: 6.23, y2: 4.91, r: 0.24, move: {x: -2.33, y: 0, every: 3.97}}, {x1: 4.27, y1: 6.21, x2: 4.27, y2: 6.21, r: 0.3}, {x1: 7.23, y1: 6.32, x2: 7.23, y2: 6.32, r: 0.3}]},
  {box: {x: 6.81, w: 2.16}, bars: [{x1: 3.88, y1: 8.45, x2: 6.12, y2: 8.45, r: 0.24, move: {x: -1.89, y: 0, every: 5.79}}, {x1: 3.97, y1: 4.94, x2: 6.04, y2: 4.94, r: 0.24, move: {x: -1.73, y: 0, every: 3.87}}, {x1: 1.31, y1: 6.49, x2: 1.31, y2: 6.49, r: 0.3}, {x1: 4.29, y1: 6.28, x2: 4.29, y2: 6.28, r: 0.3}, {x1: 7.32, y1: 6.59, x2: 7.32, y2: 6.59, r: 0.3}]},
  {box: {x: 7.06, w: 3.05}, bars: [{x1: 3.76, y1: 8.13, x2: 6.24, y2: 8.13, r: 0.24, move: {x: 1.62, y: 0, every: 4.28}}, {x1: 4.15, y1: 4.75, x2: 4.15, y2: 4.75, r: 0.3}, {x1: 7.23, y1: 4.57, x2: 7.23, y2: 4.57, r: 0.3}]},
  {box: {x: 7.4, w: 2.2}, bars: [{x1: 0.6, y1: 6.6, x2: 4.4, y2: 5.8, r: 0.24, move: {x: 0, y: 1.5, every: 5.4}}, {x1: 9.4, y1: 7, x2: 6, y2: 6.2, r: 0.24, move: {x: 0, y: -1.5, every: 5.4}}, {x1: 5.2, y1: 3.9, x2: 5.2, y2: 3.9, r: 0.3}]},
  {box: {x: 3.35, w: 2.32}, bars: [{x1: 3.88, y1: 8.21, x2: 6.12, y2: 8.21, r: 0.24, move: {x: 2.93, y: 0, every: 4.7}}, {x1: 3.9, y1: 4.39, x2: 6.11, y2: 4.39, r: 0.24, move: {x: 2.09, y: 0, every: 4.25}}, {x1: 3.94, y1: 6.28, x2: 3.94, y2: 6.28, r: 0.3}, {x1: 7.16, y1: 6.48, x2: 7.16, y2: 6.48, r: 0.3}]},
  {box: {x: 5.41, w: 2.12}, bars: [{x1: 2.7, y1: 4.27, x2: 2.7, y2: 4.27, r: 0.5, kick: 9.42}, {x1: 3.97, y1: 8.25, x2: 3.97, y2: 8.25, r: 0.5, kick: 7.41}, {x1: 5.35, y1: 5.83, x2: 5.35, y2: 5.83, r: 0.5, kick: 7.48}, {x1: 8.26, y1: 4.7, x2: 8.26, y2: 4.7, r: 0.5, kick: 7.55}, {x1: 0, y1: 5.9, x2: 2.44, y2: 5.11, r: 0.2}]},
  {box: {x: 8.08, w: 2.29}, bars: [{x1: 2.77, y1: 7.55, x2: 2.77, y2: 7.55, r: 0.5, kick: 8.98}, {x1: 4.92, y1: 7.31, x2: 4.92, y2: 7.31, r: 0.5, kick: 9.81}, {x1: 7.4, y1: 6.98, x2: 7.4, y2: 6.98, r: 0.5, kick: 8.66}]},
  {box: {x: 2.48, w: 2.33}, bars: [{x1: 3.22, y1: 7.14, x2: 3.22, y2: 7.14, r: 0.5, kick: 8.93}, {x1: 7.07, y1: 5.21, x2: 7.07, y2: 5.21, r: 0.5, kick: 8.08}]},
  {box: {x: 2.14, w: 1.9}, bars: [{x1: 2.2, y1: 5.35, x2: 2.2, y2: 5.35, r: 0.5, kick: 7.23}, {x1: 4.19, y1: 6.79, x2: 4.19, y2: 6.79, r: 0.5, kick: 8.8}, {x1: 5.69, y1: 8.6, x2: 5.69, y2: 8.6, r: 0.5, kick: 8.55}, {x1: 6.01, y1: 8.43, x2: 6.01, y2: 8.43, r: 0.5, kick: 7.79}, {x1: 7.32, y1: 6.09, x2: 7.32, y2: 6.09, r: 0.5, kick: 9.3}, {x1: 10, y1: 7.82, x2: 7.2, y2: 6.74, r: 0.2}]},
  {box: {x: 5, w: 2.2}, bars: [{x1: 2.6, y1: 6.8, x2: 2.6, y2: 6.8, r: 0.5, kick: 8}, {x1: 7.4, y1: 6.8, x2: 7.4, y2: 6.8, r: 0.5, kick: 8}, {x1: 5, y1: 4.6, x2: 5, y2: 4.6, r: 0.5, kick: 7}, {x1: 0, y1: 4.4, x2: 1.8, y2: 3.6, r: 0.2}, {x1: 10, y1: 4.4, x2: 8.2, y2: 3.6, r: 0.2}]},
  {box: {x: 6.49, w: 1.64}, bars: [{x1: 2.2, y1: 5.61, x2: 2.2, y2: 5.61, r: 0.5, kick: 8.6}, {x1: 4.87, y1: 8.37, x2: 4.87, y2: 8.37, r: 0.5, kick: 8.04}, {x1: 7.19, y1: 7.01, x2: 7.19, y2: 7.01, r: 0.5, kick: 9.73}, {x1: 0, y1: 6.86, x2: 2.66, y2: 6.06, r: 0.2}]},
  {box: {x: 4.38, w: 1.96}, bars: [{x1: 1.95, y1: 4.14, x2: 1.95, y2: 4.14, r: 0.5, kick: 9.24}, {x1: 3.89, y1: 6.98, x2: 3.89, y2: 6.98, r: 0.5, kick: 7.9}, {x1: 5.31, y1: 7.9, x2: 5.31, y2: 7.9, r: 0.5, kick: 7.83}, {x1: 6.19, y1: 3.85, x2: 6.19, y2: 3.85, r: 0.5, kick: 8.59}, {x1: 7.63, y1: 4.35, x2: 7.63, y2: 4.35, r: 0.5, kick: 9.75}, {x1: 0, y1: 6.31, x2: 2.81, y2: 5.32, r: 0.2}]},
  {box: {x: 7.37, w: 1.77}, bars: [{x1: 1.7, y1: 7.28, x2: 1.7, y2: 7.28, r: 0.5, kick: 9.79}, {x1: 3.91, y1: 4.46, x2: 3.91, y2: 4.46, r: 0.5, kick: 7.25}, {x1: 5.65, y1: 7.95, x2: 5.65, y2: 7.95, r: 0.5, kick: 8.62}, {x1: 8.25, y1: 5.95, x2: 8.25, y2: 5.95, r: 0.5, kick: 8.02}, {x1: 0, y1: 6.45, x2: 2.96, y2: 5.59, r: 0.2}]},
  {box: {x: 7.45, w: 1.67}, bars: [{x1: 2.32, y1: 4.54, x2: 2.32, y2: 4.54, r: 0.5, kick: 9.71}, {x1: 5.6, y1: 7.31, x2: 5.6, y2: 7.31, r: 0.5, kick: 8.59}, {x1: 6.98, y1: 5.99, x2: 6.98, y2: 5.99, r: 0.5, kick: 9.89}]},
  {box: {x: 2.42, w: 1.8}, bars: [{x1: 3.2, y1: 4.57, x2: 3.2, y2: 4.57, r: 0.5, kick: 7.65}, {x1: 6.99, y1: 6.12, x2: 6.99, y2: 6.12, r: 0.5, kick: 9.71}]},
  {box: {x: 6.6, w: 2.4}, bars: [{x1: 3.2, y1: 6.9, x2: 6.8, y2: 6.9, r: 0.24, spin: 1.2}]},
  {box: {x: 6.72, w: 2.4}, bars: [{x1: 4.46, y1: 7.48, x2: 7.1, y2: 7.48, r: 0.24, spin: 1.42}]},
  {box: {x: 7.2, w: 2.23}, bars: [{x1: 1.69, y1: 7.61, x2: 5.11, y2: 7.61, r: 0.24, spin: 1.78}, {x1: 4.82, y1: 4.42, x2: 7.44, y2: 4.42, r: 0.24, spin: 1.1}]},
  {box: {x: 7.39, w: 2.01}, bars: [{x1: 3.21, y1: 7.28, x2: 6.63, y2: 7.28, r: 0.24, spin: -1.5}, {x1: 3.5, y1: 4.38, x2: 5.75, y2: 4.38, r: 0.24, spin: -1.18}, {x1: 1.29, y1: 6.06, x2: 1.29, y2: 6.06, r: 0.3}, {x1: 7.83, y1: 5.95, x2: 7.83, y2: 5.95, r: 0.3}]},
  {box: {x: 1.36, w: 1.96}, bars: [{x1: 4.56, y1: 7.3, x2: 7.17, y2: 7.3, r: 0.24, spin: -1.77}, {x1: 4.62, y1: 3.83, x2: 6.82, y2: 3.83, r: 0.24, spin: -1.91}, {x1: 1.25, y1: 6.05, x2: 1.25, y2: 6.05, r: 0.3}, {x1: 4.61, y1: 5.74, x2: 4.61, y2: 5.74, r: 0.3}, {x1: 7.68, y1: 5.78, x2: 7.68, y2: 5.78, r: 0.3}]},
  {box: {x: 7.03, w: 2.07}, bars: [{x1: 2.01, y1: 7.19, x2: 5.31, y2: 7.19, r: 0.24, spin: 1.19}, {x1: 1.91, y1: 4.07, x2: 4.84, y2: 4.07, r: 0.24, spin: 1.67}, {x1: 0.52, y1: 6.03, x2: 0.52, y2: 6.03, r: 0.3}, {x1: 3.93, y1: 6.08, x2: 3.93, y2: 6.08, r: 0.3}, {x1: 7.4, y1: 6.05, x2: 7.4, y2: 6.05, r: 0.3}]},
  {box: {x: 3.29, w: 2.34}, bars: [{x1: 2.71, y1: 7.4, x2: 5.96, y2: 7.4, r: 0.24, spin: 1.57}]},
  {box: {x: 7.61, w: 1.9}, bars: [{x1: 3.99, y1: 7.46, x2: 7.07, y2: 7.46, r: 0.24, spin: -1.72}, {x1: 4.46, y1: 4.01, x2: 6.7, y2: 4.01, r: 0.24, spin: -1.38}, {x1: 4.18, y1: 5.96, x2: 4.18, y2: 5.96, r: 0.3}, {x1: 7.34, y1: 5.98, x2: 7.34, y2: 5.98, r: 0.3}]},
  {box: {x: 2.71, w: 2.29}, bars: [{x1: 1.92, y1: 7.72, x2: 4.91, y2: 7.72, r: 0.24, spin: 1.34}]},
  {box: {x: 2.22, w: 1.92}, bars: [{x1: 4.64, y1: 7.02, x2: 8.17, y2: 7.02, r: 0.24, spin: -1.4}, {x1: 1.39, y1: 4.17, x2: 4.21, y2: 4.17, r: 0.24, spin: -1.49}]},
  {box: {x: 4.35, w: 2.36}, bars: [{x1: 0, y1: 8.6, x2: 3.96, y2: 7.6, r: 0.2}, {x1: 10, y1: 5.2, x2: 6.25, y2: 4.2, r: 0.2}], tilt: {power: 10.68, every: 6.25}},
  {box: {x: 5.6, w: 2.3, move: {x: 1.3, every: 6}}, bars: [{x1: 5.6, y1: 7.8, x2: 3, y2: 6.4, r: 0.2}, {x1: 5.6, y1: 7.8, x2: 8.2, y2: 6.4, r: 0.2}, {x1: 9.1, y1: 4.4, x2: 9.1, y2: 4.4, r: 0.3}]},
  {box: {x: 5, w: 2.1}, bars: [{x1: 1.4, y1: 8.2, x2: 4, y2: 6.2, r: 0.2}, {x1: 8.6, y1: 8.2, x2: 6, y2: 6.2, r: 0.2}, {x1: 3.2, y1: 3.8, x2: 3.2, y2: 3.8, r: 0.3}, {x1: 6.8, y1: 3.8, x2: 6.8, y2: 3.8, r: 0.3}], tilt: {power: 8, every: 6}},
  {box: {x: 3.37, w: 2.42, move: {x: 1.77, every: 5.33}}, bars: [{x1: 0.74, y1: 8.06, x2: 0.74, y2: 8.06, r: 0.3}, {x1: 3.76, y1: 8.08, x2: 3.76, y2: 8.08, r: 0.3}, {x1: 6.73, y1: 8.19, x2: 6.73, y2: 8.19, r: 0.3}, {x1: 2.3, y1: 6.14, x2: 2.3, y2: 6.14, r: 0.3}, {x1: 4.94, y1: 5.99, x2: 4.94, y2: 5.99, r: 0.3}, {x1: 7.88, y1: 6.11, x2: 7.88, y2: 6.11, r: 0.3}, {x1: 0.74, y1: 3.98, x2: 0.74, y2: 3.98, r: 0.3}, {x1: 6.59, y1: 4.04, x2: 6.59, y2: 4.04, r: 0.3}]},
  {box: {x: 4.54, w: 2.23, move: {x: 1.46, every: 7.46}}, bars: [{x1: 3.6, y1: 8.2, x2: 6.4, y2: 8.2, r: 0.24, move: {x: 2.79, y: 0, every: 4.6}}, {x1: 3.8, y1: 5.8, x2: 6.2, y2: 5.8, r: 0.24, move: {x: -2.31, y: 0, every: 3.8}}, {x1: 0.63, y1: 3.57, x2: 0.63, y2: 3.57, r: 0.3}, {x1: 6.6, y1: 3.53, x2: 6.6, y2: 3.53, r: 0.3}]},
  {box: {x: 2.96, w: 2.29, move: {x: 1.39, every: 5.67}}, bars: [{x1: 3.34, y1: 7, x2: 6.34, y2: 7, r: 0.24, spin: -1.4}, {x1: 2.2, y1: 4.4, x2: 2.2, y2: 4.4, r: 0.5, kick: 8}, {x1: 7.8, y1: 4.4, x2: 7.8, y2: 4.4, r: 0.5, kick: 8}]},
  {box: {x: 6.16, w: 2.13, move: {x: 2.35, every: 5.34}}, bars: [{x1: 3.6, y1: 8.2, x2: 6.4, y2: 8.2, r: 0.24, move: {x: -2.43, y: 0, every: 4.6}}, {x1: 3.8, y1: 5.8, x2: 6.2, y2: 5.8, r: 0.24, move: {x: 2.3, y: 0, every: 3.8}}, {x1: 1.26, y1: 3.71, x2: 1.26, y2: 3.71, r: 0.3}, {x1: 4.08, y1: 3.62, x2: 4.08, y2: 3.62, r: 0.3}]},
  {box: {x: 3, w: 2.3, move: {x: 1.2, every: 6.4}}, bars: [{x1: 2.4, y1: 6.8, x2: 7.6, y2: 6.8, r: 0.24, spin: 0.9}, {x1: 1, y1: 4.2, x2: 1, y2: 4.2, r: 0.3}, {x1: 5.2, y1: 3.4, x2: 5.2, y2: 3.4, r: 0.3}]},
  {box: {x: 2.76, w: 2.08, move: {x: 1.37, every: 5.12}}, bars: [{x1: 3.3, y1: 7.8, x2: 6.7, y2: 7.8, r: 0.24, spin: 1.2}, {x1: 3.8, y1: 4.6, x2: 6.2, y2: 4.6, r: 0.24, move: {x: -2.57, y: 0, every: 4}}, {x1: 6.48, y1: 6, x2: 6.48, y2: 6, r: 0.5, kick: 8}], tilt: {power: 10.86, every: 6.16}},
  {box: {x: 6.94, w: 2.05, move: {x: 1.49, every: 6.92}}, bars: [{x1: 3.3, y1: 7.8, x2: 6.7, y2: 7.8, r: 0.24, spin: -1.2}, {x1: 3.8, y1: 4.6, x2: 6.2, y2: 4.6, r: 0.24, move: {x: 2.97, y: 0, every: 4}}, {x1: 2.45, y1: 6, x2: 2.45, y2: 6, r: 0.5, kick: 8}], tilt: {power: 7.96, every: 7.67}},
]
/** Balls to spare in each level. With the width of the box, they keep the climb even for a simulated player. */
const SPARE = '444222236422524436465242535622222534353222232342264264536352'
/** Boxes made a little wider or narrower than they were drawn, to take out the peaks of the climb. */
const WIDTH: Readonly<Record<number, number>> = { 6: 0.88, 7: 1.3, 12: 1.25, 13: 0.76, 14: 0.88, 17: 0.88, 18: 0.88, 21: 0.76, 22: 1.15, 23: 0.76, 26: 1.3, 27: 0.88, 28: 0.76, 29: 0.87, 31: 0.88, 32: 0.88, 33: 0.88, 34: 1.3, 35: 0.88, 37: 1.3, 41: 0.76, 43: 1.15, 46: 0.76, 47: 1.3, 48: 0.58, 50: 1.15, 52: 0.87, 53: 0.76, 55: 0.88, 57: 0.76, 58: 1.14, 59: 1.3 }
/** Levels with a second box, small and still, where a ball counts as the next colour: where its middle is. */
const SMALL = 1.7, PLUS: Readonly<Record<number, number>> = { 5: 6.95, 8: 2.4, 13: 2.05, 16: 3.8, 18: 6.6, 21: 7.65, 24: 7.65, 29: 5.9, 32: 6.95, 35: 3.1, 38: 2.75, 41: 4.15, 46: 5.9, 48: 5.2, 51: 1.15, 53: 7.65, 55: 6.95, 57: 7.65, 59: 2.4 }
export const FIRST_PLUS = 5
type Order = readonly [goal: number, balls: readonly number[]]
const H = HEAVY, T = TWIN
/** What a level asks for and the balls it gives, always in the same order. Each zone brings something new and then mixes it with what came before. */
const ORDERS: readonly (readonly Order[])[] = [
  [[1, [0]]],
  [[2, [0, 1, 1]], [2, [0, 0, 1]], [2, [1, 0, 1]]],
  [[2, [1, 0, 1]], [2, [H + 1, 0, 1]], [2, [0, H + 1, 1]]],
  [[2, [0, 1, WILD, 1]], [2, [H, 1, 0, WILD]], [2, [1, WILD, 0, H + 1]]],
  [[3, [1, 2, 1, 2]], [3, [T + 1, 2, 1]], [3, [2, T, 1, H + 2]]],
  [[3, [1, 2, WILD, 1, 2]], [3, [T + 1, H + 2, WILD, 1]], [3, [2, T + 1, 1, WILD, H + 2]]],
]
/** A third of the levels ask for something else, so aiming at the same place is not always the answer. */
const set = (...tones: number[]): Ask => ({ type: 'set', tones }), row = (n: number): Ask => ({ type: 'row', n }), gold = (n: number): Ask => ({ type: 'gold', n })
const ASKS: Readonly<Record<number, readonly [ask: Ask, balls: readonly number[]]>> = {
  4: [row(2), [0]], 7: [row(2), [0]], 8: [gold(2), [0]],
  12: [set(0, 1), [0, 0, 1]], 14: [row(3), [0, 1]], 16: [gold(2), [0, 1]], 17: [set(1, 2), [1, 0, 1, 0]],
  21: [gold(2), [1, 0]], 25: [set(1, 2), [H + 1, 0, 1]], 27: [row(2), [1, H + 1]],
  33: [row(2), [0, 1, WILD]], 35: [gold(2), [1, WILD, 0]], 37: [set(0, 2), [1, 0, 1, H]],
  44: [set(1, 2), [T + 1, 2, 1]], 46: [gold(3), [1, 2]], 47: [row(3), [T + 1, 2]],
  52: [set(2, 3), [2, 1, T + 1, 2]], 53: [gold(3), [1, 2, H + 2]], 56: [row(2), [1, T + 2, H + 1]], 58: [set(1, 2), [2, T + 1, 1]],
}
/** The first level of each new ball: before it, nobody has seen one. */
export const FIRST_HEAVY = 22, FIRST_TWIN = 42
export function order(i: number, spare: number): Pick<ShotLevel, 'goal' | 'queue' | 'ask'> {
  if (i < 3) return { goal: 0, queue: [0, 0, 0, 0, 0] }
  if (ASKS[i]) {
    const [ask, balls] = ASKS[i], goal = ask.type === 'set' ? Math.max(...ask.tones) : ORDERS[zoneOf(i)][0][0], queue: number[] = []
    while (queue.length < needed({ goal, ask, queue }) + spare) queue.push(balls[queue.length % balls.length])
    return { goal, ask, queue }
  }
  const list = ORDERS[zoneOf(i)], [goal, balls] = i === 9 ? [2, [0, 1]] as Order : list[i % 10 < 2 ? 0 : (i % 10 - 1) % list.length], queue: number[] = []
  for (let k = i % 10 === 2 ? 0 : i; queue.length < needed({ goal, queue }) + spare; k++) queue.push(balls[k % balls.length])
  return { goal, queue }
}
export const SHOT_LEVELS: readonly ShotLevel[] = BOARDS.map((board, i) => ({ ...board, box: { ...board.box, w: board.box.w * (WIDTH[i] ?? 1) }, ...PLUS[i] ? { plus: { x: PLUS[i], w: SMALL } } : {}, ...order(i, Number(SPARE[i])) }))
/** Best stars of each level, kept in this browser. A level opens when the one before has a star. */
export function parseShots(raw: string | null): number[] {
  let saved: unknown = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const list = Array.isArray(saved) ? saved : []; let open = true
  return SHOT_LEVELS.map((_, i) => { const n = open && Number.isInteger(list[i]) ? Math.min(3, Math.max(0, list[i] as number)) : 0; open = n > 0; return n })
}
export const nextShot = (stars: readonly number[]) => { const i = stars.indexOf(0); return i < 0 ? SHOT_LEVELS.length - 1 : i }
