// Reel de muestra en dibujo plano: cada frase trae un elemento nuevo. window.pintar(t) dibuja el instante t.
import { obriSVG } from "./mascota.mjs";
const C = { verde: "#0D7A63", amarillo: "#FFC23D", coral: "#FF6B4A", crema: "#FFF4E0", tinta: "#11302A", blanco: "#fff", rojo: "#E5322D", noche: "#122747", azul: "#4FB3E8", ok: "#43D17A" };
const S = `stroke="${C.tinta}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;
const cont = document.getElementById("c");
cont.innerHTML = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" font-family="Bric" font-weight="800"><g id="cam"><g id="fondo"></g><g id="cosas"></g><g id="obri">${obriSVG().replace('<g id="o">', '<g>')}<g id="ropa"></g></g><g id="delante"></g></g></svg>`;
const $ = (id) => document.getElementById(id);
const clamp = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const muelle = (v) => { v = clamp(v); return v === 0 ? 0 : 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; };
const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let T = [], S_ = [];
let lt = 0, dur = 1, t = 0;
// elemento que aparece con rebote en el momento «en» (fracción de la escena)
const pop = (en, x, y, dentro, giro = 0) => { const v = muelle((lt - en * dur) / 0.4); return v ? `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${v})">${dentro}</g>` : ""; };
const txt = (s, x, y, tam, color = C.tinta, extra = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${tam}" fill="${color}" ${extra}>${s}</text>`;
const placa = (s, w, h, fondo, color, tam) => `<rect x="${-w / 2}" y="${-h / 2 + 10}" width="${w}" height="${h}" rx="26" fill="rgba(0,0,0,.28)"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="26" fill="${fondo}" ${S}/>${txt(s, 0, tam * 0.35, tam, color)}`;
const ciudad = () => { let o = `<rect width="1080" height="1920" fill="${C.noche}"/>`; for (let k = 0; k < 90; k++) o += `<circle cx="${azar(k) * 1080}" cy="${azar(k + 1) * 900}" r="${2 + azar(k + 2) * 2}" fill="#fff" opacity="${0.3 + 0.5 * Math.abs(Math.sin(t * 2 + k))}"/>`;
  for (let k = 0; k < 9; k++) { const h = 260 + azar(k + 30) * 340, x = k * 130 - 30; o += `<rect x="${x}" y="${1420 - h}" width="118" height="${h}" fill="#1B3560"/>`; for (let f = 0; f < 5; f++) for (let c = 0; c < 3; c++) if (azar(k * 31 + f * 7 + c) > 0.55) o += `<rect x="${x + 16 + c * 32}" y="${1420 - h + 30 + f * 44}" width="18" height="24" rx="4" fill="${C.amarillo}" opacity=".75"/>`; }
  return o + `<rect y="1420" width="1080" height="500" fill="#0C1B33"/>`; };
const salon = (frio) => `<rect width="1080" height="1920" fill="${frio ? "#2E4A6B" : "#F3C98B"}"/>${Array.from({ length: 9 }, (_, k) => `<rect x="${k * 130}" width="50" height="1360" fill="#fff" opacity=".05"/>`).join("")}
  <rect x="90" y="560" width="400" height="430" rx="14" fill="${C.noche}" ${S}/><path d="M290 560 V990 M90 775 H490" ${S} fill="none"/>${Array.from({ length: 34 }, (_, k) => `<circle cx="${105 + azar(k) * 370}" cy="${575 + ((t * (50 + azar(k + 4) * 60) + azar(k + 9) * 400) % 400)}" r="${4 + azar(k + 2) * 5}" fill="#fff"/>`).join("")}
  <rect x="60" y="990" width="460" height="34" rx="12" fill="#fff" ${S}/>
  <rect y="1360" width="1080" height="560" fill="#B9773F"/>${[1420, 1500, 1600, 1720].map((y) => `<path d="M0 ${y} H1080" stroke="#8A5A33" stroke-width="5"/>`).join("")}
  <ellipse cx="540" cy="1420" rx="420" ry="60" fill="#C9573F"/>`;
const casa = (aislada, x = 0) => `<rect x="190" y="1000" width="700" height="420" fill="${C.crema}" ${S}/><rect x="190" y="1340" width="700" height="80" fill="#E07A4F" ${S}/>
  <rect x="280" y="1090" width="180" height="170" rx="10" fill="${aislada ? "#FFD98A" : "#BFE3F5"}" ${S}/><rect x="620" y="1090" width="180" height="170" rx="10" fill="${aislada ? "#FFD98A" : "#BFE3F5"}" ${S}/>
  <path d="M130 1010 L540 700 L950 1010 Z" fill="${C.coral}" ${S}/><path d="M250 920 H830 M350 850 H730" stroke="#C4472D" stroke-width="8"/><rect x="740" y="740" width="80" height="160" fill="#B85B36" ${S}/>`;
const calor = (n, y0, alto) => Array.from({ length: n }, (_, k) => { const f = (t * (0.5 + azar(k) * 0.4) + azar(k + 3)) % 1, x = 260 + azar(k + 7) * 560;
  return `<path transform="translate(${x + Math.sin(f * 9 + k) * 26} ${y0 - f * alto})" d="M0 40 q-28 -28 0 -56 q28 -28 0 -56 M-18 -78 L0 -100 L18 -78" fill="none" stroke="${C.coral}" stroke-width="14" stroke-linecap="round" opacity="${(1 - f) * 0.95}"/>`; }).join("");
const termometro = (grados, color) => `<rect x="-90" y="-230" width="180" height="420" rx="40" fill="#fff" ${S}/><rect x="-18" y="-190" width="36" height="270" rx="18" fill="#E7EDF0"/><rect x="-18" y="${80 - (grados - 8) * 17}" width="36" height="${(grados - 8) * 17 + 10}" rx="14" fill="${color}"/><circle cy="100" r="36" fill="${color}"/>${txt(`${Math.round(grados)}°`, 0, 176, 52, color)}`;
const moneda = `<circle r="34" fill="${C.amarillo}" ${S}/>${txt("€", 0, 16, 44)}`;
const lluvia = (n) => Array.from({ length: n }, (_, k) => { const f = (t * (0.35 + azar(k) * 0.3) + azar(k + 5)) % 1; return `<g transform="translate(${60 + azar(k + 2) * 960} ${-60 + f * 1900}) rotate(${t * 120 + k * 40}) scale(.8)">${moneda}</g>`; }).join("");
const confeti = (n) => Array.from({ length: n }, (_, k) => { const f = (t * (0.3 + azar(k) * 0.4) + azar(k + 5)) % 1; return `<rect x="-9" y="-16" width="18" height="32" rx="4" fill="${[C.amarillo, C.coral, C.ok, C.azul][k % 4]}" transform="translate(${azar(k + 2) * 1080} ${f * 1500}) rotate(${t * 200 + k * 33})"/>`; }).join("");
const doc = (titulo, letra, color) => `<rect x="-170" y="-230" width="340" height="460" rx="22" fill="#fff" ${S}/><rect x="-170" y="-230" width="340" height="100" rx="22" fill="${C.tinta}"/>${txt(titulo, 0, -162, 56, "#fff")}${["#1b9e4b", "#8cc63f", "#ffd200", "#f7941d", "#e2001a"].map((c, k) => `<rect x="-130" y="${-95 + k * 46}" width="${100 + k * 40}" height="32" rx="6" fill="${c}"/>`).join("")}<g transform="translate(70 150)"><rect x="-60" y="-60" width="120" height="120" rx="20" fill="${color}" ${S}/>${txt(letra, 0, 30, 90, "#fff")}</g>`;
const calendario = (dia, anio, pie) => `<rect x="-170" y="-150" width="340" height="300" rx="24" fill="#fff" ${S}/><rect x="-170" y="-150" width="340" height="80" rx="24" fill="${C.rojo}" ${S}/>${txt(`DIC ${anio}`, 0, -92, 50, "#fff")}${txt(dia, 0, 62, 140)}${txt(pie, 0, 122, 40, C.verde)}`;

function escena(i) {
  let fondo = "", cosas = "", delante = "", ropa = "", o = { x: 540, y: 1420, e: 1.5, brazos: [12, -8, -12, 8], boca: "sonrisa", tiembla: 0, salto: 0 };
  const bufanda = `<path d="M62 278 Q150 312 238 278 L240 302 Q150 340 60 302 Z" fill="${C.rojo}" ${S}/><path d="M196 300 L222 366 L194 372 L172 312 Z" fill="${C.rojo}" ${S}/>`;
  if (i === 0) { fondo = salon(true);
    cosas = pop(0, 800, 830, termometro(19 - 5 * suave(lt / dur / 0.8), C.azul)) + pop(0.45, 830, 1140, placa("CALEFACCIÓN ON", 420, 90, C.amarillo, C.tinta, 42), -4);
    o = { ...o, x: 560, e: 1.9, brazos: [-22, -78, 22, 78], boca: "triste", tiembla: 7 }; ropa = bufanda; }
  else if (i === 1) { fondo = ciudad(); cosas = casa(false) + pop(0.25, 540, 560, `<path d="M-40 -90 H40 V0 H90 L0 100 L-90 0 H-40 Z" fill="${C.amarillo}" ${S}/>`);
    const k = suave(lt / dur); o = { ...o, x: 870, y: 1490, e: 1.3, brazos: [12, -8, -158, -6], boca: "abierta" }; ropa = bufanda;
    return { fondo, cosas, delante, ropa, o, cam: [1 + 0.22 * k, 540, 880 - 60 * k] }; }
  else if (i === 2) { fondo = ciudad(); cosas = casa(false) + calor(22, 930, 520);
    cosas += pop(0.2, 300, 640, placa("TEJADO SIN AISLAR", 500, 100, C.rojo, "#fff", 44), -5) + pop(0.55, 830, 640, termometro(14, C.azul).replace(/scale/g, "scale"));
    o = { ...o, x: 210, y: 1500, e: 1.3, brazos: [140, 25, -140, -25], boca: "abierta" }; ropa = bufanda; }
  else if (i === 3) { fondo = ciudad(); const cae = muelle((lt - 0.25) / 0.6);
    cosas = casa(lt > 0.7) + `<g transform="translate(0 ${(1 - cae) * -900})">${Array.from({ length: 8 }, (_, k) => `<rect x="${220 + k * 82}" y="955" width="80" height="62" rx="26" fill="${C.amarillo}" ${S}/>`).join("")}</g>`;
    cosas += pop(0.35, 540, 640, placa("AISLANTE", 340, 100, C.amarillo, C.tinta, 52), -4) + pop(0.5, 910, 860, termometro(14 + 7 * suave((lt / dur - 0.5) / 0.35), C.coral)) + pop(0.72, 300, 1180, `<rect x="-200" y="-60" width="400" height="120" rx="18" fill="#fff" fill-opacity=".92" stroke="${C.verde}" stroke-width="12"/>${txt("SE QUEDA", 0, 26, 72, C.verde)}`, -10);
    o = { ...o, x: 560, y: 1540, e: 1.25, brazos: [12, -8, -40, -128], boca: "grande", salto: lt > 1.5 ? Math.abs(Math.sin((lt - 1.5) * 7)) * 40 * Math.exp(-(lt - 1.5)) : 0 }; }
  else if (i === 4) { fondo = `<rect width="1080" height="1920" fill="${C.verde}"/>${Array.from({ length: 24 }, (_, k) => `<path d="M540 900 L${540 + Math.cos(k / 24 * 6.283 + t * 0.15) * 1600} ${900 + Math.sin(k / 24 * 6.283 + t * 0.15) * 1600} L${540 + Math.cos((k + 0.45) / 24 * 6.283 + t * 0.15) * 1600} ${900 + Math.sin((k + 0.45) / 24 * 6.283 + t * 0.15) * 1600} Z" fill="#fff" opacity=".06"/>`).join("")}${lluvia(16)}`;
    const carta = (pct, pie, color, en) => `<rect x="-160" y="-190" width="320" height="380" rx="30" fill="#fff" ${S}/><rect x="-160" y="-190" width="320" height="230" rx="30" fill="${color}" ${S}/>${txt(`${Math.round(pct * suave((lt - en * dur) / 0.7))}%`, 0, -36, 130)}${txt(pie, 0, 126, 52)}`;
    cosas = pop(0.12, 230, 720, carta(20, "vivienda", C.azul, 0.12), -5) + pop(0.3, 850, 720, carta(40, "vivienda", C.ok, 0.3), 5) + pop(0.6, 540, 960, carta(60, "edificio", C.amarillo, 0.6)) + pop(0.02, 540, 430, placa("EN TU RENTA", 460, 100, C.tinta, "#fff", 54));
    o = { ...o, x: 240, y: 1490, e: 1.35, brazos: [12, -8, -100, -12], boca: "grande" };
    ropa = `<path d="M134 292 L150 304 L166 292 L160 318 L150 312 L140 318 Z" fill="${C.tinta}"/>`; }
  else if (i === 5) { fondo = ciudad();
    cosas = pop(0.05, 300, 710, doc("ANTES", "F", "#f7941d"), -5) + pop(0.35, 780, 710, doc("DESPUÉS", "B", "#1b9e4b"), 5) + pop(0.6, 320, 1120, calendario("31", "2026", "20 % y 40 %"), -4) + pop(0.72, 760, 1120, calendario("31", "2027", "60 % edificios"), 4);
    o = { ...o, x: 540, y: 1545, e: 0.95, brazos: [12, -8, 25, 40], boca: "ladeada" };
    ropa = `<g fill="none" ${S}><circle cx="122" cy="224" r="27"/><circle cx="178" cy="224" r="27"/><path d="M149 224 h2"/></g>`; }
  else { fondo = `<rect width="1080" height="1920" fill="#2A1450"/><path d="M540 -100 L150 1450 H930 Z" fill="#fff" opacity=".1"/><rect y="1380" width="1080" height="540" fill="#8A5A33"/><path d="M0 0 H190 Q150 700 40 1380 H0 Z M1080 0 H890 Q930 700 1040 1380 H1080 Z" fill="${C.rojo}" ${S}/>`;
    const luces = Array.from({ length: 22 }, (_, k) => { const x = k < 9 ? -360 + k * 90 : k < 11 ? 390 : k < 20 ? 360 - (k - 11) * 90 : -390, y = k < 9 ? -150 : k < 11 ? -50 + (k - 9) * 100 : k < 20 ? 150 : 50 - (k - 20) * 100; return `<circle cx="${x}" cy="${y}" r="14" fill="${(k + Math.floor(t * 8)) % 2 ? C.amarillo : "#fff"}"/>`; }).join("");
    cosas = pop(0.05, 540, 660, `<rect x="-420" y="-180" width="840" height="360" rx="40" fill="${C.tinta}" ${S}/>${luces}${txt("COMENTA", 0, -20, 100, "#fff")}${txt("AISLAR", 0, 105, 140, C.amarillo)}`);
    delante = confeti(50);
    o = { ...o, x: 540, y: 1440, e: 1.9, brazos: [12, -8, -130 - Math.sin(t * 10) * 18, -40], boca: "grande" }; }
  return { fondo, cosas, delante, ropa, o, cam: [1 + 0.05 * (lt / dur), 540, 900] };
}

window.sonidos = [];
window.preparar = async (tiempos) => { T = tiempos; await document.fonts.ready;
  const marcas = [[0, 0.45], [0.25], [0.2, 0.55], [0.35, 0.5, 0.72], [0.12, 0.3, 0.6], [0.05, 0.35, 0.6, 0.72], [0.05]];
  window.sonidos = T.flatMap(([a, d], i) => (marcas[i] || []).map((m) => a + m * d + 0.05)); };
window.pintar = (tt) => {
  t = tt; let i = T.findIndex(([a, d]) => t < a + d); if (i < 0) i = T.length - 1;
  [, dur] = T[i]; lt = t - T[i][0];
  const e = escena(i);
  $("fondo").innerHTML = e.fondo; $("cosas").innerHTML = e.cosas; $("delante").innerHTML = e.delante; $("ropa").innerHTML = e.ropa;
  const o = e.o, entra = i ? muelle(lt / 0.4) : 1;
  const x = o.x + Math.sin(t * 40) * o.tiembla, y = o.y - o.salto + (1 - entra) * 260;
  $("obri").setAttribute("transform", `translate(${x} ${y}) scale(${o.e} ${o.e * (1 - 0.015 * Math.sin(t * 5))}) translate(-150 -355)`);
  [["o-ls", 0], ["o-le", 1], ["o-rs", 2], ["o-re", 3]].forEach(([id, k]) => $(id).setAttribute("transform", `rotate(${o.brazos[k]})`));
  ["sonrisa", "abierta", "grande", "plana", "triste", "ladeada"].forEach((b) => $(`o-b-${b}`).setAttribute("opacity", b === o.boca ? 1 : 0));
  $("o-ojos").setAttribute("opacity", (t % 2.6) < 0.12 ? 0 : 1); $("o-ojosf").setAttribute("opacity", (t % 2.6) < 0.12 ? 1 : 0);
  const [z, cx, cy] = e.cam, golpe = i ? 1 + 0.12 * (1 - suave(lt / 0.3)) : 1;
  $("cam").setAttribute("transform", `translate(${cx} ${cy}) scale(${z * golpe}) translate(${-cx} ${-cy})`);
  return i;
};
window.listo = true;
