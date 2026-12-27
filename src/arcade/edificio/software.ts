let known: boolean | null = null

/** True when the browser draws 3D without a graphics card: there every pixel costs, so the scene goes at half size and without smoothing. */
export function softwareGl() {
  if (known !== null) return known
  const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return false
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  known = /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return known
}
