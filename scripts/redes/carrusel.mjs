// Genera las imágenes de un carrusel de Instagram (1080x1350) a partir de un JSON.
// Uso: node scripts/redes/carrusel.mjs <spec.json> [carpeta-de-salida]
// Deja slide-01.jpg, slide-02.jpg… (JPEG, que es lo que admite la API de Instagram).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { obriPosado } from "./memes_obri.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FUENTES = path.join(RAIZ, "web", "fonts");
const fuente = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(FUENTES, f)).toString("base64")}`;
const ICONO = fs.readFileSync(path.join(RAIZ, "web", "icons", "icon.svg"), "utf8");

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// **texto** resalta en amarillo (o verde en fondos claros)
const marca = (s = "") => esc(s).replace(/\*\*(.+?)\*\*/g, "<em>$1</em>").replace(/\n/g, "<br>");

const CSS = `
@font-face{font-family:B;src:url(${fuente("bricolage-grotesque.woff2")})}
@font-face{font-family:N;src:url(${fuente("nunito-sans.woff2")})}
*{box-sizing:border-box}
body{margin:0;width:1080px;height:1350px;font-family:N;overflow:hidden}
.s{position:relative;width:1080px;height:1350px;padding:110px 96px 150px;display:flex;flex-direction:column}
.verde{background:#0D7A63;color:#fff}.verde em{color:#FFC23D;font-style:normal}
.claro{background:#F3F7F5;color:#11302A}.claro em{color:#0D7A63;font-style:normal}
.sol{background:#FFC23D;color:#11302A}.sol em{color:#0D7A63;font-style:normal}
.ceja{font-weight:800;font-size:30px;letter-spacing:3px;text-transform:uppercase;opacity:.85;margin-bottom:34px}
.claro .ceja{color:#0D7A63;opacity:1}
h1{font-family:B;font-weight:800;font-size:96px;line-height:1.0;letter-spacing:-2px;margin:0}
h2{font-family:B;font-weight:800;font-size:68px;line-height:1.05;letter-spacing:-1px;margin:0 0 48px}
.cifra{white-space:nowrap;font-family:B;font-weight:800;font-size:128px;line-height:1;letter-spacing:-4px;margin-top:56px;color:#FFC23D}
.claro .cifra,.sol .cifra{color:#0D7A63}
.sub{font-size:40px;line-height:1.35;font-weight:600;margin-top:28px;opacity:.95}
ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:34px}
li{display:flex;gap:28px;align-items:flex-start;font-size:40px;line-height:1.3;font-weight:600}
li .n{flex:none;width:68px;height:68px;border-radius:50%;background:#0D7A63;color:#fff;font-family:B;font-weight:800;font-size:36px;display:flex;align-items:center;justify-content:center;margin-top:-6px}
.verde li .n{background:#FFC23D;color:#11302A}
li b{font-weight:800}
.nota{margin-top:auto;font-size:28px;line-height:1.4;opacity:.75}
.pie{position:absolute;left:96px;right:96px;bottom:64px;display:flex;align-items:center;justify-content:space-between;font-size:28px;font-weight:700;opacity:.9}
.pie .logo{display:flex;align-items:center;gap:16px}
.pie svg{width:56px;height:56px;border-radius:14px;box-shadow:0 0 0 3px rgba(255,255,255,.85)}
.cta h1{font-size:88px}
.caja{margin-top:56px;background:rgba(17,48,42,.08);border-radius:28px;padding:36px 40px;font-size:38px;line-height:1.4;font-weight:700}
.verde .caja{background:rgba(255,255,255,.12)}
.desliza{font-weight:800;color:#FFC23D}
.claro .desliza,.sol .desliza{color:#0D7A63}
.centro{margin:auto 0}
.p{position:relative;width:1080px;height:1350px}.p svg{position:absolute;inset:0}
.titulo{position:absolute;left:64px;right:64px;top:70px;height:560px;display:flex;align-items:center;justify-content:center;text-align:center}
.titulo h1{width:100%;font-size:130px;text-transform:uppercase;color:#fff;letter-spacing:0;-webkit-text-stroke:15px #11302A;paint-order:stroke fill}
.titulo em{color:#FFC23D;font-style:normal}
.sello{position:absolute;left:0;right:0;bottom:60px;margin:auto;width:max-content;padding:20px 44px;border-radius:99px;background:#fff;color:#11302A;font:800 46px B;border:6px solid #11302A}
`;

// Portada como la de los reels: Obri, fondo de color con rayos y título grande (sin más letra)
const FONDOS = [["#5B2A86", "#6C3A98"], ["#B8442E", "#C85540"], ["#1F5C8B", "#2C6C9D"], ["#14235A", "#20316C"], ["#7A3B69", "#8B4A79"]];
const POSES = ["lupa", "fiesta", "boletines", "papeleo", "brindis", "congelado", "salto"];
const T = "#11302A";
function portada(s, n) {
  const h = [...s.titulo].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);  // cada título, siempre su mismo dibujo
  const [fondo, rayo] = FONDOS[h % FONDOS.length], escena = s.escena || POSES[(h >>> 3) % POSES.length];
  const rayos = Array.from({ length: 18 }, (_, k) => `<path d="M0 0 L-110 -1500 L110 -1500 Z" fill="${rayo}" transform="rotate(${k * 20})"/>`).join("");
  const sello = [s.cifra, n > 1 ? "Desliza →" : ""].filter(Boolean).join(" · ");
  return `<div class="p"><svg viewBox="0 0 1080 1350" width="1080" height="1350"><rect width="1080" height="1350" fill="${fondo}"/><g transform="translate(540 900)">${rayos}</g>
    <ellipse cx="540" cy="1158" rx="220" ry="30" fill="${T}" opacity=".25"/><g transform="translate(${540 - 150 * 1.55} ${1160 - 350 * 1.55}) scale(1.55)">${obriPosado(escena)}</g></svg>
    <div class="titulo"><h1>${marca(s.titulo)}</h1></div>${sello ? `<div class="sello">${esc(sello)}</div>` : ""}</div>`;
}

function slide(s, i, n) {
  if (s.tipo === "portada") return portada(s, n);
  const tema = s.tema || (s.tipo === "portada" ? "verde" : s.tipo === "cta" ? "sol" : "claro");
  let cuerpo = "";
  if (s.tipo === "lista") {
    cuerpo = `${s.ceja ? `<div class="ceja">${esc(s.ceja)}</div>` : ""}<h2>${marca(s.titulo)}</h2>
      <ul>${s.puntos.map((p, k) => `<li><span class="n">${s.marcas === "check" ? "✓" : k + 1}</span><span>${marca(p)}</span></li>`).join("")}</ul>
      ${s.nota ? `<div class="nota">${marca(s.nota)}</div>` : ""}`;
  } else if (s.tipo === "texto") {
    cuerpo = `<div class="centro">${s.ceja ? `<div class="ceja">${esc(s.ceja)}</div>` : ""}<h2>${marca(s.titulo)}</h2>
      ${s.cifra ? `<div class="cifra" style="margin:0 0 30px">${esc(s.cifra)}</div>` : ""}<div class="sub">${marca(s.texto || "")}</div></div>
      ${s.nota ? `<div class="nota">${marca(s.nota)}</div>` : ""}`;
  } else if (s.tipo === "cta") {
    cuerpo = `<div class="centro cta"><h1>${marca(s.titulo)}</h1>${s.sub ? `<div class="sub">${marca(s.sub)}</div>` : ""}
      <div class="caja">${marca(s.caja || "🔎 Busca las de tu zona en obrayuda.es\n🔔 Avisos al momento en Telegram: t.me/obrayuda")}</div></div>
      ${s.nota ? `<div class="nota">${marca(s.nota)}</div>` : ""}`;
  }
  const derecha = i === 0 && n > 1 ? `<span class="desliza">Desliza →</span>` : `${i + 1}/${n}`;
  return `<div class="s ${tema}">${cuerpo}
    <div class="pie"><span class="logo">${ICONO}<span>@obrayuda</span></span><span>${derecha}</span></div></div>`;
}

const archivo = process.argv[2];
if (!archivo) { console.error("Uso: node scripts/redes/carrusel.mjs <spec.json>"); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(archivo, "utf8"));
const salida = process.argv[3] || path.join(path.dirname(archivo), path.basename(archivo, ".json"));
fs.mkdirSync(salida, { recursive: true });

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
for (const [i, s] of spec.slides.entries()) {
  await pagina.setContent(`<html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${slide(s, i, spec.slides.length)}</body></html>`);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.evaluate(() => {  // el título se ajusta hasta que cabe entero
    const h = document.querySelector(".titulo h1"), c = h?.parentElement;
    for (let t = 130; h && t > 50 && (h.offsetHeight > c.clientHeight || h.scrollWidth > h.clientWidth); t -= 4) h.style.fontSize = `${t - 4}px`;
  });
  await pagina.screenshot({ path: path.join(salida, `slide-${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 92 });
}
await navegador.close();
if (spec.texto) fs.writeFileSync(path.join(salida, "texto.txt"), spec.texto.trim() + "\n");
console.log("Carrusel listo en", salida);
