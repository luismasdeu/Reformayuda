// Piezas compartidas por los dibujos
import { piezas } from "./dibujos2d.js";

export function utiles(h) {
  const { t, C, S, txt, azar, p } = h, base = piezas(h), { r, c, d, raya, lineas, persona } = base;
  const G = "#C9D3D6", AZ2 = "#BFE3F5", MAD = "#C98A4B", PIEL = "#F2C29B", GRIS = "#8A979C", VE = C.verde;
  const vaiven = (v, a = 8) => Math.sin(t * v) * a;
  const fila = (lista, f) => lista.map(f).join("");
  const moneda = base.euro;
  return {
    ...base, p, t, C, txt, azar, G, AZ2, MAD, PIEL, GRIS, VE, vaiven, fila, moneda,
    hoja: (w, alto, titulo, n) => `${r(-w / 2, -alto / 2, w, alto, "#fff", 22)}${titulo ? `${r(-w / 2, -alto / 2, w, 90, VE, 22)}${txt(titulo, 0, -alto / 2 + 62, Math.min(46, w / titulo.length * 1.3), "#fff")}` : ""}${lineas(-w / 2 + 30, -alto / 2 + (titulo ? 130 : 40), w - 60, n)}`,
    pantalla: (dentro) => `${r(-330, -240, 660, 420, C.tinta, 28)}${r(-295, -205, 590, 350, "#fff", 10)}${d("M-400 180 H400 L360 240 H-360 Z", G)}${dentro}`,
    movil: (dentro) => `${r(-170, -290, 340, 580, C.tinta, 46)}${r(-145, -250, 290, 500, "#fff", 18)}${r(-45, -275, 90, 14, GRIS, 7)}${dentro}`,
    sol: (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e}) rotate(${t * 20})">${fila([0, 1, 2, 3, 4, 5, 6, 7], (k) => `<path d="M0 -100 V-135" stroke="${C.amarillo}" stroke-width="16" stroke-linecap="round" transform="rotate(${k * 45})"/>`)}${c(0, 0, 72, C.amarillo)}</g>`,
    gotas: (x, y, n, color = "#2E8BC9") => Array.from({ length: n }, (_, k) => { const f = (t * (0.5 + azar(k) * 0.4) + azar(k + 2)) % 1; return `<path transform="translate(${x + k * 60} ${y + f * 220}) scale(.8)" d="M0 -30 Q24 6 0 20 Q-24 6 0 -30 Z" fill="${color}" opacity="${1 - f}"/>`; }).join(""),
    arbol: (x, y) => `${r(x - 18, y, 36, 100, MAD)}${c(x, y - 40, 75, "#43D17A")}`,
    lupa: (x, y, rad) => `<g transform="translate(${x} ${y})">${c(0, 0, rad, "rgba(191,227,245,.55)")}${raya(`M${rad * 0.72} ${rad * 0.72} L${rad * 1.6} ${rad * 1.6}`, MAD, rad * 0.32)}</g>`,
    billete: (w, a) => `${r(-w / 2, -a / 2, w, a, "#8FD6A4")}${c(0, 0, a * 0.3, "#D7F2E1")}${txt("€", 0, a * 0.14, a * 0.42)}`,
    saco: (s) => `${d(`M${-s * 0.3} ${-s * 0.55} Q${-s} ${s * 0.1} ${-s * 0.8} ${s * 0.6} Q0 ${s * 0.95} ${s * 0.8} ${s * 0.6} Q${s} ${s * 0.1} ${s * 0.3} ${-s * 0.55} Z`, MAD)}${d(`M${-s * 0.3} ${-s * 0.55} L${-s * 0.45} ${-s * 0.9} H${s * 0.45} L${s * 0.3} ${-s * 0.55} Z`, MAD)}${raya(`M${-s * 0.34} ${-s * 0.55} H${s * 0.34}`, C.tinta, 16)}${txt("€", 0, s * 0.35, s * 0.8, C.amarillo)}`,
    escalera: (x, y, a) => `${raya(`M${x - 45} ${y} V${y - a} M${x + 45} ${y} V${y - a}`, MAD, 18)}${fila(Array.from({ length: Math.floor(a / 70) }, (_, k) => y - 40 - k * 70), (yy) => raya(`M${x - 45} ${yy} H${x + 45}`, MAD, 14))}`,
    casco: (x, y) => d(`M${x - 66} ${y} Q${x} ${y - 90} ${x + 66} ${y} Z`, C.amarillo),
    cono: (x, y) => `${d(`M${x - 60} ${y} L${x} ${y - 160} L${x + 60} ${y} Z`, C.coral)}${raya(`M${x - 30} ${y - 70} H${x + 30}`, "#fff", 20)}`,
    bocadillo: (w, s) => `${r(-w / 2, -60, w, 120, "#fff", 46)}${d("M-30 58 L-50 110 L20 58 Z", "#fff")}${txt(s, 0, 22, Math.min(70, w / s.length * 1.55))}`,
    llave: (col = C.amarillo) => `${c(0, -90, 75, col)}${c(0, -100, 24, C.tinta)}${r(-18, -22, 36, 220, col, 8)}${r(16, 110, 56, 30, col, 6)}${r(16, 165, 40, 30, col, 6)}`,
    sobre: (w, col = "#fff") => `${r(-w / 2, -w * 0.32, w, w * 0.64, col, 14)}${d(`M${-w / 2} ${-w * 0.3} L0 ${w * 0.05} L${w / 2} ${-w * 0.3}`)}`,
    reloj: (rad) => `${c(0, 0, rad, "#fff")}${raya(`M0 0 V${-rad * 0.65} M0 0 L${Math.cos(t * 2.4) * rad * 0.45} ${Math.sin(t * 2.4) * rad * 0.45}`, C.tinta, rad * 0.1)}${c(0, 0, rad * 0.1, C.rojo)}`,
    llama: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s} ${s * (1 + vaiven(11, 0.08))})">${d("M0 -110 Q80 -20 60 40 Q40 100 0 100 Q-40 100 -60 40 Q-80 -20 0 -110 Z", C.coral)}${d("M0 -30 Q40 20 30 55 Q15 90 0 90 Q-15 90 -30 55 Q-40 20 0 -30 Z", C.amarillo)}</g>`,
    copo: (x, y, s) => `<g transform="translate(${x} ${y}) rotate(${t * 30})">${fila([0, 60, 120], (g) => `<path d="M0 ${-s} V${s}" stroke="#fff" stroke-width="${s * 0.16}" stroke-linecap="round" transform="rotate(${g})"/>`)}</g>`,
    mano: (col) => `${raya("M-120 30 L0 0", col, 46)}${c(0, 0, 42, PIEL)}`,
  };
}
