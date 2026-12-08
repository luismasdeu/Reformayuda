// Historia de Instagram/Facebook (1080x1920, JPEG) con un meme de Obri.
// Uso: node scripts/redes/historia.mjs <meme.json> <salida.jpg>
//   meme.json: {"escena": "congelado|impacto|fiesta|brindis|llora|lupa|espera", "arriba": "...", "abajo": "..."}
// Las escenas imitan poses de memes conocidos, pero todo el dibujo es nuestro (Obri).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ESCENAS, obriPosado, variar } from "./memes_obri.mjs";
const T = "#11302A";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fuente = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(RAIZ, "web", "fonts", f)).toString("base64")}`;
const ICONO = fs.readFileSync(path.join(RAIZ, "web", "icons", "icon.svg"), "utf8");
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function html(m) {
  const e = ESCENAS[m.escena];
  if (!e) throw new Error(`Escena desconocida: ${m.escena}`);
  const V = variar(m.escena, m.variante || 0);  // cada vez que se repite la escena, un dibujo distinto
  const escala = (e.escala || 1.75) * V.mul, suelo = e.suelo || 1385;
  // Obri mide 300x350 en sus coordenadas (pies en y=350): centrado en x y con los pies en el suelo
  const tx = 540 - 150 * escala + V.dx, ty = suelo - 350 * escala;
  return `<html><head><meta charset="utf-8"><style>
@font-face{font-family:B;src:url(${fuente("bricolage-grotesque.woff2")})}
@font-face{font-family:N;src:url(${fuente("nunito-sans.woff2")})}
body{margin:0;width:1080px;height:1920px;overflow:hidden;font-family:N}
svg.e{position:absolute;inset:0}
.t{position:absolute;left:70px;right:70px;text-align:center;font-family:B;font-weight:800;color:#fff;letter-spacing:0;word-spacing:4px;
  -webkit-text-stroke:11px ${T};paint-order:stroke fill;line-height:1.05}
.arriba{top:250px;font-size:${m.arriba.length > 38 ? 74 : 86}px}
.abajo{top:1410px;font-size:${(m.abajo || "").length > 38 ? 62 : 74}px;color:#FFC23D}
.pie{position:absolute;left:0;right:0;bottom:270px;margin:auto;width:max-content;padding:10px 26px 10px 12px;border-radius:999px;background:rgba(17,48,42,.82);display:flex;justify-content:center;align-items:center;gap:16px;font-weight:800;font-size:34px;color:#fff}
.pie svg{width:58px;height:58px;border-radius:14px;box-shadow:0 0 0 3px #fff}
</style></head><body>
<svg class="e" viewBox="0 0 1080 1920" width="1080" height="1920">${V.fondo}
  <g transform="translate(${tx} ${ty}) scale(${escala})">${obriPosado(m.escena, "", V.extra)}</g>${e.delante || ""}</svg>
<div class="t arriba">${esc(m.arriba)}</div>
<div class="t abajo">${esc(m.abajo || "")}</div>
<div class="pie">${ICONO}<span>@obrayuda · obrayuda.es</span></div>
</body></html>`;
}

const [archivo, salida] = process.argv.slice(2);
if (!archivo || !salida) { console.error("Uso: node scripts/redes/historia.mjs <meme.json> <salida.jpg>"); process.exit(1); }
const meme = JSON.parse(fs.readFileSync(archivo, "utf8"));
const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
await pagina.setContent(html(meme));
await pagina.evaluate(() => document.fonts.ready);
fs.mkdirSync(path.dirname(salida), { recursive: true });
await pagina.screenshot({ path: salida, type: "jpeg", quality: 90 });
await navegador.close();
console.log("Historia lista:", salida);
