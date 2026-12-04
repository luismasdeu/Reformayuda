// Historia de Instagram/Facebook (1080x1920, JPEG) con un meme de Obri.
// Uso: node scripts/redes/historia.mjs <meme.json> <salida.jpg>
//   meme.json: {"escena": "congelado|impacto|fiesta|brindis|llora|lupa|espera", "arriba": "...", "abajo": "..."}
// Las escenas imitan poses de memes conocidos, pero todo el dibujo es nuestro (Obri).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { obriSVG, G } from "./mascota.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fuente = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(RAIZ, "web", "fonts", f)).toString("base64")}`;
const ICONO = fs.readFileSync(path.join(RAIZ, "web", "icons", "icon.svg"), "utf8");
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const T = "#11302A";

// Cada escena: fondo (SVG 1080x1920), pose de Obri, cosas encima o en la mano, y dónde va Obri.
const ESCENAS = {
  congelado: {
    fondo: `<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3F5"/><stop offset="1" stop-color="#F4FBFF"/></linearGradient></defs>
      <rect width="1080" height="1920" fill="url(#f)"/>
      <path d="M0 1370 Q270 1320 540 1360 T1080 1350 V1920 H0 Z" fill="#fff"/>
      ${copos(70)}`,
    pose: { ...G.reposo, b: [8, -4, -8, 4], boca: "plana", ojos: "grandes", cejas: [-6, -10, -6, 10], mirar: [0, 0] },
    encima: `<rect x="34" y="40" width="232" height="318" rx="30" fill="#BFE6FA" fill-opacity=".45" stroke="#fff" stroke-width="6"/>
      <path d="M40 60 L80 44 M226 340 L262 300 M44 300 L70 340" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      <ellipse cx="150" cy="60" rx="62" ry="16" fill="#fff"/>
      ${[60, 90, 120, 180, 210, 240].map((x, k) => `<path d="M${x - 9} 186 L${x} ${206 + (k % 3) * 12} L${x + 9} 186 Z" fill="#DDF3FF" stroke="#8CCBEA" stroke-width="2"/>`).join("")}
      <path d="M108 236 v20 M190 236 v26" stroke="#9AD3F0" stroke-width="4" stroke-linecap="round"/>`,
    filtro: "saturate(.55) hue-rotate(160deg) brightness(1.08)",
  },
  impacto: {
    fondo: `<rect width="1080" height="1920" fill="#FFC23D"/>
      ${Array.from({ length: 28 }, (_, k) => { const a = (k / 28) * Math.PI * 2, b = a + Math.PI / 40; return `<path d="M540 1000 L${540 + Math.cos(a) * 1600} ${1000 + Math.sin(a) * 1600} L${540 + Math.cos(b) * 1600} ${1000 + Math.sin(b) * 1600} Z" fill="#FF6B4A" opacity=".55"/>`; }).join("")}`,
    pose: { ...G.sorpresa, b: [24, -100, -24, 100] },
    encima: `<text x="276" y="96" font-family="B" font-weight="800" font-size="90" fill="${T}" transform="rotate(14 276 96)">!!</text>`,
    escala: 2.25,
  },
  fiesta: {
    fondo: `<rect width="1080" height="1920" fill="#2A1450"/>
      ${[["#FF6B4A", -18], ["#43D17A", 0], ["#4FB3E8", 18], ["#FFC23D", 34]].map(([c, a]) => `<path d="M540 620 L${540 + Math.tan((a - 10) * Math.PI / 180) * 1500} 1920 L${540 + Math.tan((a + 4) * Math.PI / 180) * 1500} 1920 Z" fill="${c}" opacity=".22"/>`).join("")}
      <line x1="540" y1="0" x2="540" y2="560" stroke="#999" stroke-width="6"/>
      <circle cx="540" cy="620" r="70" fill="#C9CED6"/>${Array.from({ length: 30 }, (_, k) => `<rect x="${490 + (k % 6) * 17}" y="${565 + Math.floor(k / 6) * 22}" width="14" height="18" fill="${k % 3 ? "#fff" : "#8B93A1"}" opacity=".85"/>`).join("")}
      ${confeti(90)}`,
    pose: { ...G.celebra },
    encima: `<g transform="translate(150 226)"><path d="M-74 -12 H74" stroke="#000" stroke-width="10" stroke-linecap="round"/>
      <path d="M-70 -14 H-8 Q-8 26 -40 26 Q-70 26 -70 -14 Z M8 -14 H70 Q70 26 40 26 Q8 26 8 -14 Z" fill="#000"/>
      <path d="M-58 -6 L-44 -6 M20 -6 L34 -6" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>`,
  },
  brindis: {
    fondo: `<rect width="1080" height="1920" fill="#F6E7D2"/>
      <rect x="0" y="1380" width="1080" height="540" fill="#C98A4B"/>
      <rect x="780" y="620" width="220" height="300" rx="12" fill="#fff" stroke="${T}" stroke-width="8"/><rect x="805" y="645" width="170" height="250" fill="#9BD4C5"/>
      <rect x="60" y="960" width="960" height="400" rx="70" fill="#0D7A63"/><rect x="40" y="1100" width="1000" height="300" rx="60" fill="#0B6553"/>`,
    pose: { ...G.reposo, b: [12, -8, -70, -96], boca: "ladeada", ojos: "normal", cejas: [0, 0, -10, -8], mirar: [-6, 0] },
    mano: `<g transform="translate(0 30) rotate(-10)"><path d="M-22 -52 H22 L16 6 Q0 18 -16 6 Z" fill="#FFF4E0" fill-opacity=".7" stroke="${T}" stroke-width="5"/>
      <path d="M-19 -30 H19 L15 4 Q0 14 -15 4 Z" fill="#FFC23D"/><path d="M0 14 V46 M-16 48 H16" stroke="${T}" stroke-width="6" stroke-linecap="round"/></g>`,
  },
  llora: {
    fondo: `<rect width="1080" height="1920" fill="#6E8796"/>
      ${Array.from({ length: 70 }, (_, k) => { const x = (k * 157) % 1080, y = (k * 263) % 1920; return `<path d="M${x} ${y} l-14 46" stroke="#D6E6EF" stroke-width="4" stroke-linecap="round" opacity=".6"/>`; }).join("")}
      <ellipse cx="540" cy="1385" rx="420" ry="50" fill="#4FB3E8" opacity=".5"/>`,
    pose: { ...G.triste, cejas: [0, -16, 0, 16] },
    encima: `<path d="M114 240 Q104 300 96 350 Q110 356 120 350 Q122 300 130 240 Z M170 240 Q180 300 186 350 Q200 356 208 350 Q196 300 186 240 Z" fill="#4FB3E8" opacity=".9"/>`,
  },
  lupa: {
    fondo: `<rect width="1080" height="1920" fill="#14213D"/>
      ${Array.from({ length: 40 }, (_, k) => `<circle cx="${(k * 211) % 1080}" cy="${(k * 97) % 700 + 80}" r="${k % 3 + 2}" fill="#fff" opacity=".6"/>`).join("")}
      <path d="M760 260 L540 1700 H1080 V700 Z" fill="#FFE9A8" opacity=".16"/>
      <g transform="translate(900 640)"><circle r="76" fill="#fff" stroke="${T}" stroke-width="8"/><path d="M0 0 V-52 M0 0 L36 0" stroke="${T}" stroke-width="10" stroke-linecap="round"/></g>
      <rect x="80" y="1380" width="920" height="40" rx="10" fill="#8B5E34"/>
      <g transform="rotate(-6 860 1350)"><rect x="760" y="1280" width="220" height="110" fill="#fff"/>${[1305, 1330, 1355].map((y) => `<path d="M780 ${y} H960" stroke="#9AA" stroke-width="6"/>`).join("")}</g>`,
    pose: { ...G.piensa, b: [12, -8, -60, -100], boca: "abierta", ojos: "grandes", cejas: [-12, 0, -12, 0], mirar: [-4, 4] },
    mano: `<g transform="translate(-10 -6) rotate(30)"><path d="M0 0 V-40" stroke="#8B5E34" stroke-width="12" stroke-linecap="round"/>
      <circle cy="-82" r="44" fill="#BFE6FA" fill-opacity=".55" stroke="${T}" stroke-width="9"/></g>`,
  },
  espera: {
    fondo: `<rect width="1080" height="1920" fill="#E9E1D3"/>
      <g transform="translate(870 660)"><circle r="96" fill="#fff" stroke="${T}" stroke-width="10"/><path d="M0 0 V-62 M0 0 L44 26" stroke="${T}" stroke-width="10" stroke-linecap="round"/></g>
      ${telarana(0, 0, 1)}${telarana(1080, 0, -1)}
      <rect x="0" y="1380" width="1080" height="540" fill="#CDBFA8"/>`,
    pose: { ...G.reposo, b: [4, 0, -4, 0], boca: "plana", ojos: "normal", cejas: [6, -4, 6, 4], mirar: [0, 6] },
    encima: `<g opacity=".9">${telarana(196, 66, -1, 0.35)}</g><path d="M60 300 q30 -10 60 0 M190 170 q20 -8 40 0" stroke="#9C9284" stroke-width="3" fill="none"/>
      <g transform="translate(150 22)"><text x="-60" y="0" font-family="B" font-weight="800" font-size="40" fill="${T}" opacity=".7">z z z</text></g>`,
  },
};

function copos(n) {
  return Array.from({ length: n }, (_, k) => `<circle cx="${(k * 137) % 1080}" cy="${(k * 211) % 1920}" r="${(k % 4) + 3}" fill="#fff" opacity=".9"/>`).join("");
}
function confeti(n) {
  const c = ["#FFC23D", "#FF6B4A", "#43D17A", "#4FB3E8", "#fff"];
  return Array.from({ length: n }, (_, k) => `<rect x="${(k * 173) % 1080}" y="${(k * 331) % 1920}" width="16" height="30" rx="4" fill="${c[k % 5]}" transform="rotate(${(k * 47) % 180} ${(k * 173) % 1080} ${(k * 331) % 1920})"/>`).join("");
}
function telarana(x, y, dir, s = 1) {
  const r = [80, 150, 220, 290];
  const rayos = [0, 22, 45, 68, 90].map((a) => { const t = (a * Math.PI) / 180; return `<path d="M0 0 L${Math.cos(t) * 320} ${Math.sin(t) * 320}"/>`; }).join("");
  const arcos = r.map((rr) => `<path d="${[0, 22, 45, 68, 90].map((a, i) => { const t = (a * Math.PI) / 180; return `${i ? "Q" + (Math.cos(t - 0.2) * rr * 0.85).toFixed(0) + " " + (Math.sin(t - 0.2) * rr * 0.85).toFixed(0) + " " : "M"}${(Math.cos(t) * rr).toFixed(0)} ${(Math.sin(t) * rr).toFixed(0)}`; }).join(" ")}"/>`).join("");
  return `<g transform="translate(${x} ${y}) scale(${dir * s} ${s})" stroke="#fff" stroke-width="${3 / s}" fill="none" opacity=".85">${rayos}${arcos}</g>`;
}

function html(m) {
  const e = ESCENAS[m.escena];
  if (!e) throw new Error(`Escena desconocida: ${m.escena}`);
  const escala = e.escala || 1.75, suelo = 1385;
  // Obri mide 300x350 en sus coordenadas (pies en y=350): centrado en x y con los pies en el suelo
  const tx = 540 - 150 * escala, ty = suelo - 350 * escala;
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
<svg class="e" viewBox="0 0 1080 1920" width="1080" height="1920">${e.fondo}
  <g transform="translate(${tx} ${ty}) scale(${escala})"><g style="filter:${e.filtro || "none"}">${obriSVG()}</g>${e.encima || ""}</g></svg>
<div class="t arriba">${esc(m.arriba)}</div>
<div class="t abajo">${esc(m.abajo || "")}</div>
<div class="pie">${ICONO}<span>@obrayuda · obrayuda.es</span></div>
<script>window.POSE=${JSON.stringify(e.pose)};window.MANO=${JSON.stringify(e.mano || "")};</script>
</body></html>`;
}

// Coloca a Obri en la pose (los mismos parámetros que usan los reels, pero quieto)
function posar() {
  const p = window.POSE, q = (s) => document.querySelector(s);
  ["#o-ls", "#o-le", "#o-rs", "#o-re"].forEach((s, k) => q(s).setAttribute("transform", `rotate(${p.b[k]})`));
  document.querySelectorAll("[id^='o-b-']").forEach((b) => b.setAttribute("opacity", b.id === "o-b-" + p.boca ? 1 : 0));
  const felices = p.ojos === "felices";
  q("#o-ojos").setAttribute("opacity", felices ? 0 : 1);
  q("#o-ojosf").setAttribute("opacity", felices ? 1 : 0);
  if (p.ojos === "grandes") q("#o-ojos").setAttribute("transform", "translate(150 224) scale(1.14) translate(-150 -224)");
  q("#o-ci").setAttribute("transform", `translate(0 ${p.cejas[0]}) rotate(${p.cejas[1]} 122 198)`);
  q("#o-cd").setAttribute("transform", `translate(0 ${p.cejas[2]}) rotate(${p.cejas[3]} 178 198)`);
  q("#o-pupilas").setAttribute("transform", `translate(${p.mirar[0]} ${p.mirar[1]})`);
  if (window.MANO) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", "translate(0 46)");
    g.innerHTML = window.MANO;
    q("#o-re").appendChild(g);
  }
}

const [archivo, salida] = process.argv.slice(2);
if (!archivo || !salida) { console.error("Uso: node scripts/redes/historia.mjs <meme.json> <salida.jpg>"); process.exit(1); }
const meme = JSON.parse(fs.readFileSync(archivo, "utf8"));
const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
await pagina.setContent(html(meme));
await pagina.evaluate(posar);
await pagina.evaluate(() => document.fonts.ready);
fs.mkdirSync(path.dirname(salida), { recursive: true });
await pagina.screenshot({ path: salida, type: "jpeg", quality: 90 });
await navegador.close();
console.log("Historia lista:", salida);
