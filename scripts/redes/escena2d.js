// Dibujo de los reels (window.pintar(t) pinta el instante t): fondo, dibujo de la biblioteca, gesto y ropa de Obri según lo que se dice.
import { obriSVG } from "./mascota.mjs";
import { VISUALES as BASE } from "./visuales.mjs";
import { EXTRA, elegirVisual } from "./visuales_extra.mjs";
const C = { verde: "#0D7A63", amarillo: "#FFC23D", coral: "#FF6B4A", crema: "#FFF4E0", tinta: "#11302A", blanco: "#fff", rojo: "#E5322D", noche: "#122747", azul: "#4FB3E8", ok: "#43D17A" };
const S = `stroke="${C.tinta}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;
const $ = (id) => document.getElementById(id);
const clamp = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const muelle = (v) => { v = clamp(v); return v === 0 ? 0 : 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2; };
const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let T = [];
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

const VIS = { ...BASE, ...EXTRA };
const EXTRA_MANO = Object.fromEntries(Object.entries(EXTRA).filter(([k]) => !k.startsWith("gen-")));
const cont = document.getElementById("c");
cont.innerHTML = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" font-family="Bric" font-weight="800"><g id="cam"><g id="fondo"></g><g id="cosas"></g><g id="vis"></g><g id="obri">${obriSVG().replace('<g id="o">', '<g>')}<g id="ropa"></g></g><g id="delante"></g></g></svg>`;
const bufanda = `<path d="M62 278 Q150 312 238 278 L240 302 Q150 340 60 302 Z" fill="${C.rojo}" ${S}/><path d="M196 300 L222 366 L194 372 L172 312 Z" fill="${C.rojo}" ${S}/>`;
const gafas = `<g fill="none" ${S}><circle cx="122" cy="224" r="27"/><circle cx="178" cy="224" r="27"/><path d="M149 224 h2"/></g>`;
const pajarita = `<path d="M134 292 L150 304 L166 292 L160 318 L150 312 L140 318 Z" fill="${C.tinta}"/>`;
const rayos = (color) => `<rect width="1080" height="1920" fill="${color}"/>${Array.from({ length: 24 }, (_, k) => { const a = k / 24 * 6.283 + t * 0.15; return `<path d="M540 850 L${540 + Math.cos(a) * 1700} ${850 + Math.sin(a) * 1700} L${540 + Math.cos(a + 0.118) * 1700} ${850 + Math.sin(a + 0.118) * 1700} Z" fill="#fff" opacity=".06"/>`; }).join("")}`;
const escenario = () => `<rect width="1080" height="1920" fill="#2A1450"/><path d="M540 -100 L150 1450 H930 Z" fill="#fff" opacity=".1"/><rect y="1400" width="1080" height="520" fill="#8A5A33"/><path d="M0 0 H150 Q120 700 30 1400 H0 Z M1080 0 H930 Q960 700 1050 1400 H1080 Z" fill="${C.rojo}" ${S}/>`;
let G = [], plan = [], noticia = "";
const limpio = (s) => String(s || "").replace(/\*\*/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
// cartel con el texto en una o varias líneas, sin que la letra se quede pequeña
const cartel = (s, fondo, color, w = 860, tam = 52) => {
  const lineas = [], tope = Math.floor((w - 60) / (tam * 0.55));
  for (const p of limpio(s).split(" ")) { const u = lineas.length - 1; if (u >= 0 && `${lineas[u]} ${p}`.length <= tope) lineas[u] += ` ${p}`; else lineas.push(p); }
  const h = lineas.length * tam * 1.15 + 40, ancho = Math.min(w, Math.max(...lineas.map((l) => l.length)) * tam * 0.58 + 80);
  return `<rect x="${-ancho / 2}" y="${-h / 2 + 10}" width="${ancho}" height="${h}" rx="26" fill="rgba(0,0,0,.28)"/><rect x="${-ancho / 2}" y="${-h / 2}" width="${ancho}" height="${h}" rx="26" fill="${fondo}" ${S}/>${lineas.map((l, k) => txt(l, 0, (k - (lineas.length - 1) / 2) * tam * 1.15 + tam * 0.35, tam, color)).join("")}`;
};

const temas = (s) => `${s.texto} ${s.voz}`.replace(/\*\*/g, "").toLowerCase();

function planear(escenas, evitar) {
  const usadas = new Set(); let cambios = 0;
  return escenas.map((s, i) => {
    const x = temas(s), p = { tipo: s.tipo, palabra: s.palabra };
    p.frio = /fr[ií]o|fr[ií]a|calefac|invierno/.test(x);
    p.dinero = /€|euros|dinero|deducci|desgrav|renta|irpf|ahorr|cobr|pagan/.test(x);
    p.papeles = /certificad|papel|factura|document|bases|convocatoria|solicit|licencia|bolet[ií]n/.test(x);
    // la casa dibujada (con el calor que se escapa o el aislante) cuando se habla de aislar
    if (/tejado|aisla|se (te )?escapa/.test(x) && !["cta", "cifra"].includes(s.tipo) && !s.veredicto) p.casa = /aisla(r|lo|miento)/.test(x) && !/sin aislar|escapa/.test(x) ? "aislada" : "calor";
    else if (s.tipo === "pregunta" && p.frio) p.casa = "salon";
    if (!p.casa && s.tipo !== "cta" && s.tipo !== "cifra" && !s.veredicto) { const giro = i + escenas[0].voz.length;  // primero los dibujos hechos a medida; si ninguno encaja, los de la biblioteca grande
      p.visual = s.visual || (/certificado energ/.test(x) && !usadas.has("etiqueta") && "etiqueta") || elegirVisual(s, usadas, { ...BASE, ...EXTRA_MANO }, evitar, i === 0, new Set(), giro) || elegirVisual(s, usadas, VIS, evitar, i === 0, new Set(), giro); if (p.visual) usadas.add(p.visual); }
    p.fondo = s.tipo === "cta" ? "escenario" : p.casa === "salon" ? "salon" : p.casa ? "ciudad" : s.tipo === "golpe" ? "verde" : ["ciudad", "azul", "verde"][cambios++ % 3];
    return p;
  });
}

function escena(i) {
  const p = plan[i], s = G[i];
  let fondo = "", cosas = "", delante = "", ropa = p.frio ? bufanda : p.dinero ? pajarita : p.papeles ? gafas : "";
  const lado = i % 2, o = { x: lado ? 880 : 200, y: 1500, e: 1.1, brazos: lado ? [12, -8, -12, 8] : [12, -8, -12, 8], boca: "sonrisa", tiembla: 0, salto: 0 };
  o.brazos = lado ? [130, 30, -12, 8] : [12, -8, -130, -30];  // señala hacia el dibujo
  o.boca = p.tipo === "pregunta" ? "abierta" : p.tipo === "golpe" ? "grande" : ["sonrisa", "ladeada", "grande"][i % 3];
  if (p.fondo === "salon") fondo = salon(true);
  else if (p.fondo === "ciudad") fondo = ciudad();
  else if (p.fondo === "verde") fondo = rayos(C.verde) + (p.dinero ? lluvia(14) : "");
  else if (p.fondo === "azul") fondo = rayos("#1F5C8C") + (p.dinero ? lluvia(10) : "");
  else fondo = escenario();
  if (p.casa === "salon") { cosas = pop(0, 850, 820, termometro(19 - 5 * suave(lt / dur / 0.8), C.azul)); Object.assign(o, { x: 540, y: 1470, e: 1.8, brazos: [-22, -78, 22, 78], boca: "triste", tiembla: 7 }); }
  if (p.casa === "calor") cosas = casa(false) + calor(22, 930, 420) + pop(0.3, 880, 720, termometro(14, C.azul));
  if (p.casa === "aislada") { const cae = muelle((lt - 0.25) / 0.6);
    cosas = casa(lt > 0.7) + `<g transform="translate(0 ${(1 - cae) * -900})">${Array.from({ length: 8 }, (_, k) => `<rect x="${220 + k * 82}" y="955" width="80" height="62" rx="26" fill="${C.amarillo}" ${S}/>`).join("")}</g>` + pop(0.45, 880, 760, termometro(14 + 7 * suave((lt / dur - 0.45) / 0.4), C.coral)); }
  if (p.casa && p.casa !== "salon") Object.assign(o, { x: lado ? 870 : 210, y: 1500 });
  if (p.tipo === "cta") {
    const palabra = (p.palabra || "AYUDA").toUpperCase(), luces = Array.from({ length: 22 }, (_, k) => { const x = k < 9 ? -360 + k * 90 : k < 11 ? 390 : k < 20 ? 360 - (k - 11) * 90 : -390, y = k < 9 ? -150 : k < 11 ? -50 + (k - 9) * 100 : k < 20 ? 150 : 50 - (k - 20) * 100; return `<circle cx="${x}" cy="${y}" r="14" fill="${(k + Math.floor(t * 8)) % 2 ? C.amarillo : "#fff"}"/>`; }).join("");
    const [arriba, abajo] = s.comentario ? ["CUÉNTAMELO", "ABAJO"] : ["COMENTA", palabra];
    cosas = pop(0.05, 540, 720, `<rect x="-420" y="-180" width="840" height="360" rx="40" fill="${C.tinta}" ${S}/>${luces}${txt(arriba, 0, -20, 100, "#fff")}${txt(abajo, 0, 105, abajo.length > 7 ? 110 : 140, C.amarillo)}`);
    delante = confeti(50); Object.assign(o, { x: 540, y: 1470, e: 1.8, brazos: [12, -8, -130 - Math.sin(t * 10) * 18, -40], boca: "grande" }); }
  if (s.tipo === "cifra") {
    const c = String(s.cifra || ""), m = c.match(/\d{1,3}(?:\.\d{3})+|\d+/), v = suave(lt / 0.9);
    const ahora = m ? c.slice(0, m.index) + Math.round(+m[0].replace(/\./g, "") * v).toLocaleString("es-ES", { useGrouping: "always" }) + c.slice(m.index + m[0].length) : c;
    cosas += pop(0.05, 540, 820, `<rect x="-440" y="-200" width="880" height="400" rx="44" fill="#fff" ${S}/>${txt(limpio(ahora), 0, 56, Math.min(170, Math.floor(1400 / Math.max(6, c.length))), C.verde)}`);
    if (s.pie) cosas += pop(0.35, 540, 1090, cartel(s.pie, C.tinta, "#fff", 880, 46));
    delante += lluvia(10);
  }
  if (s.veredicto) { const mito = /mito|falso/i.test(s.veredicto);
    cosas += pop(0.45, 540, 860, `<rect x="-330" y="-130" width="660" height="260" rx="30" fill="#fff" stroke="${mito ? C.rojo : C.verde}" stroke-width="22"/>${txt(limpio(s.veredicto).toUpperCase(), 0, 58, 160, mito ? C.rojo : C.verde)}`, -10); }
  if (s.banner) delante += pop(0.05, 540, 540, cartel(s.banner, C.rojo, "#fff"), -3);
  if (s.abajo && noticia && i === 0) delante += pop(0.3, lado ? 390 : 690, 1340, cartel(s.abajo, C.amarillo, C.tinta, 640, 46), 2);  // al lado contrario de Obri
  if (s.marca) delante += pop(0.35, 930, 640, `<circle r="70" fill="${s.marca === "mal" ? C.rojo : "#2DB36F"}" ${S}/><path d="${s.marca === "mal" ? "M-28 -28 L28 28 M28 -28 L-28 28" : "M-32 2 L-8 26 L34 -24"}" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/>`);
  if (noticia) delante += `<rect y="1700" width="1080" height="120" fill="${C.rojo}"/><text x="${1080 - ((t * 190) % (limpio(noticia).length * 30 + 1080))}" y="1778" font-size="52" fill="#fff">${limpio(noticia)}</text><g transform="translate(760 150)"><rect x="-20" y="-44" width="250" height="66" rx="14" fill="${C.rojo}"/><circle cx="14" cy="-11" r="11" fill="#fff" opacity="${Math.floor(t * 2) % 2 ? 1 : 0.2}"/><text x="42" y="3" font-size="38" fill="#fff">EN DIRECTO</text></g>`;
  return { fondo, cosas, delante, ropa, o, cam: [1 + 0.05 * (lt / dur), 540, 900] };
}

window.sonidos = [];
let linea;
window.preparar = async (tiempos, escenas, extra = {}) => {
  T = tiempos; G = escenas; noticia = extra.noticia || ""; plan = planear(escenas, new Set(extra.evitar || [])); await document.fonts.ready;
  linea = gsap.timeline({ paused: true });
  let html = ""; const codigo = [], sonidos = [];
  plan.forEach((p, i) => {
    const [a, d] = T[i]; sonidos.push(a + 0.08);
    if (!p.visual) { if (p.casa === "aislada") sonidos.push(a + 0.6, a + d * 0.5); else if (p.tipo === "cta") sonidos.push(a + d * 0.05 + 0.05); return; }
    const en = (re, frac) => { const w = G[i].pal.find((x) => re.test(x.w)); return Math.round((a + (w ? w.ini : d * frac)) * 1000) / 1000; };
    const r = VIS[p.visual]({ id: `v${i}`, a, d, en, s: G[i] });
    html += `<g id="esc${i}" display="none"><svg x="45" y="560" width="990" height="682" viewBox="0 0 900 620" overflow="visible">${r.svg}</svg></g>`;
    codigo.push(...r.tl); (r.sfx || []).forEach(([, en]) => sonidos.push(en));
  });
  $("vis").innerHTML = html;
  new Function("tl", "gsap", codigo.join("\n"))(linea, gsap);
  window.sonidos = sonidos;
  return plan.map((p) => p.visual || null);
};
window.pintar = (tt) => {
  t = tt; let i = T.findIndex(([a, d]) => t < a + d); if (i < 0) i = T.length - 1;
  [, dur] = T[i]; lt = t - T[i][0];
  const e = escena(i);
  $("fondo").innerHTML = e.fondo; $("cosas").innerHTML = e.cosas; $("delante").innerHTML = e.delante; $("ropa").innerHTML = e.ropa;
  plan.forEach((p, k) => $(`esc${k}`)?.setAttribute("display", k === i ? "inline" : "none"));
  linea.seek(t, false);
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
