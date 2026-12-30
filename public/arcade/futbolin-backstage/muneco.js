// Monta cada muñeco con las piezas esculpidas y lo pinta según su camiseta. Nadie lleva cara, salvo Juanfranela.
import * as THREE from 'three';
import { PIEZAS, DATOS } from './escultura.js';
const raw = atob(DATOS), buf = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const CUERPO = ['camisa', 'cuello', 'puno', 'piel', 'pantalon', 'raya', 'media', 'vuelta', 'bota', 'suela', 'cordon', 'casquillo'];
const CARA = ['cara', 'ojo', 'pupila', 'brillo', 'ceja', 'boca', 'bigote'];
const FUERA = [...CUERPO, 'corbata', 'pajarita', 'cadena']; // lo que no es cabeza
// Dibujos de la camiseta; el número lo entiende el sombreador
export const DIBUJOS = [['liso', 'Lisa'], ['rayas', 'Rayas'], ['franja', 'Franja'], ['mitades', 'Mitades'], ['rombos', 'Rombos'], ['banda', 'Banda'], ['ajedrez', 'Ajedrez'], ['flor', 'Flores']];
export function man(kit, L = { skin: '#d8d2c6', head: ['lisa'] }, hd = false) { // mira hacia +z, con el origen en la barra
  const names = [...CUERPO, ...(L.face ? CARA : []), ...L.head], alt = kit.alt ?? '#f3f0e8';
  const C = { shirt: new THREE.Color(kit.shirt), trim: new THREE.Color(alt), stripe: new THREE.Color(alt), shorts: new THREE.Color(kit.shorts), sock: new THREE.Color(kit.sock), skin: new THREE.Color(L.skin), hair: new THREE.Color(L.hair ?? '#1f130c'), brow: mix(L.hair ?? '#1f130c', '#000000', 0.2), scalp: mix(L.hair ?? '#1f130c', L.skin, 0.5), eye: new THREE.Color('#fbf7ee'), pupil: new THREE.Color('#1b110c'), mouth: new THREE.Color('#8a2f28'), boot: new THREE.Color('#141416'), sole: new THREE.Color('#f3f0e8'), dark: new THREE.Color('#1c1b1e'), cap: new THREE.Color(L.cap ?? '#333333'), capd: mix(L.cap ?? '#333333', '#000000', 0.3), frame: new THREE.Color('#15151a'), accent: new THREE.Color(L.accent ?? '#d9ff6b'), gold: new THREE.Color(L.gold ?? '#e2a63a'), glass: new THREE.Color(L.glass ?? '#1a2a33') };
  let nv = 0, ni = 0; const lod = hd ? 2 : 1; for (const n of names) { nv += PIEZAS[n][lod][0]; ni += PIEZAS[n][lod][1]; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), lp = new Float32Array(nv * 4), c2 = new Float32Array(nv * 3), ix = new Uint32Array(ni); let v = 0, i = 0;
  const pat = Math.max(0, DIBUJOS.findIndex((d) => d[0] === kit.pat)) + 1, two = hd ? new THREE.Color(alt) : mix(alt, kit.shirt, 0.6); // en la mesa, camiseta casi lisa: el equipo se reconoce por un solo color
  for (const name of names) {
    const [mat, ...l] = PIEZAS[name], [cv, ci, op, on, oa, oi] = l[lod - 1], P = new Int16Array(buf.buffer, op, cv * 3), N = new Int8Array(buf.buffer, on, cv * 3), A = new Uint8Array(buf.buffer, oa, cv), I = new Uint16Array(buf.buffer, oi, ci), K = C[mat], face = name === 'cara', cab = !FUERA.includes(name); // la cabeza va algo hundida en los hombros
    for (let k = 0; k < cv; k++) {
      const q = (v + k) * 3, y = P[k * 3 + 1] / 300, z = P[k * 3 + 2] / 300, x = Math.abs(P[k * 3] / 300), ao = (A[k] / 255) ** 1.5; for (const o of [0, 1, 2]) { p[q + o] = P[k * 3 + o] / 3e5 - (o === 1 && cab ? 0.0028 : 0); n[q + o] = N[k * 3 + o] / 127; lp[(v + k) * 4 + o] = P[k * 3 + o] / 300; c2[q + o] = [two.r, two.g, two.b][o] * (0.2 + 0.8 * ao); }
      lp[(v + k) * 4 + 3] = name === 'camisa' ? pat : 0;
      const red = face ? 0.5 * Math.exp(-((x - 5.6) ** 2 + (y - 40.6) ** 2) / 5) * (z > 3) + 0.35 * Math.exp(-(x ** 2 + (y - 41.5) ** 2) / 4) * (z > 9) : 0; // colorete en mejillas y nariz
      c[q] = K.r * (0.22 + 0.78 * ao) * (1 + red * 0.12); c[q + 1] = K.g * (0.18 + 0.82 * ao) * (1 - red * 0.42); c[q + 2] = K.b * (0.18 + 0.82 * ao) * (1 - red * 0.45);
    }
    for (let k = 0; k < ci; k++) ix[i++] = I[k] + v; v += cv;
  }
  const g = new THREE.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); at('position', p, 3); at('normal', n, 3); at('color', c, 3); at('lp', lp, 4); at('c2', c2, 3); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
// La tela: dibujo de la camiseta y flor en el pecho, nítidos a cualquier distancia
export function tela(s) {
  s.vertexShader = 'attribute vec4 lp;attribute vec3 c2;varying vec4 vLp;varying vec3 vC2;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp=lp;vC2=c2;');
  s.fragmentShader = `varying vec4 vLp;varying vec3 vC2;
float aro(vec2 p,vec2 c,float r,float w){return abs(length(p-c)-r)-w;}
float florD(vec2 p){vec2 q=vec2(abs(p.x),abs(p.y));float d=length(p)-19.2;d=min(d,aro(q,vec2(0.,30.),17.8,2.6));d=min(d,aro(q,vec2(26.,15.),17.8,2.6));return d;}
float filo(float d){return clamp(.5-d/max(fwidth(d),1e-4),0.,1.);}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
if(vLp.w>.5){vec3 q=vLp.xyz;float P=floor(vLp.w+.5),m=0.;
 if(P==2.)m=filo(abs(fract(q.x/9.+.5)-.5)*9.-2.2);
 else if(P==3.)m=filo(abs(q.y-4.)-5.);
 else if(P==4.)m=filo(-q.x);
 else if(P==5.){vec2 k=vec2(q.x/8.,(q.y+2.)/11.);k=abs(fract(k)-.5);m=filo((k.x+k.y-.3)*8.);}
 else if(P==6.)m=filo(abs(q.x*.72+(q.y-4.)*(q.z>0.?1.:-1.)*.72)-4.);
 else if(P==7.){vec2 k=fract(vec2(q.x,q.y)/12.);m=mix(filo((.5-k.x)*12.),1.-filo((.5-k.x)*12.),filo((.5-k.y)*12.));}
 else if(P==8.){vec2 k=(fract(vec2(q.x/11.+.5+.5*step(.5,fract(q.y/22.)),q.y/11.))-.5)*11.;m=filo(florD(k*11.));}
 if(q.z>0.){float e=length((q.xy-vec2(0.,13.))/vec2(1.))-7.4;float a=filo(e);float f=filo(florD((q.xy-vec2(0.,13.))*8.2));float bg=P==1.?0.:a;m=mix(m,0.,bg);m=max(m*(1.-a),f);}
 diffuseColor.rgb=mix(diffuseColor.rgb,vC2,m);}`);
}
