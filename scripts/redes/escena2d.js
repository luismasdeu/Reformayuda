// Dibujo de los reels (window.pintar(t) pinta el instante t): fondo, dibujo de la biblioteca, gesto y ropa de Obri según lo que se dice.
import { obriSVG } from "./mascota.mjs";
import { dibujos, fondos, ropas } from "./dibujos2d.js";
import { variantesA } from "./dibujos2d_a.js";
import { variantesB } from "./dibujos2d_b.js";
import { variantesC } from "./dibujos2d_c.js";
import { variantesD } from "./dibujos2d_d.js";

// cada concepto tiene ocho escenas distintas: «aerotermia», «aerotermia~2»…
const catalogo = (h) => {
  const base = dibujos(h), a = { ...variantesA(h), ...variantesB(h) }, b = { ...variantesC(h), ...variantesD(h) };
  const mas = Object.fromEntries(Object.keys(base).map((n) => [n, [...a[n], ...b[n]]]));
  return Object.fromEntries(Object.entries(base).flatMap(([n, [re, f]]) => [[n, [re, f]], ...(mas[n] || []).map((g, k) => [`${n}~${k + 2}`, [re, g]])]));
};
const concepto = (v) => v.split("~")[0];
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

// Se elige siempre lo que lleva más tiempo sin salir: primero entre los dibujos que explican la frase
// y, sin repetir nunca dentro del mismo reel. «vistos» = lo usado en los últimos reels, de antiguo a reciente.
function planear(escenas, vistos) {
  const R = { p: () => "", t: 0, C, S, txt, azar }, D = catalogo(R);
  const semilla = [...escenas.map((s) => s.voz).join("")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const usados = new Set();
  const elegir = (lista, clave, n) => {
    const libres = lista.filter((v) => !usados.has(clave + v));
    const peso = (v) => vistos.lastIndexOf(clave + v) * 1000 + ((semilla + n * 7919 + [...v].reduce((h, c) => h * 33 + c.charCodeAt(0), 5)) % 997);
    const v = (libres.length ? libres : lista).sort((a, b) => peso(a) - peso(b))[0];
    usados.add(clave + v); return v;
  };
  const FONDOS = Object.keys(fondos(R));
  return escenas.map((s, i) => {
    const x = temas(s), p = { tipo: s.tipo, palabra: s.palabra };
    p.frio = /fr[ií]o|fr[ií]a|calefac|invierno/.test(x);
    p.dinero = s.dinero ?? /€|euros|dinero|deducci|desgrav|renta|irpf|ahorr|cobr|pagan/.test(x);  // «dinero»: false en malas noticias
    p.papeles = /certificad|papel|factura|document|bases|convocatoria|solicit|licencia|bolet[ií]n/.test(x);
    if (s.tipo !== "cta" && s.tipo !== "cifra" && !s.veredicto) {
      const encajan = Object.keys(D).filter((n) => D[n][0].test(x));
      const nuevos = (l) => l.filter((n) => !vistos.slice(-320).includes("d:" + n) && ![...usados].some((u) => u.startsWith("d:") && concepto(u.slice(2)) === concepto(n)));
      const libres = nuevos(encajan);
      // si lo que encaja ya ha salido hace poco, vale cualquiera de los comodines que no haya salido
      const comodines = Object.keys(D).filter((n) => ["duda", "apreton", "herramientas", "bombilla", "semaforo", "lupa-casa"].includes(concepto(n)));
      // Un dibujo pedido por el guion (p. ej. el de cada requisito) manda sobre la elección automática
      if (s.dibujo && D[s.dibujo]) { p.dibujo = s.dibujo; usados.add("d:" + s.dibujo); } else p.dibujo = elegir(libres.length ? libres : nuevos(comodines).length ? nuevos(comodines) : Object.keys(D), "d:", i);
    }
    p.fondo = s.tipo === "cta" ? "escenario" : elegir(FONDOS, "f:", i);
    p.ropa = p.frio && !usados.has("r:bufanda") ? (usados.add("r:bufanda"), "bufanda") : elegir(Object.keys(ropas(R)).filter((n) => n !== "bufanda"), "r:", i);
    return p;
  });
}

function escena(i) {
  const p = plan[i], s = G[i];
  let fondo = "", cosas = "", delante = "";
  const lado = i % 2, o = { x: lado ? 880 : 200, y: 1500, e: 1.1, brazos: lado ? [130, 30, -12, 8] : [12, -8, -130, -30], boca: "sonrisa", tiembla: p.frio && i === 0 ? 6 : 0, salto: 0 };
  o.boca = p.tipo === "pregunta" ? "abierta" : p.tipo === "golpe" ? "grande" : ["sonrisa", "ladeada", "grande"][i % 3];
  const h = { p: (n, x, y, dentro, giro = 0) => pop(Math.min(0.55, n * 0.11), x, y, dentro, giro), t, C, S, txt, azar };
  const ropa = ropas(h)[p.ropa] || "";
  fondo = p.fondo === "escenario" ? escenario() : fondos(h)[p.fondo]() + (p.dinero && ["verde", "azul", "morado"].includes(p.fondo) ? lluvia(10) : "");
  if (p.dibujo) cosas = `<g transform="translate(540 870)">${catalogo(h)[p.dibujo][1]()}</g>`;
  if (p.tipo === "cta") {
    const palabra = (p.palabra || "AYUDA").toUpperCase(), luces = Array.from({ length: 22 }, (_, k) => { const x = k < 9 ? -360 + k * 90 : k < 11 ? 390 : k < 20 ? 360 - (k - 11) * 90 : -390, y = k < 9 ? -150 : k < 11 ? -50 + (k - 9) * 100 : k < 20 ? 150 : 50 - (k - 20) * 100; return `<circle cx="${x}" cy="${y}" r="14" fill="${(k + Math.floor(t * 8)) % 2 ? C.amarillo : "#fff"}"/>`; }).join("");
    const guia = palabra === "GUÍA";
    const [arriba, abajo] = s.comentario ? ["CUÉNTAMELO", "ABAJO"] : [guia ? "MÁNDAME" : "COMENTA", palabra];
    cosas = pop(0.05, 540, guia ? 670 : 720, `<rect x="-420" y="-180" width="840" height="360" rx="40" fill="${C.tinta}" ${S}/>${luces}${txt(arriba, 0, -20, 100, "#fff")}${txt(abajo, 0, 105, abajo.length > 7 ? 110 : 140, C.amarillo)}${guia ? `<rect x="-300" y="190" width="600" height="96" rx="48" fill="${C.amarillo}" ${S}/>${txt("POR MENSAJE", 0, 258, 60, C.tinta)}` : ""}`);
    delante = confeti(50); Object.assign(o, { x: 540, y: guia ? 1535 : 1470, e: guia ? 1.62 : 1.8, brazos: [12, -8, -130 - Math.sin(t * 10) * 18, -40], boca: "grande" }); }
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
window.preparar = async (tiempos, escenas, extra = {}) => {
  T = tiempos; G = escenas; noticia = extra.noticia || ""; plan = planear(escenas, extra.evitar || []); await document.fonts.ready;
  window.sonidos = plan.flatMap((p, i) => { const [a, d] = T[i]; return p.tipo === "cta" ? [a + 0.08, a + d * 0.05 + 0.05] : [a + 0.08, a + d * 0.11 + 0.1, a + d * 0.33 + 0.1]; });
  // para efectos.py: qué dibujo sale en cada escena y qué piezas lleva, que es cuando suena cada cosa
  window.visualesSonido = plan.map((p, i) => {
    const s = G[i], piezas = new Set(), h = { p: (n) => (piezas.add(n), ""), t: 0, C, S, txt, azar };
    if (p.dibujo) catalogo(h)[p.dibujo][1]();
    return { tipo: p.tipo, dibujo: p.dibujo, piezas: [...piezas].sort((a, b) => a - b), dinero: /€|euros/.test(`${s.cifra || ""} ${s.pie || ""}`),
      veredicto: s.veredicto && (/mito|falso/i.test(s.veredicto) ? "mal" : "ding"), marca: s.marca && (s.marca === "mal" ? "mal" : "ding") };
  });
  return plan.flatMap((p) => [p.dibujo && "d:" + p.dibujo, p.fondo && "f:" + p.fondo, p.ropa && "r:" + p.ropa].filter(Boolean));
};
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
