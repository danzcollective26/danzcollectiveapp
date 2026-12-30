// Si algo no llega o el móvil no puede con el 3D, se dice y se ofrece reintentar: nunca se queda en «Poniendo el mantel…».
// La primera vez reintenta solo. Va antes que todos los demás.
(() => {
  const CLAVE = 'merendola.carga', caja = document.getElementById('load'), txt = document.getElementById('lt');
  let dicho = false;
  const veces = n => { try { if (n === undefined) return +sessionStorage.getItem(CLAVE) || 0; if (n) sessionStorage.setItem(CLAVE, n); else sessionStorage.removeItem(CLAVE); } catch { return 1; } };
  const falla = sin3d => {
    if (dicho || caja.hidden) return; dicho = true;
    const n = veces(); if (!sin3d && !n) { veces(1); if (veces()) return location.reload(); }
    txt.textContent = sin3d ? 'Este navegador no puede dibujar en 3D. Prueba con Chrome o reinicia el móvil.' : 'No ha cargado bien. Mira si tienes conexión.';
    const b = document.createElement('button'); b.className = 'go'; b.textContent = 'Reintentar'; b.onclick = () => { veces(0); location.reload(); }; txt.after(b);
  };
  addEventListener('error', e => { if (e.target && e.target.tagName === 'SCRIPT') falla(false); else if (e.target === window) falla(/webgl/i.test(e.message || '')); }, true);
  // Conexión muy lenta: se avisa, sin cortar la carga
  setTimeout(() => { if (!caja.hidden && !dicho) txt.textContent = 'Va lento, pero sigue cargando…'; }, 12000);
  // Si pasado medio minuto sigue igual, algún archivo se ha quedado sin respuesta: se ofrece volver a pedirlo
  setTimeout(() => { if (!caja.hidden && !dicho) { veces(1); falla(false); } }, 30000);
  addEventListener('load', () => { if (caja.hidden) veces(0); });
})();
