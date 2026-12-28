// Reel «por qué hice Obrayuda»: escenas propias y Obri animado (boca con la voz, saltos, gestos y paseos).
// Mismo contrato que escena2d.js: window.preparar(tiempos, escenas, extra) y window.pintar(t).
import { obriSVG, G } from "./mascota.mjs";

const C = { verde: "#0D7A63", amarillo: "#FFC23D", coral: "#FF6B4A", crema: "#FFF4E0", tinta: "#11302A", blanco: "#fff", rojo: "#E5322D", noche: "#0B1A33", azul: "#4FB3E8", ok: "#43D17A" };
const S = `stroke="${C.tinta}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;
const $ = (id) => document.getElementById(id);
const clamp = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const muelle = (v) => { v = clamp(v); return v === 0 ? 0 : 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; };
const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mezcla = (a, b, v) => a + (b - a) * v;

let T = [], E = [], t = 0, lt = 0, dur = 1;
const en = (f) => f * dur;                                   // instante de la escena por fracción
const pop = (f, x, y, dentro, giro = 0) => { const v = muelle((lt - en(f)) / 0.38); return v ? `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${v})">${dentro}</g>` : ""; };
const txt = (s, x, y, tam, color = C.tinta, extra = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${tam}" fill="${color}" ${extra}>${s}</text>`;
const caja = (w, h, fondo, r = 30) => `<rect x="${-w / 2}" y="${-h / 2 + 12}" width="${w}" height="${h}" rx="${r}" fill="rgba(0,0,0,.3)"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${r}" fill="${fondo}" ${S}/>`;
const placa = (s, w, fondo, color, tam = 56, h = tam * 2) => caja(w, h, fondo) + txt(s, 0, tam * 0.35, tam, color);
const estrellas = () => Array.from({ length: 70 }, (_, k) => `<circle cx="${azar(k) * 1080}" cy="${azar(k + 9) * 1900}" r="${1.5 + azar(k + 2) * 2.5}" fill="#fff" opacity="${0.15 + 0.4 * Math.abs(Math.sin(t * 1.4 + k))}"/>`).join("");
const noche = (c = C.noche) => `<rect width="1080" height="1920" fill="${c}"/>${estrellas()}`;
const confeti = (n) => Array.from({ length: n }, (_, k) => { const f = (t * (0.3 + azar(k) * 0.4) + azar(k + 5)) % 1; return `<rect x="-9" y="-16" width="18" height="32" rx="4" fill="${[C.amarillo, C.coral, C.ok, C.azul][k % 4]}" transform="translate(${azar(k + 2) * 1080} ${-50 + f * 1950}) rotate(${t * 200 + k * 30})"/>`; }).join("");
const moneda = `<circle r="44" fill="${C.amarillo}" ${S}/>${txt("€", 0, 20, 56)}`;
const lupa = `<circle r="86" fill="rgba(160,220,255,.35)" ${S}/><circle r="86" fill="none" stroke="${C.amarillo}" stroke-width="20"/><path d="M62 62 L150 150" stroke="${C.tinta}" stroke-width="42" stroke-linecap="round"/><path d="M62 62 L148 148" stroke="${C.coral}" stroke-width="24" stroke-linecap="round"/>`;
// texto que se va escribiendo entre dos momentos
const teclea = (s, a, b) => s.slice(0, Math.round(s.length * clamp((lt - en(a)) / Math.max(0.1, en(b - a)))));
const barra = (texto, y, tam, w = 940) => `<g transform="translate(540 ${y})">${caja(w, tam * 2.1, "#fff", tam)}<g transform="translate(${-w / 2 + 70} 0)"><circle r="24" fill="none" stroke="${C.verde}" stroke-width="10"/><path d="M18 18 L40 40" stroke="${C.verde}" stroke-width="12" stroke-linecap="round"/></g><text x="${-w / 2 + 135}" y="${tam * 0.35}" font-size="${tam}" fill="${C.tinta}">${texto}<tspan fill="${C.coral}" opacity="${Math.sin(t * 9) > 0 ? 1 : 0}">|</tspan></text></g>`;
const telefono = (img, x, y, w, giro = 0, alto = 2) => { const h = w * alto; return `<g transform="translate(${x} ${y}) rotate(${giro})"><rect x="${-w / 2 - 18}" y="${-h / 2 - 18}" width="${w + 36}" height="${h + 36}" rx="64" fill="#000" ${S}/><clipPath id="clip-${img}"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="48"/></clipPath><image href="/historia/${img}.jpg" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" preserveAspectRatio="xMidYMin slice" clip-path="url(#clip-${img})"/><rect x="-62" y="${-h / 2 + 10}" width="124" height="28" rx="14" fill="#000"/></g>`; };

// ---------- Obri ----------
// pista: [[fracción, x, y, escala, gesto, {salto, gira, aplasta}], ...]  Se interpola entre puntos, con salto en arco.
function obri(pista) {
  let k = 0; while (k < pista.length - 1 && lt >= en(pista[k + 1][0])) k++;
  const a = pista[Math.max(0, k - 1)], b = pista[k], desde = en(b[0]);
  const o = b[5] || {}, viaje = k ? Math.min(o.tarda || 0.5, Math.max(0.2, dur - desde)) : 0.001;
  const v = clamp((lt - desde) / viaje), m = suave(v);
  let x = mezcla(a[1], b[1], m), y = mezcla(a[2], b[2], m);
  const e = mezcla(a[3], b[3], m), dist = Math.hypot(b[1] - a[1], b[2] - a[2]);
  const camina = k && o.anda && v < 1, salta = k && !o.anda && v < 1 && dist > 40;
  if (salta) y -= Math.sin(Math.PI * v) * (o.salto ?? 170);
  if (camina) y -= Math.abs(Math.sin(lt * 17)) * 14 * e;
  // gesto: pasa del anterior al nuevo con rebote
  const g0 = G[a[4]] || G.reposo, g1 = G[b[4]] || G.reposo, mg = k ? muelle((lt - desde) / 0.4) : 1;
  const brazos = g1.b.map((val, i) => mezcla(g0.b[i], val, mg));
  if (b[4] === "saluda") brazos[3] += Math.sin(t * 14) * 28;
  if (b[4] === "senala" || b[4] === "arriba") brazos[2] += Math.sin(t * 7) * 7;
  if (b[4] === "celebra") { brazos[1] += Math.sin(t * 15) * 18; brazos[3] -= Math.sin(t * 15) * 18; y -= Math.abs(Math.sin(t * 8)) * 28 * e; }
  brazos[0] += Math.sin(t * 3.1) * 4; brazos[2] -= Math.sin(t * 2.7) * 4;
  // aplastamiento: se encoge antes de saltar, se estira en el aire y rebota al caer
  let sy = 1 + Math.sin(t * 5.2) * 0.022;
  if (salta) sy += Math.sin(Math.PI * v) * 0.12;
  const cae = lt - desde - viaje; if (k && !o.anda && dist > 40 && cae > 0 && cae < 0.45) sy -= Math.sin(cae * 17) * Math.exp(-cae * 9) * 0.32;
  if (k === 0 && lt < 0.6 && !o.quieto) sy *= 0.6 + 0.4 * muelle(lt / 0.45);
  if (o.aplasta) sy *= mezcla(1, o.aplasta, suave((lt - desde - 0.1) / 0.3));
  const giro = (o.gira ? mezcla(0, o.gira, suave((lt - desde) / 0.45)) : 0) + Math.sin(t * 2.3) * 2.2 + (camina ? Math.sign(b[1] - a[1]) * 7 : 0);
  // boca: sigue a la voz; si no habla, la del gesto
  const s = E.s, habla = (s.pal || []).find((p) => lt - 0.1 >= p.ini && lt - 0.1 <= p.fin);
  const boca = habla ? ["abierta", "grande", "sonrisa", "abierta", "plana"][Math.floor(lt * 11 + habla.w.length) % 5] : g1.boca;
  const parpadeo = (t % 2.9) < 0.11, felices = g1.ojos === "felices";
  const attr = (id, n, val) => $(id).setAttribute(n, val);
  attr("obri", "transform", `translate(${x} ${y}) rotate(${giro}) scale(${e * (2 - sy)} ${e * sy}) translate(-150 -355)`);
  [["o-ls", 0], ["o-le", 1], ["o-rs", 2], ["o-re", 3]].forEach(([id, i]) => attr(id, "transform", `rotate(${brazos[i]})`));
  attr("o-pi", "transform", camina ? `rotate(${Math.sin(lt * 17) * 24} 115 312)` : salta ? "rotate(22 115 312)" : "");
  attr("o-pd", "transform", camina ? `rotate(${-Math.sin(lt * 17) * 24} 185 312)` : salta ? "rotate(-22 185 312)" : "");
  ["sonrisa", "abierta", "grande", "plana", "triste", "ladeada"].forEach((n) => attr(`o-b-${n}`, "opacity", n === boca ? 1 : 0));
  attr("o-ojos", "opacity", parpadeo || felices ? 0 : 1); attr("o-ojosf", "opacity", parpadeo || felices ? 1 : 0);
  attr("o-pupilas", "transform", `translate(${g1.mirar[0] + Math.sin(t * 1.1) * 2} ${g1.mirar[1]})`);
  attr("o-ci", "transform", `translate(0 ${g1.cejas[0] - (habla ? 2 : 0)}) rotate(${g1.cejas[1]} 122 198)`);
  attr("o-cd", "transform", `translate(0 ${g1.cejas[2] - (habla ? 2 : 0)}) rotate(${g1.cejas[3]} 178 198)`);
  attr("o-pulgar", "opacity", b[4] === "pulgar" ? 1 : 0);
  return { x, y, e };
}

// ---------- escenas ----------
// cada una devuelve { fondo, detras, delante, pista, cam }
const ESCENAS = {
  buscador: () => ({
    fondo: noche(),
    detras: barra(teclea("subvenciones para obras", 0.08, 0.6), 1150, 62) + pop(0.45, 260, 540, placa("SUBVENCIONES", 420, C.amarillo, C.tinta, 46), -8) + pop(0.6, 820, 600, placa("OBRAS", 300, C.coral, "#fff", 56), 7),
    pista: [[0, 260, 1080, 1.35, "saluda"], [0.3, 540, 1080, 1.4, "senala", { salto: 220 }], [0.68, 830, 1080, 1.3, "piensa", { salto: 180 }]],
  }),
  nombre: () => {
    const obra = teclea("obra", 0.06, 0.24), ayuda = teclea("ayuda", 0.5, 0.68), junto = obra + ayuda + (lt > en(0.86) ? ".es" : "");
    const x = 540 - 300 + junto.length * 62;
    return { fondo: noche("#0E2A22"),
      detras: `<g transform="translate(540 1190)">${caja(960, 190, "#fff", 40)}<text x="-430" y="38" font-size="112" fill="${C.tinta}">${ayuda ? "obr" : obra}<tspan fill="${C.coral}">${ayuda}</tspan><tspan fill="${C.verde}">${lt > en(0.86) ? ".es" : ""}</tspan><tspan fill="${C.coral}" opacity="${Math.sin(t * 9) > 0 ? 1 : 0}">|</tspan></text></g>`
        + pop(0.26, 290, 600, `${caja(400, 330, C.crema)}<g transform="translate(0 -30)">${[0, 1, 2].map((f) => [0, 1].map((c) => `<rect x="${-130 + c * 135 + (f % 2) * 30}" y="${40 - f * 52}" width="125" height="46" rx="8" fill="${C.coral}" ${S}/>`).join("")).join("")}</g>${txt("LA OBRA", 0, 135, 52)}`, -6)
        + pop(0.72, 790, 600, `${caja(400, 330, C.crema)}<g transform="translate(0 -30) scale(1.7)">${moneda}</g>${txt("LA AYUDA", 0, 135, 52)}`, 6),
      pista: [[0, 180, 1100, 0.82, "senala"], [0.14, x - 120 < 320 ? 320 : 380, 1100, 0.82, "arriba"], [0.34, 540, 1100, 0.9, "celebra"], [0.52, 640, 1100, 0.82, "senala"], [0.72, 820, 1100, 0.82, "pulgar"]] };
  },
  coco: () => {
    const pulsa = lt > en(0.78) ? Math.min(30, (lt - en(0.78)) * 260) : 0;
    return { fondo: noche("#161A2E"),
      detras: `<g transform="translate(540 1270)"><rect x="-300" y="-60" width="600" height="190" rx="36" fill="#05080F"/><g transform="translate(0 ${pulsa})"><rect x="-300" y="-100" width="600" height="190" rx="36" fill="#3A4256" ${S}/>${txt("Enter ↵", 0, 32, 90, "#fff")}</g></g>`
        + pop(0.3, 840, 520, `${caja(360, 190, "#fff", 80)}${txt("cri… cri…", 0, 18, 62, "#66718A")}`, 6),
      delante: lt > en(0.8) ? `<rect width="1080" height="1920" fill="#fff" opacity="${Math.max(0, 0.7 - (lt - en(0.8)) * 3)}"/>` : "",
      pista: [[0, 540, 900, 1.7, "encoge"], [0.45, 540, 900, 1.7, "piensa"], [0.72, 540, 1185 + pulsa, 1.45, "celebra", { salto: 320, tarda: 0.32 }]] };
  },
  casa: () => {
    const papeles = [["LICENCIA", 0.42, 250, C.crema], ["DECLARACIÓN", 0.56, 800, "#fff"], ["RESPONSABLE", 0.64, 780, "#fff"], ["PRESUPUESTO", 0.74, 300, C.crema], ["REFORMA INTEGRAL", 0.34, 700, C.amarillo]];
    const teja = lt > en(0.2) ? clamp((lt - en(0.2)) / 0.55) : 0;
    return { fondo: `<rect width="1080" height="1920" fill="#9CC7E0"/><circle cx="900" cy="330" r="90" fill="${C.amarillo}"/><path d="M0 1130 Q300 960 620 1120 T1080 1080 V1920 H0 Z" fill="#8DAA5B"/><path d="M0 1350 Q400 1240 1080 1340 V1920 H0 Z" fill="#6F8C45"/>`,
      detras: `<g transform="translate(540 1010) rotate(${lt < en(0.3) ? Math.sin(lt * 40) * 0.6 : 0})"><rect x="-300" y="-80" width="600" height="360" fill="#E9DCC0" ${S}/><path d="M-360 -70 L-40 -290 L80 -240 L360 -70 Z" fill="#A9553A" ${S}/><rect x="-60" y="90" width="120" height="190" fill="#6B4A32" ${S}/><rect x="-240" y="30" width="130" height="120" fill="#3D5566" ${S}/><rect x="130" y="30" width="130" height="120" fill="#3D5566" ${S}/><path d="M-240 30 L-110 150 M130 150 L260 40" stroke="#B9C9D2" stroke-width="7"/><path d="M180 -60 l-30 50 l45 40 l-35 60 M-280 180 l50 20 l-20 50" fill="none" stroke="${C.tinta}" stroke-width="7"/></g>`
        + (teja ? `<rect x="-45" y="-22" width="90" height="44" rx="8" fill="#A9553A" ${S} transform="translate(${760 + teja * 70} ${860 + teja * teja * 440}) rotate(${teja * 300})"/>` : ""),
      delante: papeles.map(([p, f, x, c], k) => { if (lt < en(f)) return ""; const v = clamp((lt - en(f)) / 0.6); return `<g transform="translate(${x} ${mezcla(-100, 560 + (k % 3) * 120, v * v)}) rotate(${(k % 2 ? 9 : -9) * (2 - v)})">${placa(p, p.length * 34 + 90, c, C.tinta, 48, 120)}</g>`; }).join(""),
      pista: [[0, -120, 1420, 1.1, "saluda"], [0.02, 250, 1420, 1.15, "senala", { anda: true, tarda: 0.9 }], [0.36, 540, 1420, 1.2, "sorpresa"], [0.6, 540, 1430, 1.2, "ohno"]] };
  },
  lupa: () => {
    const fuera = lt > en(0.52);
    const dia = 1 + Math.floor(clamp((lt - en(0.55)) / en(0.4)) * 6);
    return { fondo: noche("#152447"),
      detras: pop(0.04, 540, 790, `${caja(820, 520, fuera ? "#E9EDF3" : "#fff")}<rect x="-410" y="-260" width="820" height="80" rx="30" fill="#3A4256"/>${[0, 1, 2].map((i) => `<circle cx="${-370 + i * 36}" cy="-220" r="12" fill="${[C.coral, C.amarillo, C.ok][i]}"/>`).join("")}${fuera ? txt("?", 0, 60, 230, "#8791A6") + txt("No se encuentra la página", 0, 190, 46, "#8791A6") : `<rect x="-340" y="-130" width="680" height="200" rx="24" fill="${C.amarillo}" ${S}/>${txt("¡AYUDAS PARA", 0, -50, 64)}${txt("REHABILITAR!", 0, 30, 64)}${txt("anuncio", 0, 160, 44, "#8791A6")}`}`)
        + (lt > en(0.55) ? pop(0.55, 880, 560, `${caja(220, 220, "#fff")}<rect x="-110" y="-110" width="220" height="60" rx="24" fill="${C.rojo}"/>${txt("DÍA", 0, -66, 40, "#fff")}${txt(String(dia), 0, 68, 120)}`, 6) : ""),
      delante: `<g transform="translate(${540 + Math.sin(t * 2.4) * 250} ${1000 + Math.cos(t * 3.1) * 90})" opacity="${lt > en(0.3) ? 1 : 0}"><g transform="scale(.9)">${lupa}</g></g>`,
      pista: [[0, 200, 1420, 1.15, "senala"], [0.3, 250, 1420, 1.15, "celebra"], [0.54, 820, 1420, 1.15, "sorpresa", { anda: true, tarda: 0.6 }], [0.72, 300, 1420, 1.15, "piensa", { anda: true, tarda: 0.8 }], [0.9, 500, 1420, 1.15, "triste"]] };
  },
  laberinto: () => {
    // paredes del laberinto y recorrido de Obri, con dos callejones sin salida
    const pared = "M60 520 H1020 M60 520 V1440 M1020 520 V1300 M60 1440 H860 M220 520 V900 M220 900 H420 M380 660 H860 M860 660 V980 M620 660 V1140 M220 1060 H620 M220 1060 V1280 M420 1280 H860 M860 1140 V1280 M760 1140 H1020";
    const rotulo = (f, x, y, s) => pop(f, x, y, placa(s, s.length * 26 + 70, C.rojo, "#fff", 40, 90), -6);
    return { fondo: `<rect width="1080" height="1920" fill="#1B2340"/>${estrellas()}`,
      detras: `<rect x="60" y="520" width="960" height="920" fill="#F3EEE1"/><path d="${pared}" fill="none" stroke="#3D4A78" stroke-width="30" stroke-linecap="round"/>` + rotulo(0.2, 330, 600, "PDF de 40 págs.") + rotulo(0.4, 760, 1060, "Enlace roto") + rotulo(0.55, 330, 1180, "Error 404"),
      delante: lt > en(0.7) ? pop(0.7, 540, 800, `${caja(880, 270, C.tinta)}${txt("PARECE QUE NO", 0, -20, 82, "#fff")}${txt("QUIEREN QUE LAS PIDAS", 0, 80, 66, C.amarillo)}`, -3) : "",
      pista: [[0, 140, 700, 0.62, "senala"], [0.08, 140, 1000, 0.62, "senala", { anda: true, tarda: 0.6 }], [0.2, 320, 800, 0.62, "sorpresa", { anda: true, tarda: 0.5 }], [0.3, 520, 1000, 0.62, "piensa", { anda: true, tarda: 0.6 }], [0.4, 740, 1000, 0.62, "ohno", { anda: true, tarda: 0.5 }], [0.5, 320, 1230, 0.62, "triste", { anda: true, tarda: 0.7 }], [0.68, 540, 1400, 0.85, "encoge", { salto: 220 }]] };
  },
  agotado: () => {
    const golpe = lt - en(0.68), tiembla = golpe > 0 && golpe < 0.5 ? Math.sin(golpe * 80) * 24 * (1 - golpe * 2) : 0;
    return { fondo: `<rect width="1080" height="1920" fill="${golpe > 0 ? "#3A1420" : "#22304F"}"/>${estrellas()}`, cam: tiembla,
      detras: pop(0.03, 400, 640, `${caja(640, 260, "#fff", 60)}<path d="M-190 128 l-40 90 l130 -88" fill="#fff" ${S}/>${txt("«¿La subvención?", 0, -20, 66)}${txt("Salió esta semana»", 0, 62, 54)}`)
        + pop(0.3, 760, 1050, `<rect x="-160" y="-130" width="320" height="270" rx="60" fill="#F08FA8" ${S}/><rect x="-60" y="-150" width="120" height="26" rx="12" fill="${C.tinta}"/>${txt("0 €", 0, 40, 110)}<path d="M-100 140 v40 M100 140 v40" ${S}/>`)
        + (lt > en(0.45) ? `<g transform="translate(${760 + Math.sin(t * 5) * 90} ${830 + Math.sin(t * 8) * 30})"><ellipse cx="-20" rx="22" ry="12" fill="#C9C2AE" transform="rotate(${Math.sin(t * 30) * 30})"/><ellipse cx="20" rx="22" ry="12" fill="#C9C2AE" transform="rotate(${-Math.sin(t * 30) * 30})"/></g>` : ""),
      delante: golpe > 0 ? `<g transform="translate(560 850) rotate(-13) scale(${1 + 1.6 * (1 - suave(golpe / 0.18))})"><rect x="-420" y="-120" width="840" height="240" rx="24" fill="rgba(255,255,255,.93)" stroke="${C.rojo}" stroke-width="24"/>${txt("AGOTADO", 0, 60, 170, C.rojo)}</g>` : "",
      pista: [[0, 260, 1420, 1.25, "saluda"], [0.24, 330, 1420, 1.25, "sorpresa"], [0.45, 360, 1420, 1.25, "ohno"], [0.72, 380, 1420, 1.25, "triste", { gira: -14, aplasta: 0.72 }]] };
  },
  solucion: () => {
    const paso = lt < en(0.34) ? 0 : lt < en(0.62) ? 1 : 2, desde = en([0.04, 0.34, 0.62][paso]), v = muelle((lt - desde) / 0.45);
    const etiqueta = ["Pon dónde vives", "Mira tus subvenciones", "Plazo y enlace oficial"][paso];
    return { fondo: `<rect width="1080" height="1920" fill="${C.verde}"/>${Array.from({ length: 20 }, (_, k) => { const a = k / 20 * 6.283 + t * 0.12; return `<path d="M540 900 L${540 + Math.cos(a) * 1500} ${900 + Math.sin(a) * 1500} L${540 + Math.cos(a + 0.13) * 1500} ${900 + Math.sin(a + 0.13) * 1500} Z" fill="#fff" opacity=".05"/>`; }).join("")}`,
      detras: lt > en(0.04) ? `<g transform="translate(${(1 - v) * 700} 0)">${telefono("app" + paso, 640, 1015, 495, (paso - 1) * 2)}</g>` : "",
      delante: pop([0.08, 0.38, 0.66][paso], 540, 465, placa(etiqueta, etiqueta.length * 30 + 120, C.tinta, "#fff", 54, 112)) + pop(0.85, 800, 1400, placa("SIN REGISTRO", 440, C.amarillo, C.tinta, 56, 130), -7),
      pista: [[0, 170, 1430, 0.95, "senala"], [0.34, 180, 1150, 0.95, "arriba", { salto: 200 }], [0.62, 170, 1430, 0.95, "senala", { salto: 160 }], [0.86, 200, 1430, 1.05, "pulgar"]] };
  },
  sorpresa: () => ({
    fondo: noche("#2A1450"),
    detras: pop(0.3, 310, 650, `${caja(440, 400, "#fff")}${txt("IBI", 0, -50, 130, C.verde)}${txt("rebajas", 0, 60, 66)}${txt("según tu ayuntamiento", 0, 140, 34, "#66718A")}`, -6)
      + pop(0.55, 780, 720, `${caja(440, 440, "#fff")}${txt("hasta", 0, -125, 52)}${txt("95 %", 0, 5, 140, C.coral)}${txt("menos en el", 0, 75, 40)}${txt("impuesto de obras", 0, 122, 40)}${txt("según tu ayuntamiento", 0, 180, 34, "#66718A")}`, 6),
    delante: lt > en(0.6) ? confeti(30) : "",
    pista: [[0, 540, 1430, 1.3, "piensa"], [0.28, 260, 1420, 1.2, "sorpresa"], [0.54, 800, 1420, 1.2, "sorpresa", { salto: 260 }], [0.82, 540, 1420, 1.35, "celebra"]] }),
  cta: () => {
    const burbuja = lt > en(0.55);
    return { fondo: noche("#0F2B3D"),
      detras: pop(0.04, 540, 640, placa("ES GRATIS", 620, C.amarillo, C.tinta, 100, 190), -3)
        + pop(0.32, 540, 850, `${caja(900, 160, "#fff")}${txt("¿Te llevas la guía?", 0, 24, 68)}`)
        + pop(0.55, 540, 1060, `${caja(920, 170, "#fff", 85)}<text x="-390" y="30" font-size="84" fill="${C.tinta}">${teclea("GUÍA", 0.6, 0.78)}<tspan fill="${C.coral}" opacity="${Math.sin(t * 9) > 0 ? 1 : 0}">|</tspan></text><g transform="translate(370 0)"><circle r="56" fill="${C.azul}"/><path d="M-24 -22 L32 0 L-24 22 L-12 0 Z" fill="#fff"/></g>`)
        + pop(0.84, 540, 1240, placa("Por mensaje privado", 640, C.tinta, "#fff", 50, 100)),
      delante: burbuja ? confeti(36) : "",
      pista: [[0, 540, 1520, 1.1, "celebra"], [0.34, 170, 1470, 1.05, "senala", { salto: 200 }], [0.8, 870, 1470, 1.05, "pulgar", { salto: 260 }]] };
  },
  // ---------- presentación de Obri («Hola, soy Obri») ----------
  p_cartera: () => ({
    fondo: `<rect width="1080" height="1920" fill="#22385C"/>`,
    detras: billetes(0.45),
    delante: cartera(1360, suave((lt - 0.25) / 0.45)) + (lt > 0.8 ? mosca(clamp((lt - 0.8) / 1.4)) : ""),
    pista: [[0, 540, 1360, 1.9, "triste", { quieto: true }]] }),
  p_hola: () => ({
    fondo: rayos(C.verde),
    detras: billetes(1),
    delante: pop(0.4, 540, 610, placa("¡Hola! Soy Obri", 760, C.amarillo, C.tinta, 76, 160), -4),
    pista: [[0, 540, 1360, 1.9, "triste", { quieto: true }], [0.06, 540, 1440, 1.7, "sorpresa", { salto: 260 }], [0.38, 540, 1430, 1.7, "saluda"], [0.75, 540, 1440, 1.6, "celebra"]] }),
  p_lupa: () => ({
    fondo: noche("#3A2370"),
    detras: pop(0.1, 300, 640, `${caja(380, 380, "#fff")}${txt("BOE", 0, -40, 120, C.verde)}${[40, 85, 130].map((y) => `<rect x="-140" y="${y}" width="280" height="18" rx="9" fill="#C5D6CF"/>`).join("")}`, -7)
      + pop(0.45, 780, 720, `${caja(380, 380, "#fff")}${txt("Boletines", 0, -105, 66, C.coral)}${txt("oficiales", 0, -45, 60, C.coral)}${[20, 65, 110, 155].map((y) => `<rect x="-140" y="${y - 20}" width="280" height="18" rx="9" fill="#C5D6CF"/>`).join("")}`, 7)
      + pop(0.02, 540, 440, placa("Cada mañana ☀", 520, C.amarillo, C.tinta, 52, 110), -3),
    delante: `<g transform="translate(${540 + Math.sin(t * 2.2) * 260} ${860 + Math.cos(t * 3) * 70}) scale(.9)">${lupa}</g>`,
    pista: [[0, 260, 1430, 1.25, "senala"], [0.5, 800, 1430, 1.25, "piensa", { salto: 200 }]] }),
  p_papeles: () => {
    const sube = suave(lt / (dur * 0.6));
    return { fondo: `<rect width="1080" height="1920" fill="#2F5D62"/>`,
      delante: Array.from({ length: 46 }, (_, k) => { const x = 70 + azar(k) * 940, fin = 1500 - (k % 9) * 52 - azar(k + 3) * 60, v = clamp((lt - azar(k + 7) * dur * 0.55) / 0.6); return v ? `<g transform="translate(${x} ${mezcla(-150, fin, v * v)}) rotate(${(azar(k + 1) - 0.5) * 70})"><rect x="-90" y="-115" width="180" height="230" rx="10" fill="#fff" ${S}/>${[-60, -20, 20, 60].map((y) => `<rect x="-60" y="${y}" width="120" height="12" rx="6" fill="#B9CDC6"/>`).join("")}</g>` : ""; }).join("")
        + pop(0.6, 540, 640, placa("Te lo cuento claro", 760, C.amarillo, C.tinta, 68, 150), -4),
      pista: [[0, 540, 1330 - sube * 40, 1.35, "ohno"]] };
  },
  p_movil: () => {
    const paso = lt < dur / 2 ? 0 : 1, v = muelle((lt - (paso ? dur / 2 : 0.05)) / 0.45);
    return { fondo: rayos(C.verde),
      detras: `<g transform="translate(${(1 - v) * 700} 0)">${telefono("app" + paso, 690, 960, 440, paso ? 3 : -2)}</g>`,
      delante: pop(0.35, 300, 640, placa("GRATIS", 370, C.amarillo, C.tinta, 72, 140), -8) + pop(0.65, 320, 820, placa("Sin registro", 430, "#fff", C.tinta, 56, 120), 5),
      pista: [[0, 210, 1430, 1.15, "senala"], [0.6, 220, 1430, 1.2, "pulgar"]] };
  },
  p_megafono: () => ({
    fondo: rayos("#B8442E"),
    detras: pop(0.25, 540, 630, `${caja(860, 210, "#fff", 60)}<g transform="translate(-320 0)"><circle r="66" fill="${C.coral}"/><path d="M-30 20 Q-20 10 -20 -10 Q-18 -34 0 -34 Q18 -34 20 -10 Q20 10 30 20 Z M-9 28 Q0 40 9 28 Z" fill="#fff"/></g>${txt("¡Ayuda nueva!", 75, -5, 66)}${txt("Móvil o Telegram", 75, 66, 46, "#2AA6DF")}`, -3),
    delante: `<g transform="translate(560 1130) rotate(-12)"><path d="M0 -40 L250 -130 V130 L0 40 Z" fill="${C.amarillo}" ${S}/><rect x="-80" y="-42" width="90" height="84" rx="22" fill="#fff" ${S}/>${[0, 1, 2].map((k) => { const f = (t * 1.5 + k / 3) % 1; return `<path d="M${290 + f * 120} ${-90 - f * 50} Q${350 + f * 160} 0 ${290 + f * 120} ${90 + f * 50}" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity="${1 - f}"/>`; }).join("")}</g>`,
    pista: [[0, 330, 1440, 1.45, "senala"]] }),
  p_fiesta: () => ({
    fondo: rayos("#5B2A86"),
    delante: confeti(60) + pop(0.05, 540, 630, placa("¡SÍGUENOS!", 700, C.amarillo, C.tinta, 100, 200), -5),
    pista: [[0, 540, 1440, 1.7, "celebra"], [0.55, 540, 1440, 1.7, "saluda"]] }),
};

const rayos = (c) => `<rect width="1080" height="1920" fill="${c}"/>${Array.from({ length: 20 }, (_, k) => { const a = k / 20 * 6.283 + t * 0.12; return `<path d="M540 1000 L${540 + Math.cos(a) * 1600} ${1000 + Math.sin(a) * 1600} L${540 + Math.cos(a + 0.13) * 1600} ${1000 + Math.sin(a + 0.13) * 1600} Z" fill="#fff" opacity=".07"/>`; }).join("")}`;
// billetes cayendo por detrás de Obri (v: cuántos se ven)
const billetes = (v) => Array.from({ length: Math.round(26 * v) }, (_, k) => { const f = (t * (0.22 + azar(k) * 0.18) + azar(k + 5)) % 1; return `<g transform="translate(${80 + azar(k + 2) * 920 + Math.sin(t * 2 + k) * 30} ${-80 + f * 1560}) rotate(${Math.sin(t * 2.4 + k) * 35})"><rect x="-75" y="-40" width="150" height="80" rx="10" fill="#7FD6A0" ${S}/><circle r="25" fill="#BFF0D2"/>${txt("€", 0, 15, 44)}</g>`; }).join("");
// cartera de las de abrir, sujeta con las dos manos de Obri (se dibuja en sus coordenadas; v: 0 cerrada, 1 abierta)
const cartera = (y, v, e = 1.9) => {
  const cuero = "#8A5533", claro = "#B07548", r = `stroke="${C.tinta}" stroke-width="4" stroke-linejoin="round"`;
  const mano = (x) => `<path d="M${x < 150 ? 66 : 234} 222 Q${x < 150 ? x - 22 : x + 22} 262 ${x} 326" fill="none" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/><circle cx="${x}" cy="326" r="15" fill="${C.crema}" stroke="${C.tinta}" stroke-width="6"/>`;
  const media = (lado) => `<g transform="translate(150 0) scale(${lado * Math.max(0.02, v)} 1)"><rect x="0" y="288" width="122" height="118" rx="12" fill="${cuero}" ${r}/><rect x="5" y="293" width="112" height="108" rx="8" fill="${claro}" stroke="#E2B98F" stroke-width="2" stroke-dasharray="7 5"/></g>`;
  // arriba, el hueco de los billetes (vacío, con su silueta a puntos); abajo, tarjetas y monedero, también vacíos
  const dentro = v > 0.95 ? `<rect x="38" y="298" width="224" height="52" rx="6" fill="#2A160A" ${r}/><rect x="96" y="305" width="108" height="38" rx="5" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/><text x="150" y="333" text-anchor="middle" font-size="27" fill="#fff">0 €</text>`
    + [358, 373, 388].map((ry) => `<rect x="42" y="${ry}" width="94" height="8" rx="3" fill="#5A341D" stroke="${C.tinta}" stroke-width="2.5"/>`).join("")
    + `<path d="M166 358 H258 V390 Q212 402 166 390 Z" fill="${cuero}" ${r}/><path d="M166 358 Q212 376 258 358 Z" fill="#2A160A" ${r}/><circle cx="212" cy="384" r="6" fill="${C.amarillo}" ${r}/><path d="M150 351 V404" stroke="${C.tinta}" stroke-width="5"/>` : "";
  const cerrada = `<rect x="88" y="294" width="124" height="92" rx="14" fill="${cuero}" ${r}/><rect x="94" y="300" width="112" height="80" rx="10" fill="none" stroke="#E2B98F" stroke-width="2" stroke-dasharray="7 5"/><rect x="188" y="326" width="34" height="28" rx="8" fill="${claro}" ${r}/><circle cx="205" cy="340" r="5" fill="${C.amarillo}" ${r}/>`;
  const ancho = v < 0.05 ? 62 : 46 + 76 * v;
  return `<g transform="translate(540 ${y}) scale(${e}) translate(-150 -355)">${v < 0.05 ? cerrada : media(-1) + media(1) + dentro}${mano(150 - ancho - 4)}${mano(150 + ancho + 4)}</g>`;
};
// la mosca que sale de la cartera y da vueltas
const mosca = (v) => { const x = 540 + Math.sin(v * 9) * 260 * v + Math.sin(t * 23) * 8, y = 1240 - v * 640 + Math.cos(v * 13) * 60 * v + Math.cos(t * 19) * 8; return `<g transform="translate(${x} ${y}) scale(${0.6 + 0.7 * Math.min(1, v * 3)})"><ellipse cx="-22" cy="-20" rx="30" ry="17" fill="#fff" opacity=".85" ${S} transform="rotate(${30 + Math.sin(t * 60) * 25} -22 -20)"/><ellipse cx="22" cy="-20" rx="30" ry="17" fill="#fff" opacity=".85" ${S} transform="rotate(${-30 - Math.sin(t * 60) * 25} 22 -20)"/><ellipse rx="30" ry="24" fill="#2B2B2B"/><circle cx="-12" cy="-6" r="9" fill="${C.coral}"/><circle cx="12" cy="-6" r="9" fill="${C.coral}"/></g>`; };

// portada: lo primero que se ve (y la miniatura del perfil). Todo dentro del recorte 3:4 (y de 240 a 1680)
function portada() {
  if (E.lista[0].escena === "p_cartera") return { fondo: rayos("#5B2A86"), detras: confeti(50),
    delante: txt("¡SOY OBRI!", 540, 480, 170, C.amarillo, `stroke="${C.tinta}" stroke-width="22" paint-order="stroke"`) + `<g transform="translate(540 640) rotate(-3)">${placa("Estoy para ayudarte", 860, "#fff", C.tinta, 72, 150)}</g>`, fiesta: true };
  return { fondo: `<rect width="1080" height="1920" fill="${C.verde}"/>${Array.from({ length: 24 }, (_, k) => { const a = k / 24 * 6.283; return `<path d="M540 1100 L${540 + Math.cos(a) * 1600} ${1100 + Math.sin(a) * 1600} L${540 + Math.cos(a + 0.12) * 1600} ${1100 + Math.sin(a + 0.12) * 1600} Z" fill="#fff" opacity=".07"/>`; }).join("")}`,
    detras: `<g transform="translate(540 430)">${caja(900, 210, C.crema, 50)}<text text-anchor="middle" y="50" font-size="150" fill="${C.tinta}">Obr<tspan fill="${C.coral}">ayuda</tspan></text></g>`
      + `<g transform="translate(540 650) rotate(-3)">${placa("AYUDAS PARA TU OBRA", 930, C.amarillo, C.tinta, 70, 160)}</g>`
      + `<g transform="translate(540 1570)">${placa("Por qué la creé", 640, C.tinta, "#fff", 68, 140)}</g>`,
    delante: "", quieto: true };
}

const cont = document.getElementById("c");
cont.innerHTML = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" font-family="Bric" font-weight="800"><g id="cam"><g id="fondo"></g><g id="detras"></g><g id="obri">${obriSVG().replace('<g id="o">', "<g>")}</g><g id="delante"></g></g></svg>`;

window.sonidos = [];
window.preparar = async (tiempos, escenas) => {
  T = tiempos; E = { lista: escenas, s: escenas[0] }; await document.fonts.ready;
  await Promise.all([0, 1, 2].map((k) => new Promise((ok, mal) => { const i = new Image(); i.onload = ok; i.onerror = mal; i.src = `/historia/app${k}.jpg`; })));
  window.sonidos = T.flatMap(([a, d], i) => ({ buscador: [0.45, 0.6], nombre: [0.26, 0.72, 0.86], coco: [0.3, 0.78], casa: [0.34, 0.42, 0.56, 0.74], lupa: [0.04, 0.52], laberinto: [0.2, 0.4, 0.55, 0.7], agotado: [0.03, 0.68], solucion: [0.04, 0.34, 0.62, 0.85], sorpresa: [0.3, 0.55], cta: [0.04, 0.32, 0.55, 0.84], p_cartera: [0.1, 0.3], p_hola: [0.06, 0.4], p_lupa: [0.02, 0.1, 0.45], p_papeles: [0.1, 0.3, 0.6], p_movil: [0.05, 0.35, 0.65], p_megafono: [0.25], p_fiesta: [0.05] }[escenas[i].escena] || []).map((f) => a + d * f));
  return [];
};
window.pintar = (tt) => {
  t = tt; let i = T.findIndex(([a, d]) => t < a + d); if (i < 0) i = T.length - 1;
  const enPortada = tt < (T[0][0] || 0);
  if (enPortada) t = 0.6;  // la imagen fija, con el confeti ya repartido
  [, dur] = T[i]; lt = Math.max(0, t - T[i][0]); E.s = E.lista[i];
  const e = enPortada ? portada() : ESCENAS[E.s.escena]();
  $("fondo").innerHTML = e.fondo; $("detras").innerHTML = e.detras || ""; $("delante").innerHTML = e.delante || "";
  if (enPortada && e.fiesta) { obri([[0, 540, 1470, 2.0, "celebra", { quieto: true }]]); ["sonrisa", "abierta", "grande", "plana", "triste", "ladeada"].forEach((n) => $(`o-b-${n}`).setAttribute("opacity", n === "grande" ? 1 : 0)); }
  else if (enPortada) { const g = G.saluda; obri([[0, 540, 1430, 2.0, "saluda", { quieto: true }]]); $("o-pupilas").setAttribute("transform", `translate(${g.mirar[0]} 0)`); $("o-ojos").setAttribute("opacity", 1); $("o-ojosf").setAttribute("opacity", 0); }
  else obri(e.pista);
  const conCartera = !enPortada && E.s.escena === "p_cartera";  // en esa escena los brazos los dibuja la cartera
  ["o-ls", "o-rs"].forEach((id) => $(id).setAttribute("display", conCartera ? "none" : "inline"));
  const z = enPortada ? 1 : (1 + 0.05 * (lt / dur)) * (i ? 1 + 0.1 * (1 - suave(lt / 0.25)) : 1);
  $("cam").setAttribute("transform", `translate(${540 + (e.cam || 0)} 960) scale(${z}) translate(-540 -960)`);
  return i;
};
window.listo = true;
