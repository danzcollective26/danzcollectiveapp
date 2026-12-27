/** Letra de 3×5 píxeles para carteles del estudio. */
export const GLYPHS: Record<string, string> = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110",
  E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101",
  I: "111010010010111", K: "101110100110101", L: "100100100100111", M: "101111111101101",
  N: "110101101101101", O: "010101101101010", P: "110101110100100", R: "110101110101101",
  S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010",
  Y: "101101010010010", Z: "111001010100111", " ": "000000000000000", "&": "010101010101011",
  "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110",
}

export function textWidth(text: string) {
  return text.length * 4 - 1
}

/**
 * Dibuja texto en píxeles. shear desplaza cada columna en vertical para
 * pegarlo a una pared isométrica (0.5 pared derecha, -0.5 pared izquierda).
 */
export function pixelText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, shear = 0) {
  ctx.fillStyle = color
  let u = 0
  for (const ch of text.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS[" "]!
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (g[row * 3 + col] !== "1") continue
        const cu = u + col
        ctx.fillRect(Math.round(x + cu), Math.round(y + row + cu * shear), 1, 1)
      }
    }
    u += 4
  }
}
