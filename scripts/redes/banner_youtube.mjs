// Imagen de fondo del canal de YouTube (2560x1440). Lo importante va en la zona segura central (1546x423),
// que es lo único que se ve en el móvil. Uso: node scripts/redes/banner_youtube.mjs salida.jpg
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ESCENAS, obriPosado } from "./memes_obri.mjs";
import { G } from "./mascota.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fuente = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(RAIZ, "web", "fonts", f)).toString("base64")}`;
ESCENAS.saludo = { pose: { ...G.saluda, boca: "grande", ojos: "felices" } };
const iconos = ["🪟", "☀️", "🛁", "🏢", "🔥", "🛗", "🏠", "💶"];
const html = `<html><head><meta charset="utf-8"><style>
@font-face{font-family:B;src:url(${fuente("bricolage-grotesque.woff2")})}
@font-face{font-family:N;src:url(${fuente("nunito-sans.woff2")})}
body{margin:0;width:2560px;height:1440px;overflow:hidden;background:#0D7A63;font-family:N;position:relative}
.m{position:absolute;border-radius:50%;filter:blur(140px);opacity:.55}
.ic{position:absolute;font-size:96px;opacity:.18}
.seg{position:absolute;left:507px;top:508px;width:1546px;height:423px;display:flex;align-items:center;justify-content:center;gap:50px}
.obri{flex:none;width:300px;height:350px}
h1{margin:0;white-space:nowrap;font:800 84px/1.02 B;color:#fff;letter-spacing:-2px}
h1 em{font-style:normal;color:#FFC23D}
p{margin:18px 0 0;white-space:nowrap;font:800 36px N;color:#E6FFF6}
.web{display:inline-block;margin-top:22px;background:#FFC23D;color:#11302A;font:800 40px B;padding:10px 32px;border-radius:999px}
</style></head><body>
<div class="m" style="left:-200px;top:-300px;width:1200px;height:1200px;background:#16C79A"></div>
<div class="m" style="right:-250px;bottom:-350px;width:1300px;height:1300px;background:#0B4F40"></div>
${Array.from({ length: 60 }, (_, k) => { const x = (k % 10) * 256 + ((k * 73) % 120) - 30, y = Math.floor(k / 10) * 240 + ((k * 151) % 110) - 20; const dentro = x > 380 && x < 2140 && y > 380 && y < 1000; return dentro ? "" : `<div class="ic" style="left:${x}px;top:${y}px;transform:rotate(${(k * 31) % 40 - 20}deg)">${iconos[k % iconos.length]}</div>`; }).join("")}
<div class="seg">
  <svg class="obri" viewBox="-20 20 340 345">${obriPosado("saludo")}</svg>
  <div><h1>Todas las ayudas para tu obra<br><em>en un solo sitio</em></h1>
  <p>Ventanas, aislamiento, placas, baño… Gratis y sin registro</p>
  <span class="web">obrayuda.es</span></div>
</div></body></html>`;
const salida = process.argv[2] || "banner-youtube.jpg";
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 2560, height: 1440 } });
await pg.setContent(html);
await pg.evaluate(() => document.fonts.ready);
await pg.screenshot({ path: salida, type: "jpeg", quality: 92 });
await b.close();
console.log("Listo:", salida, (fs.statSync(salida).size / 1e6).toFixed(2), "MB");
