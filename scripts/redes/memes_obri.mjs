// Escenas de memes con Obri: las usan las historias (historia.mjs) y los reels (reel_hf.mjs, escenas con "meme").
// Imitan poses de memes conocidos, pero todo el dibujo es nuestro.
import { obriSVG, G } from "./mascota.mjs";

const T = "#11302A";

// Cada escena: fondo (SVG 1080x1920), pose de Obri, cosas encima o en la mano, y dónde va Obri.
const ADORNO_PREGUNTAS = `<g font-family="B" font-weight="800" fill="#FF6B4A"><text x="-10" y="70" font-size="70" transform="rotate(-14 -10 70)">?</text><text x="270" y="50" font-size="80" transform="rotate(12 270 50)">?</text><text x="290" y="170" font-size="56">?</text></g>`;

export const ESCENAS = {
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
    escala: 2.25, extras: ["sudor"],
  },
  fiesta: {
    fondo: `<rect width="1080" height="1920" fill="#2A1450"/>
      ${[["#FF6B4A", -18], ["#43D17A", 0], ["#4FB3E8", 18], ["#FFC23D", 34]].map(([c, a]) => `<path d="M540 620 L${540 + Math.tan((a - 10) * Math.PI / 180) * 1500} 1920 L${540 + Math.tan((a + 4) * Math.PI / 180) * 1500} 1920 Z" fill="${c}" opacity=".22"/>`).join("")}
      <line x1="540" y1="0" x2="540" y2="560" stroke="#999" stroke-width="6"/>
      <circle cx="540" cy="620" r="70" fill="#C9CED6"/>${Array.from({ length: 30 }, (_, k) => `<rect x="${490 + (k % 6) * 17}" y="${565 + Math.floor(k / 6) * 22}" width="14" height="18" fill="${k % 3 ? "#fff" : "#8B93A1"}" opacity=".85"/>`).join("")}
      ${confeti(90)}`,
    pose: { ...G.celebra }, extras: ["gorro", "cadena", "cadena+gorro"],
    encima: `<g transform="translate(150 226)"><path d="M-74 -12 H74" stroke="#000" stroke-width="10" stroke-linecap="round"/>
      <path d="M-70 -14 H-8 Q-8 26 -40 26 Q-70 26 -70 -14 Z M8 -14 H70 Q70 26 40 26 Q8 26 8 -14 Z" fill="#000"/>
      <path d="M-58 -6 L-44 -6 M20 -6 L34 -6" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>`,
  },
  brindis: {
    fondo: `<rect width="1080" height="1920" fill="#F6E7D2"/>
      <rect x="0" y="1380" width="1080" height="540" fill="#C98A4B"/>
      <rect x="780" y="620" width="220" height="300" rx="12" fill="#fff" stroke="${T}" stroke-width="8"/><rect x="805" y="645" width="170" height="250" fill="#9BD4C5"/>
      <rect x="60" y="960" width="960" height="400" rx="70" fill="#0D7A63"/><rect x="40" y="1100" width="1000" height="300" rx="60" fill="#0B6553"/>`,
    pose: { ...G.reposo, b: [12, -8, -70, -96], boca: "grande", ojos: "felices", cejas: [-6, 0, -8, -6], mirar: [0, 0] },
    extras: ["gorro", "cadena"],
    mano: `<g transform="rotate(174) translate(0 -30)"><path d="M-22 -52 H22 L16 6 Q0 18 -16 6 Z" fill="#FFF4E0" fill-opacity=".7" stroke="${T}" stroke-width="5"/>
      <path d="M-19 -30 H19 L15 4 Q0 14 -15 4 Z" fill="#FFC23D"/><path d="M0 14 V46 M-16 48 H16" stroke="${T}" stroke-width="6" stroke-linecap="round"/></g>`,
  },
  salto: {
    fondo: `<rect width="1080" height="1920" fill="#5FC3E8"/>
      ${[[170, 640, "#FF6B4A"], [330, 500, "#FFC23D"], [860, 560, "#43D17A"], [930, 760, "#FF6B4A"], [130, 900, "#fff"]].map(([x, y, c]) => `<g class="papel"><path d="M${x} ${y + 86} q-26 90 8 180" stroke="${T}" stroke-width="4" fill="none"/><ellipse cx="${x}" cy="${y}" rx="68" ry="86" fill="${c}" stroke="${T}" stroke-width="7"/><path d="M${x - 34} ${y - 30} q6 -30 28 -40" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".7"/></g>`).join("")}
      <rect x="0" y="1380" width="1080" height="540" fill="#7BC96F"/><ellipse cx="540" cy="1400" rx="150" ry="24" fill="#11302A" opacity=".22"/>
      ${confeti(60)}`,
    pose: { ...G.celebra }, extras: ["gorro", "cadena"], suelo: 1290,
  },
  cobrado: {
    fondo: `<rect width="1080" height="1920" fill="#0D7A63"/>
      ${Array.from({ length: 26 }, (_, k) => { const x = (k * 263) % 1000 + 40, y = (k * 197) % 900 + 440; return k % 3 ? `<g class="papel"><circle cx="${x}" cy="${y}" r="34" fill="#FFC23D" stroke="${T}" stroke-width="5"/><text x="${x}" y="${y + 15}" text-anchor="middle" font-family="B" font-weight="800" font-size="44" fill="${T}">€</text></g>` : `<g transform="rotate(${(k * 41) % 50 - 25} ${x} ${y})"><rect x="${x - 60}" y="${y - 32}" width="120" height="64" rx="8" fill="#BFF0D2" stroke="${T}" stroke-width="5"/><text x="${x}" y="${y + 14}" text-anchor="middle" font-family="B" font-weight="800" font-size="40" fill="${T}">€</text></g>`; }).join("")}
      <rect x="0" y="1380" width="1080" height="540" fill="#0A5C4A"/>
      ${[[150, 5], [930, 7]].map(([x, n]) => Array.from({ length: n }, (_, k) => `<ellipse cx="${x}" cy="${1390 - k * 24}" rx="80" ry="24" fill="#FFC23D" stroke="${T}" stroke-width="5"/>`).join("")).join("")}`,
    pose: { ...G.pulgar }, extras: ["gorro", "cadena"],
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
      <g transform="translate(900 640)"><circle r="76" fill="#fff" stroke="${T}" stroke-width="8"/><g class="aguja" transform="rotate(0)"><path d="M0 0 V-52 M0 0 L36 0" stroke="${T}" stroke-width="10" stroke-linecap="round"/></g></g>
      <rect x="80" y="1380" width="920" height="40" rx="10" fill="#8B5E34"/>
      <g transform="rotate(-6 860 1350)"><rect x="760" y="1280" width="220" height="110" fill="#fff"/>${[1305, 1330, 1355].map((y) => `<path d="M780 ${y} H960" stroke="#9AA" stroke-width="6"/>`).join("")}</g>`,
    pose: { ...G.piensa, b: [12, -8, -60, -100], boca: "abierta", ojos: "grandes", cejas: [-12, 0, -12, 0], mirar: [-4, 4] },
    mano: `<g transform="translate(-10 -6) rotate(30)"><path d="M0 0 V-40" stroke="#8B5E34" stroke-width="12" stroke-linecap="round"/>
      <circle cy="-82" r="44" fill="#BFE6FA" fill-opacity=".55" stroke="${T}" stroke-width="9"/></g>`,
  },
  espera: {
    fondo: `<rect width="1080" height="1920" fill="#E9E1D3"/>
      <g transform="translate(870 660)"><circle r="96" fill="#fff" stroke="${T}" stroke-width="10"/><g class="aguja" transform="rotate(0)"><path d="M0 0 V-62 M0 0 L44 26" stroke="${T}" stroke-width="10" stroke-linecap="round"/></g></g>
      ${telarana(0, 0, 1)}${telarana(1080, 0, -1)}
      <rect x="0" y="1380" width="1080" height="540" fill="#CDBFA8"/>`,
    pose: { ...G.reposo, b: [4, 0, -4, 0], boca: "plana", ojos: "normal", cejas: [6, -4, 6, 4], mirar: [0, 6] },
    encima: `<g opacity=".9">${telarana(196, 66, -1, 0.35)}</g><path d="M60 300 q30 -10 60 0 M190 170 q20 -8 40 0" stroke="#9C9284" stroke-width="3" fill="none"/>
      <g transform="translate(150 22)"><text x="-60" y="0" font-family="B" font-weight="800" font-size="40" fill="${T}" opacity=".7">z z z</text></g>`,
  },
  papeleo: {
    fondo: `<rect width="1080" height="1920" fill="#EAF2EE"/>
      ${Array.from({ length: 9 }, (_, k) => { const x = 60 + (k % 3) * 340, y = 520 + Math.floor(k / 3) * 300; return `<g class="papel" transform="rotate(${(k * 37) % 30 - 15} ${x + 90} ${y + 110})"><rect x="${x}" y="${y}" width="180" height="230" rx="10" fill="#fff" stroke="#9FB8AE" stroke-width="5"/>${[40, 75, 110, 145].map((d) => `<path d="M${x + 25} ${y + d} H${x + 155}" stroke="#C5D6CF" stroke-width="8" stroke-linecap="round"/>`).join("")}<rect x="${x + 25}" y="${y + 175}" width="70" height="28" rx="6" fill="${["#FF6B4A", "#FFC23D", "#0D7A63"][k % 3]}" opacity=".8"/></g>`; }).join("")}
      <rect x="0" y="1380" width="1080" height="540" fill="#C9DCD3"/>
      <g transform="translate(180 1380)">${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${(k % 2) * 8}" y="${-48 * (k + 1)}" width="230" height="44" rx="6" fill="#fff" stroke="#9FB8AE" stroke-width="5"/>`).join("")}</g>
      <g transform="translate(700 1380)">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<rect x="${(k % 2) * -10}" y="${-48 * (k + 1)}" width="230" height="44" rx="6" fill="#fff" stroke="#9FB8AE" stroke-width="5"/>`).join("")}</g>`,
    pose: { ...G.ohno },
    encima: `<path d="M236 150 q10 18 0 26 q-10 -8 0 -26 Z M62 170 q8 14 0 20 q-8 -6 0 -20 Z" fill="#4FB3E8" stroke="${T}" stroke-width="3"/>`,
  },
  pantalla: {
    fondo: `<rect width="1080" height="1920" fill="#20343A"/>
      <g transform="translate(90 470)"><rect width="900" height="620" rx="34" fill="#11302A" stroke="#0A1F1A" stroke-width="14"/>
        <rect x="30" y="30" width="840" height="560" rx="14" fill="#F4F6F8"/>
        <rect x="30" y="30" width="840" height="64" rx="14" fill="#C8D0D6"/><circle cx="70" cy="62" r="11" fill="#FF6B4A"/><circle cx="104" cy="62" r="11" fill="#FFC23D"/><circle cx="138" cy="62" r="11" fill="#43D17A"/>
        <rect x="180" y="46" width="640" height="32" rx="16" fill="#fff"/><text x="200" y="71" font-family="N" font-weight="700" font-size="22" fill="#677">sede.electronica.gob.es/tramites/procedimiento?id=8472&amp;paso=7</text>
        <g class="aviso"><rect x="150" y="170" width="600" height="320" rx="20" fill="#fff" stroke="#E5322D" stroke-width="8"/>
          <text x="450" y="260" text-anchor="middle" font-family="B" font-weight="800" font-size="62" fill="#E5322D">ERROR</text>
          <text x="450" y="325" text-anchor="middle" font-family="N" font-weight="700" font-size="34" fill="${T}">Su sesión ha caducado.</text>
          <text x="450" y="375" text-anchor="middle" font-family="N" font-weight="700" font-size="34" fill="${T}">Vuelva a identificarse</text>
          <text x="450" y="425" text-anchor="middle" font-family="N" font-weight="700" font-size="34" fill="${T}">con Cl@ve o certificado.</text></g></g>
      <rect x="470" y="1090" width="140" height="120" fill="#0A1F1A"/><rect x="0" y="1380" width="1080" height="540" fill="#152529"/>`,
    pose: { ...G.ohno },
    escala: 1.45,
  },
  boletines: {
    fondo: `<rect width="1080" height="1920" fill="#FFF4E0"/>
      ${["BOE", "BOJA", "DOGC", "BOCM", "DOGV", "BOP", "BOA", "BORM", "DOG", "BOC"].map((n, k) => { const x = 40 + (k % 3) * 345 + (k % 2) * 20, y = 470 + Math.floor(k / 3) * 230; return `<g class="papel" transform="rotate(${(k * 53) % 26 - 13} ${x + 150} ${y + 90})"><rect x="${x}" y="${y}" width="300" height="190" rx="8" fill="#fff" stroke="${T}" stroke-width="5"/><text x="${x + 150}" y="${y + 70}" text-anchor="middle" font-family="B" font-weight="800" font-size="56" fill="${T}">${n}</text>${[100, 125, 150].map((d) => `<path d="M${x + 30} ${y + d} H${x + 270}" stroke="#C9C1B0" stroke-width="8" stroke-linecap="round"/>`).join("")}</g>`; }).join("")}
      <rect x="0" y="1380" width="1080" height="540" fill="#F0DDB9"/>`,
    pose: { ...G.piensa, b: [150, 30, -150, -30], boca: "abierta", ojos: "grandes", cejas: [-10, -6, -10, 6] },
    encima: ADORNO_PREGUNTAS,
  },
  telediario: {
    fondo: `<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1E3F"/><stop offset="1" stop-color="#1B3A6B"/></linearGradient></defs>
      <rect width="1080" height="1920" fill="url(#f)"/>
      ${Array.from({ length: 12 }, (_, k) => `<rect x="${k * 95}" y="430" width="60" height="760" fill="#fff" opacity=".035"/>`).join("")}
      <g transform="translate(110 482)"><rect width="860" height="420" rx="24" fill="#0A1530" stroke="#2C5AA0" stroke-width="10"/>
        <rect x="30" y="30" width="800" height="360" rx="12" fill="#C8102E"/>
        <g class="parpadeo"><text x="430" y="180" text-anchor="middle" font-family="B" font-weight="800" font-size="112" fill="#fff">ÚLTIMA</text>
        <text x="430" y="296" text-anchor="middle" font-family="B" font-weight="800" font-size="112" fill="#FFC23D">HORA</text></g></g>
      <rect x="0" y="1400" width="1080" height="520" fill="#08162E"/>`,
    delante: `<path d="M40 1240 H1040 L1000 1400 H80 Z" fill="#0D7A63"/><rect x="40" y="1220" width="1000" height="34" rx="10" fill="#16C79A"/>
      <text x="540" y="1345" text-anchor="middle" font-family="B" font-weight="800" font-size="60" fill="#fff">OBRAYUDA NOTICIAS</text>`,
    pose: { ...G.senala, b: [12, -8, -70, -20], boca: "abierta", ojos: "normal", cejas: [-8, 0, -8, 0], mirar: [4, 0] },
    mano: `<g transform="translate(-4 -10) rotate(20)"><rect x="-26" y="-6" width="52" height="66" rx="4" fill="#fff" stroke="${T}" stroke-width="4"/><path d="M-16 10 H16 M-16 24 H16 M-16 38 H8" stroke="#9AA" stroke-width="4"/></g>`,
    escala: 1.6, suelo: 1290,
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

// ---------- Variantes: la misma escena, pero que no salga nunca dos veces igual ----------
// v = 0 es el dibujo original; cada v > 0 cambia los colores del fondo, lo voltea si no tiene letras,
// mueve y escala a Obri, añade adornos al fondo y, si la escena tiene, un accesorio (gorro, cadena…).
const ACCESORIOS = {
  gorro: `<g transform="rotate(-14 150 60)"><path d="M122 54 L150 -46 L178 54 Z" fill="#FF6B4A" stroke="${T}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M131 22 L169 22 M139 -6 L161 -6" stroke="#FFC23D" stroke-width="9"/><circle cx="150" cy="-50" r="13" fill="#4FB3E8" stroke="${T}" stroke-width="4"/></g>`,
  cadena: `<path d="M104 290 Q150 336 196 290" fill="none" stroke="#FFC23D" stroke-width="9" stroke-dasharray="11 5"/>
    <circle cx="150" cy="322" r="20" fill="#FFC23D" stroke="${T}" stroke-width="4"/><text x="150" y="331" text-anchor="middle" font-family="B" font-weight="800" font-size="26" fill="${T}">€</text>`,
  sudor: `<path d="M222 118 Q236 140 228 152 Q214 158 210 144 Q212 132 222 118 Z" fill="#4FB3E8" stroke="${T}" stroke-width="3"/>`,
};
const TONOS = [0, 32, -32, 62, -62, 150, 105, -105];
function semilla(n) { let x = (n * 2654435761) >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
function adornos(v) {
  if (!v) return "";
  const r = semilla(v), tipo = v % 3, col = ["#FFC23D", "#FF6B4A", "#43D17A", "#4FB3E8", "#fff"];
  return Array.from({ length: 14 }, (_, k) => {
    const x = (r() * 1080).toFixed(0), y = (r() < 0.5 ? 60 + r() * 380 : 1500 + r() * 380).toFixed(0), c = col[k % 5], t = (14 + r() * 22).toFixed(0);
    return tipo === 0 ? `<path d="M${x} ${y - t} L${+x + t * 0.3} ${y - t * 0.3} L${+x + +t} ${y} L${+x + t * 0.3} ${+y + t * 0.3} L${x} ${+y + +t} L${x - t * 0.3} ${+y + t * 0.3} L${x - t} ${y} L${x - t * 0.3} ${y - t * 0.3} Z" fill="${c}" opacity=".75"/>`
      : tipo === 1 ? `<circle cx="${x}" cy="${y}" r="${t / 2}" fill="none" stroke="${c}" stroke-width="5" opacity=".6"/>`
        : `<rect x="${x}" y="${y}" width="${t / 2}" height="${t}" rx="3" fill="${c}" opacity=".7" transform="rotate(${(r() * 180).toFixed(0)} ${x} ${y})"/>`;
  }).join("");
}
export function variar(escena, v = 0, prefijo = "") {
  const e = ESCENAS[escena];
  v = Math.abs(Math.floor(Number(v) || 0));
  let fondo = e.fondo;
  if (prefijo) fondo = fondo.replace(/id="f"/g, `id="${prefijo}f"`).replace(/url\(#f\)/g, `url(#${prefijo}f)`);
  if (!v) return { fondo, dx: 0, mul: 1, extra: "" };
  const tono = TONOS[v % TONOS.length], espejo = v % 2 === 1 && !/<text/.test(e.fondo);
  fondo = `<g style="filter:hue-rotate(${tono}deg)"${espejo ? ' transform="translate(1080 0) scale(-1 1)"' : ""}>${fondo}</g>${adornos(v)}`;
  const ex = e.extras || [], nom = ex.length ? (Math.floor(v / 2) % (ex.length + 1) ? ex[(Math.floor(v / 2) % (ex.length + 1)) - 1] : "") : "";
  return { fondo, dx: e.delante ? 0 : [0, -100, 100, -55, 55][v % 5], mul: [1, 0.92, 1.07, 0.96][v % 4],
           extra: nom.split("+").map((k) => ACCESORIOS[k] || "").join("") };
}

// Obri ya colocado en la pose de la escena (SVG en sus coordenadas, unos 300x350, pies en y=350).
// prefijo: cambia los ids para poder tener a otro Obri en la misma página (el que pasea en los reels).
export function obriPosado(escena, prefijo = "", extra = "") {
  const e = ESCENAS[escena], p = e.pose;
  let s = obriSVG();
  ["ls", "le", "rs", "re"].forEach((k, n) => { s = s.replace(new RegExp(`id="o-${k}" transform="rotate\\([^)]*\\)"`), `id="o-${k}" transform="rotate(${p.b[n]})"`); });
  s = s.replace(/id="o-b-(\w+)" opacity="[01]"/g, (_, k) => `id="o-b-${k}" opacity="${k === p.boca ? 1 : 0}"`);
  const felices = p.ojos === "felices";
  s = s.replace('<g id="o-ojos">', `<g id="o-ojos" opacity="${felices ? 0 : 1}"${p.ojos === "grandes" ? ' transform="translate(150 224) scale(1.14) translate(-150 -224)"' : ""}>`);
  s = s.replace('id="o-ojosf" opacity="0"', `id="o-ojosf" opacity="${felices ? 1 : 0}"`);
  s = s.replace(/id="o-ci" transform="[^"]*"/, `id="o-ci" transform="translate(0 ${p.cejas[0]}) rotate(${p.cejas[1]} 122 198)"`);
  s = s.replace(/id="o-cd" transform="[^"]*"/, `id="o-cd" transform="translate(0 ${p.cejas[2]}) rotate(${p.cejas[3]} 178 198)"`);
  s = s.replace('<g id="o-pupilas">', `<g id="o-pupilas" transform="translate(${p.mirar[0]} ${p.mirar[1]})">`);
  if (e.mano) s = s.replace(/(<g id="o-re" transform="[^"]*">)/, `$1<g transform="translate(0 46)"><g id="o-mano">${e.mano}</g></g>`);
  s = `<g style="filter:${e.filtro || "none"}">${s}</g><g id="o-encima">${e.encima || ""}${extra}</g>`;
  return prefijo ? s.replace(/id="o-/g, `id="${prefijo}o-`) : s;
}
