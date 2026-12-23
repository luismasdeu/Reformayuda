// Atajos para escribir escenas: cada una es una lista de piezas [x, y, svg, giro]
import { utiles } from "./dibujos2d_u.js";

export function atajos(h) {
  const u = utiles(h), { p, t, r, c, d, raya, txt, lineas, casa, persona, check, cruz, moneda, vaiven, C, G, VE } = u;
  const g = (x, y, e, s, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${e})">${s}</g>`;
  return {
    ...u, g,
    S_: (...piezas) => () => piezas.map(([x, y, s, giro], k) => p(k, x, y, s, giro || 0)).join(""),
    P: (col, e = 1) => g(0, 0, e, persona(col)),
    H: (w, f, techo) => casa(w, f, techo),
    B: (s, w = 260) => u.bocadillo(w, s),
    OK: (e = 1) => g(0, 0, e, check),
    NO: (e = 1) => g(0, 0, e, cruz),
    E: (rad = 50) => moneda(rad),
    T: (s, tam = 60, col = "#fff") => txt(s, 0, tam * 0.35, tam, col),
    K: (s, w = 300, f = C.amarillo, col = C.tinta) => `${r(-w / 2, -55, w, 110, f, 26)}${txt(s, 0, 20, Math.min(62, w / s.length * 1.5), col)}`,
    Q: (w, a, f, rx = 18) => r(-w / 2, -a / 2, w, a, f, rx),
    O: (rad, f) => c(0, 0, rad, f),
    D: (path, f) => d(path, f),
    L: (path, col, ancho) => raya(path, col, ancho),
    A: (col = C.amarillo) => raya("M-60 0 H60 M24 -36 L62 0 L24 36", col, 22),
    N: (n, lista) => Array.from({ length: n }, (_, k) => lista(k)).join(""),
  };
}
