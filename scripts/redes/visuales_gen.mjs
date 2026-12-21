// Biblioteca grande de escenas animadas para los reels: muchos dibujos (iconos) × muchas coreografías.
// Cada combinación es una escena distinta («gen-<tema>-<coreografía>»), así que hay cientos y no se repiten.
// Mismas reglas que visuales.mjs: lienzo 900x620, piezas opacas y nítidas, texto solo sobre placa sólida.
// Cada escena: ({ id, a, d, en }) -> { svg, tl, sfx }
import { C, r3, pop } from "./visuales.mjs";

const T = C.tinta, S = `stroke="${T}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
const GRIS = "#8A979C", AZUL = "#4FB3E8", AZUL2 = "#BFE3F5", VERDE2 = "#43D17A", MADERA = "#C98A4B", PAPEL = "#F4EFE6";

// ---------- dibujos (centrados en 0,0; unos 170 px) ----------
const I = {
  casco: `<path d="M-80 20 A80 76 0 0 1 80 20 Z" fill="${C.amarillo}" ${S}/><rect x="-98" y="14" width="196" height="24" rx="12" fill="${C.amarillo}" ${S}/><rect x="-12" y="-62" width="24" height="70" rx="8" fill="#F2B21F"/>`,
  martillo: `<g transform="rotate(-30)"><rect x="-10" y="-30" width="20" height="120" rx="8" fill="${C.ladrilloOsc}" ${S}/><rect x="-55" y="-66" width="110" height="42" rx="9" fill="${GRIS}" ${S}/></g>`,
  ladrillos: `${[0, 1, 2].map((f) => [0, 1].map((c) => `<rect x="${-76 + c * 78 + (f % 2) * 34}" y="${-50 + f * 36}" width="72" height="32" rx="5" fill="${C.ladrillo}" stroke="${C.ladrilloOsc}" stroke-width="5"/>`).join("")).join("")}`,
  llave: `<g transform="rotate(40)"><rect x="-12" y="-20" width="24" height="110" rx="10" fill="${GRIS}" ${S}/><path d="M-40 -60 A40 40 0 1 1 40 -60 L18 -48 V-20 H-18 V-48 Z" fill="${GRIS}" ${S}/></g>`,
  taladro: `<rect x="-70" y="-50" width="120" height="60" rx="16" fill="${C.coral}" ${S}/><rect x="50" y="-32" width="46" height="24" rx="6" fill="${GRIS}" ${S}/><path d="M96 -20 H124" ${S}/><path d="M-50 10 L-62 80 H-14 L-6 10" fill="${T}"/>`,
  nivel: `<rect x="-95" y="-24" width="190" height="48" rx="10" fill="${C.amarillo}" ${S}/><rect x="-26" y="-12" width="52" height="24" rx="12" fill="${VERDE2}" stroke="${T}" stroke-width="4"/><circle cy="0" r="7" fill="${C.blanco}"/>`,
  carretilla: `<path d="M-90 -40 H60 L40 20 H-70 Z" fill="${C.coral}" ${S}/><circle cx="-20" cy="50" r="26" fill="${T}"/><path d="M60 -40 L100 -60 M-70 20 L-90 70 M-10 20 L10 70" ${S} fill="none"/>`,
  grua: `<path d="M-40 90 V-80 M-40 -80 H100 M-40 -60 L-80 -80 H-40" ${S} fill="none"/><path d="M-50 90 H-30 M-40 -80 L-10 -50 M-10 -80 L20 -50 M20 -80 L50 -50" ${S} fill="none"/><path d="M80 -80 V-10" stroke="${T}" stroke-width="4"/><rect x="62" y="-10" width="36" height="28" fill="${C.ladrillo}" ${S}/>`,
  rodillo: `<rect x="-80" y="-70" width="150" height="50" rx="16" fill="${AZUL}" ${S}/><path d="M70 -45 H90 V10 H0 V40" ${S} fill="none"/><rect x="-12" y="40" width="24" height="56" rx="8" fill="${C.ladrilloOsc}" ${S}/>`,
  brocha: `<g transform="rotate(-25)"><rect x="-12" y="10" width="24" height="80" rx="10" fill="${MADERA}" ${S}/><rect x="-30" y="-14" width="60" height="28" rx="4" fill="${GRIS}" ${S}/><path d="M-30 -14 V-70 Q0 -84 30 -70 V-14 Z" fill="${C.coral}" ${S}/></g>`,
  cubo: `<path d="M-70 -50 H70 L56 80 H-56 Z" fill="${C.blanco}" ${S}/><path d="M-70 -50 Q0 -20 70 -50 Q60 -10 40 0 Q0 20 -50 -10 Z" fill="${VERDE2}" ${S}/><path d="M-60 -50 Q0 -120 60 -50" ${S} fill="none"/>`,
  azulejos: `${[0, 1, 2].map((f) => [0, 1, 2].map((c) => `<rect x="${-84 + c * 58}" y="${-84 + f * 58}" width="52" height="52" rx="6" fill="${(f + c) % 2 ? AZUL : C.blanco}" stroke="${T}" stroke-width="4"/>`).join("")).join("")}`,
  sol: `<circle r="52" fill="${C.amarillo}" stroke="#E0A21F" stroke-width="7"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((g) => `<rect x="64" y="-8" width="30" height="16" rx="8" fill="${C.amarillo}" transform="rotate(${g})"/>`).join("")}`,
  placa: `<g transform="skewX(-12)"><rect x="-90" y="-60" width="180" height="110" rx="8" fill="#1E4E79" ${S}/><path d="M-30 -60 V50 M30 -60 V50 M-90 -5 H90" stroke="${AZUL2}" stroke-width="5"/></g><path d="M0 50 V90 M-40 90 H40" ${S}/>`,
  bombilla: `<path d="M0 -90 A62 62 0 0 1 36 22 V44 H-36 V22 A62 62 0 0 1 0 -90 Z" fill="${C.amarillo}" ${S}/><rect x="-32" y="44" width="64" height="34" rx="8" fill="${GRIS}" ${S}/><path d="M-16 -10 L0 10 L16 -10" stroke="${C.ladrilloOsc}" stroke-width="5" fill="none"/>`,
  enchufe: `<rect x="-70" y="-70" width="140" height="140" rx="30" fill="${C.blanco}" ${S}/><circle r="44" fill="${PAPEL}" stroke="${T}" stroke-width="5"/><circle cx="-16" r="9" fill="${T}"/><circle cx="16" r="9" fill="${T}"/>`,
  rayo: `<path d="M20 -95 L-55 15 H-5 L-25 95 L60 -20 H10 Z" fill="${C.amarillo}" ${S}/>`,
  bateria: `<rect x="-90" y="-46" width="166" height="92" rx="16" fill="${C.blanco}" ${S}/><rect x="76" y="-18" width="16" height="36" rx="4" fill="${T}"/><rect x="-74" y="-30" width="40" height="60" rx="6" fill="${VERDE2}"/><rect x="-26" y="-30" width="40" height="60" rx="6" fill="${VERDE2}"/><rect x="22" y="-30" width="40" height="60" rx="6" fill="${VERDE2}"/>`,
  molino: `<path d="M-8 -20 L-14 95 H14 L8 -20 Z" fill="${C.blanco}" ${S}/>${[0, 120, 240].map((g) => `<path d="M0 -20 L-12 -104 Q0 -112 12 -104 Z" fill="${C.blanco}" ${S} transform="rotate(${g} 0 -20)"/>`).join("")}<circle cy="-20" r="12" fill="${C.coral}" ${S}/>`,
  termometro: `<rect x="-22" y="-95" width="44" height="130" rx="22" fill="${C.blanco}" ${S}/><circle cy="55" r="38" fill="${C.rojo}" ${S}/><rect x="-10" y="-40" width="20" height="90" rx="10" fill="${C.rojo}"/>`,
  radiador: `${[0, 1, 2, 3, 4].map((k) => `<rect x="${-90 + k * 37}" y="-70" width="30" height="140" rx="14" fill="${C.blanco}" ${S}/>`).join("")}<path d="M-96 54 H96" stroke="${T}" stroke-width="6"/>`,
  copo: `${[0, 60, 120].map((g) => `<g transform="rotate(${g})"><path d="M0 -88 V88 M-20 -66 L0 -46 L20 -66 M-20 66 L0 46 L20 66" stroke="${AZUL}" stroke-width="12" stroke-linecap="round" fill="none"/></g>`).join("")}`,
  llama: `<path d="M0 -95 Q60 -30 50 30 Q40 85 0 88 Q-45 85 -52 30 Q-55 -10 -20 -40 Q-14 -6 0 0 Q-6 -50 0 -95 Z" fill="${C.coral}" ${S}/><path d="M0 20 Q25 40 18 64 Q0 80 -18 64 Q-20 44 0 20 Z" fill="${C.amarillo}"/>`,
  ventana: `<rect x="-80" y="-90" width="160" height="180" rx="10" fill="${C.blanco}" ${S}/><rect x="-62" y="-72" width="124" height="144" fill="${AZUL2}"/><path d="M0 -72 V72 M-62 0 H62" stroke="${C.blanco}" stroke-width="12"/>`,
  grifo: `<path d="M-70 -40 H40 Q80 -40 80 0 V30" stroke="${GRIS}" stroke-width="26" fill="none" stroke-linecap="round"/><rect x="-40" y="-80" width="30" height="40" rx="6" fill="${C.coral}" ${S}/><path d="M80 52 Q92 74 80 84 Q68 74 80 52 Z" fill="${AZUL}"/>`,
  gota: `<path d="M0 -95 Q70 0 66 34 Q60 92 0 92 Q-60 92 -66 34 Q-70 0 0 -95 Z" fill="${AZUL}" ${S}/><path d="M-30 30 Q-28 60 0 66" stroke="${C.blanco}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  banera: `<path d="M-100 -10 H100 V20 Q100 70 50 70 H-50 Q-100 70 -100 20 Z" fill="${C.blanco}" ${S}/><path d="M-70 -10 V-70 Q-70 -92 -48 -92 Q-30 -92 -30 -74" ${S} fill="none"/><path d="M-60 70 L-70 90 M60 70 L70 90" ${S}/>`,
  documento: `<rect x="-66" y="-90" width="132" height="180" rx="14" fill="${C.blanco}" ${S}/>${[0, 1, 2, 3].map((k) => `<rect x="-42" y="${-56 + k * 32}" width="${k % 2 ? 60 : 84}" height="12" rx="6" fill="#C9C1B3"/>`).join("")}`,
  sello: `<rect x="-24" y="-90" width="48" height="70" rx="18" fill="${C.ladrilloOsc}" ${S}/><rect x="-70" y="-24" width="140" height="40" rx="10" fill="${C.rojo}" ${S}/><rect x="-80" y="30" width="160" height="56" rx="8" fill="${C.blanco}" stroke="${C.rojo}" stroke-width="6"/><text y="68" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="32" fill="${C.rojo}">OK</text>`,
  boli: `<g transform="rotate(35)"><rect x="-14" y="-90" width="28" height="150" rx="10" fill="${AZUL}" ${S}/><path d="M-14 60 L0 96 L14 60 Z" fill="${PAPEL}" ${S}/></g>`,
  carpeta: `<path d="M-95 -60 H-30 L-14 -42 H95 V75 H-95 Z" fill="${C.amarillo}" ${S}/><rect x="-80" y="-30" width="160" height="16" fill="${C.blanco}"/>`,
  sobre: `<rect x="-95" y="-60" width="190" height="125" rx="12" fill="${C.blanco}" ${S}/><path d="M-95 -60 L0 15 L95 -60" ${S} fill="none"/>`,
  clip: `<path d="M-20 70 V-50 A30 30 0 0 1 40 -50 V60 A18 18 0 0 1 4 60 V-40" stroke="${GRIS}" stroke-width="12" fill="none" stroke-linecap="round"/>`,
  billete: `<rect x="-100" y="-50" width="200" height="100" rx="12" fill="${VERDE2}" ${S}/><circle r="30" fill="${C.blanco}" ${S}/><text y="12" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="34" fill="${T}">€</text>`,
  moneda: `<circle r="70" fill="${C.amarillo}" stroke="#E0A21F" stroke-width="9"/><circle r="52" fill="none" stroke="#E0A21F" stroke-width="5"/><text y="24" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="70" fill="${T}">€</text>`,
  tarjeta: `<rect x="-100" y="-64" width="200" height="128" rx="16" fill="${AZUL}" ${S}/><rect x="-100" y="-34" width="200" height="26" fill="${T}"/><rect x="-76" y="14" width="44" height="32" rx="6" fill="${C.amarillo}"/>`,
  calculadora: `<rect x="-66" y="-90" width="132" height="180" rx="16" fill="${GRIS}" ${S}/><rect x="-48" y="-72" width="96" height="40" rx="6" fill="${AZUL2}"/>${[0, 1, 2].map((f) => [0, 1, 2].map((c) => `<rect x="${-48 + c * 34}" y="${-18 + f * 34}" width="26" height="26" rx="5" fill="${c === 2 && f === 2 ? C.coral : C.blanco}"/>`).join("")).join("")}`,
  hucha: `<ellipse rx="90" ry="64" fill="#F7A8B8" ${S}/><circle cx="-90" cy="-4" r="20" fill="#F7A8B8" ${S}/><rect x="-24" y="-70" width="48" height="12" rx="6" fill="${T}"/><circle cx="46" cy="-18" r="7" fill="${T}"/><path d="M-50 56 V84 M40 56 V84" ${S}/>`,
  reloj: `<circle r="86" fill="${C.blanco}" ${S}/><path d="M0 0 V-56 M0 0 L40 22" stroke="${T}" stroke-width="10" stroke-linecap="round"/><circle r="8" fill="${C.coral}"/>`,
  arena: `<path d="M-60 -90 H60 M-60 90 H60" ${S}/><path d="M-50 -90 Q-50 -20 0 0 Q-50 20 -50 90 H50 Q50 20 0 0 Q50 -20 50 -90 Z" fill="${AZUL2}" ${S}/><path d="M-30 70 Q0 40 30 70 V82 H-30 Z" fill="${C.amarillo}"/><path d="M-26 -60 H26 L0 -10 Z" fill="${C.amarillo}"/>`,
  calendario: `<rect x="-90" y="-80" width="180" height="170" rx="18" fill="${C.blanco}" ${S}/><rect x="-90" y="-80" width="180" height="48" rx="18" fill="${C.coral}" ${S}/>${[0, 1, 2].map((f) => [0, 1, 2, 3].map((c) => `<rect x="${-70 + c * 38}" y="${-14 + f * 32}" width="26" height="22" rx="4" fill="${f === 1 && c === 2 ? C.rojo : "#D9D2C5"}"/>`).join("")).join("")}`,
  campana: `<path d="M0 -86 Q60 -80 62 -10 Q64 40 86 58 H-86 Q-64 40 -62 -10 Q-60 -80 0 -86 Z" fill="${C.amarillo}" ${S}/><circle cy="80" r="18" fill="${C.ladrilloOsc}" ${S}/>`,
  casa: `<rect x="-80" y="-10" width="160" height="100" fill="${C.crema}" ${S}/><path d="M-104 -6 L0 -92 L104 -6 Z" fill="${C.coral}" ${S}/><rect x="-18" y="34" width="36" height="56" fill="${C.ladrilloOsc}" ${S}/><rect x="34" y="10" width="30" height="30" fill="${AZUL2}" ${S}/>`,
  edificio: `<rect x="-70" y="-95" width="140" height="190" fill="${C.ladrillo}" ${S}/>${[0, 1, 2, 3].map((f) => [0, 1, 2].map((c) => `<rect x="${-52 + c * 38}" y="${-78 + f * 40}" width="28" height="26" fill="${AZUL2}" stroke="${T}" stroke-width="3"/>`).join("")).join("")}`,
  llavecasa: `<g transform="rotate(-35)"><circle cx="-50" r="40" fill="${C.amarillo}" ${S}/><circle cx="-50" r="14" fill="${C.blanco}" ${S}/><path d="M-10 -10 H90 V10 H70 V30 H54 V10 H-10 Z" fill="${C.amarillo}" ${S}/></g>`,
  puerta: `<rect x="-60" y="-95" width="120" height="190" rx="8" fill="${MADERA}" ${S}/><rect x="-40" y="-72" width="80" height="60" rx="6" fill="none" stroke="${T}" stroke-width="4"/><circle cx="36" cy="10" r="9" fill="${C.amarillo}" ${S}/>`,
  pin: `<path d="M0 95 Q-75 0 -70 -30 A70 70 0 1 1 70 -30 Q75 0 0 95 Z" fill="${C.coral}" ${S}/><circle cy="-30" r="26" fill="${C.blanco}" ${S}/>`,
  silla: `<circle cx="-10" cy="40" r="54" fill="none" ${S}/><path d="M-30 -60 V20 H40 L60 90" ${S} fill="none"/><circle cx="-30" cy="-84" r="16" fill="${T}"/><circle cx="62" cy="90" r="10" fill="${T}"/>`,
  escalera: `${[0, 1, 2, 3].map((k) => `<rect x="${-90 + k * 45}" y="${50 - k * 40}" width="${180 - k * 45}" height="40" fill="${C.crema}" ${S}/>`).join("")}`,
  ascensor: `<rect x="-70" y="-95" width="140" height="190" rx="10" fill="${GRIS}" ${S}/><path d="M0 -70 V90" stroke="${T}" stroke-width="6"/><path d="M-20 -86 L-8 -100 L4 -86 M-4 -86" fill="${C.amarillo}" stroke="${T}" stroke-width="3"/><rect x="-60" y="-70" width="120" height="160" fill="${AZUL2}" opacity="1"/><path d="M0 -70 V90" stroke="${T}" stroke-width="6"/>`,
  movil: `<rect x="-55" y="-100" width="110" height="200" rx="22" fill="${T}"/><rect x="-44" y="-80" width="88" height="150" rx="8" fill="${AZUL2}"/><circle cy="84" r="8" fill="${GRIS}"/><rect x="-30" y="-56" width="60" height="14" rx="7" fill="${C.blanco}"/><rect x="-30" y="-30" width="40" height="14" rx="7" fill="${C.blanco}"/>`,
  portatil: `<rect x="-90" y="-70" width="180" height="116" rx="10" fill="${T}"/><rect x="-78" y="-58" width="156" height="92" fill="${AZUL2}"/><path d="M-110 50 H110 L96 72 H-96 Z" fill="${GRIS}" ${S}/>`,
  candado: `<path d="M-44 -10 V-44 A44 44 0 0 1 44 -44 V-10" ${S} fill="none" stroke-width="14"/><rect x="-70" y="-14" width="140" height="104" rx="16" fill="${C.amarillo}" ${S}/><circle cy="30" r="12" fill="${T}"/>`,
  megafono: `<path d="M-80 -24 H-30 L60 -80 V80 L-30 24 H-80 Z" fill="${C.coral}" ${S}/><path d="M-60 24 L-46 80 H-20 L-30 24" fill="${GRIS}" ${S}/><path d="M80 -30 Q100 0 80 30" ${S} fill="none"/>`,
  alerta: `<path d="M0 -92 L96 76 H-96 Z" fill="${C.amarillo}" ${S}/><rect x="-9" y="-36" width="18" height="70" rx="9" fill="${T}"/><circle cy="54" r="11" fill="${T}"/>`,
  bandera: `<path d="M-60 95 V-95" ${S}/><path d="M-60 -90 Q0 -110 40 -86 Q80 -66 90 -80 V10 Q60 26 20 4 Q-20 -18 -60 -4 Z" fill="${C.coral}" ${S}/>`,
  trofeo: `<path d="M-60 -86 H60 V-20 A60 60 0 0 1 -60 -20 Z" fill="${C.amarillo}" ${S}/><path d="M-60 -70 Q-100 -70 -96 -30 Q-90 0 -54 -6 M60 -70 Q100 -70 96 -30 Q90 0 54 -6" ${S} fill="none"/><rect x="-12" y="38" width="24" height="30" fill="${C.amarillo}" ${S}/><rect x="-50" y="66" width="100" height="26" rx="6" fill="${MADERA}" ${S}/>`,
  estrella: `<path d="M0 -92 L26 -30 L92 -26 L42 18 L58 84 L0 48 L-58 84 L-42 18 L-92 -26 L-26 -30 Z" fill="${C.amarillo}" ${S}/>`,
  corazon: `<path d="M0 84 Q-100 10 -90 -40 Q-80 -90 -30 -86 Q-6 -84 0 -56 Q6 -84 30 -86 Q80 -90 90 -40 Q100 10 0 84 Z" fill="${C.coral}" ${S}/>`,
  check: `<circle r="80" fill="#2DB36F"/><path d="M-36 2 L-8 30 L40 -28" fill="none" stroke="${C.blanco}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`,
  cruz: `<circle r="80" fill="${C.rojo}"/><path d="M-34 -34 L34 34 M34 -34 L-34 34" stroke="${C.blanco}" stroke-width="18" stroke-linecap="round"/>`,
  lupa: `<circle cx="-16" cy="-16" r="60" fill="${AZUL2}" ${S} stroke-width="12"/><path d="M28 28 L90 90" stroke="${T}" stroke-width="24" stroke-linecap="round"/>`,
  idea: `<circle r="62" fill="${C.amarillo}" ${S}/>${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((g) => `<path d="M0 -76 V-98" stroke="${C.amarillo}" stroke-width="10" stroke-linecap="round" transform="rotate(${g})"/>`).join("")}<text y="24" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="70" fill="${T}">!</text>`,
  mapa: `<path d="M-100 -70 L-34 -90 L34 -70 L100 -90 V70 L34 90 L-34 70 L-100 90 Z" fill="${C.crema}" ${S}/><path d="M-34 -90 V70 M34 -70 V90" stroke="${T}" stroke-width="4"/><path d="M-70 30 Q-20 -40 60 -20" stroke="${C.coral}" stroke-width="8" stroke-dasharray="14 10" fill="none"/>`,
  pregunta: `<circle r="80" fill="${AZUL}"/><text y="34" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="110" fill="${C.blanco}">?</text>`,
  // --- tanda 1 (diciembre 2026) ---
  tejado: `<path d="M-110 10 L0 -80 L110 10 Z" fill="${C.ladrillo}" ${S}/><path d="M-72 -22 H72 M-38 -50 H38" stroke="${C.ladrilloOsc}" stroke-width="7" stroke-linecap="round"/><rect x="-84" y="10" width="168" height="78" fill="${C.crema}" ${S}/><rect x="-18" y="38" width="36" height="50" fill="${MADERA}" ${S}/>`,
  chimenea: `<rect x="-40" y="-20" width="80" height="110" fill="${C.ladrillo}" ${S}/><path d="M-40 16 H40 M-40 52 H40 M0 -20 V16 M-20 16 V52 M20 16 V52 M0 52 V90" stroke="${C.ladrilloOsc}" stroke-width="5"/><rect x="-52" y="-34" width="104" height="22" rx="6" fill="${C.ladrilloOsc}" ${S}/><circle cx="-6" cy="-62" r="18" fill="${GRIS}"/><circle cx="20" cy="-86" r="22" fill="${GRIS}"/><circle cx="52" cy="-104" r="16" fill="${GRIS}"/>`,
  teja: `<path d="M-100 40 Q0 -70 100 40 L74 60 Q0 -30 -74 60 Z" fill="${C.ladrillo}" ${S}/><path d="M-50 4 Q0 -36 50 4" fill="none" stroke="${C.ladrilloOsc}" stroke-width="6" stroke-linecap="round"/>`,
  ayuntamiento: `<path d="M-100 -30 L0 -80 L100 -30 Z" fill="${C.crema}" ${S}/><rect x="-96" y="-30" width="192" height="18" fill="${C.crema}" ${S}/>${[-70, -24, 24, 70].map((x) => `<rect x="${x - 12}" y="-12" width="24" height="76" fill="${C.blanco}" ${S}/>`).join("")}<rect x="-110" y="64" width="220" height="22" rx="4" fill="${C.crema}" ${S}/><path d="M0 -80 V-118" ${S}/><path d="M0 -118 H34 L26 -108 L34 -98 H0" fill="${C.coral}" ${S}/>`,
  porcentaje: `<circle r="82" fill="${C.coral}" ${S}/><circle cx="-30" cy="-30" r="18" fill="none" stroke="${C.blanco}" stroke-width="12"/><circle cx="30" cy="30" r="18" fill="none" stroke="${C.blanco}" stroke-width="12"/><path d="M38 -44 L-38 44" stroke="${C.blanco}" stroke-width="14" stroke-linecap="round"/>`,
  andamio: `${[-80, 0, 80].map((x) => `<rect x="${x - 7}" y="-90" width="14" height="180" fill="${GRIS}" ${S}/>`).join("")}${[-40, 40].map((y) => `<rect x="-96" y="${y - 10}" width="192" height="20" rx="4" fill="${MADERA}" ${S}/>`).join("")}<path d="M-80 -40 L0 40 M0 -40 L80 40" stroke="${GRIS}" stroke-width="8" stroke-linecap="round"/>`,
  casarural: `<path d="M-110 -6 L0 -84 L110 -6 Z" fill="${C.ladrilloOsc}" ${S}/><rect x="-90" y="-6" width="180" height="96" fill="#D9CBB2" ${S}/>${[[-62, 14], [-30, 40], [44, 20], [64, 60], [-66, 66]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="10" fill="#BFAE90"/>`).join("")}<rect x="-16" y="30" width="40" height="60" rx="18" fill="${MADERA}" ${S}/>`,
  arbol: `<rect x="-14" y="10" width="28" height="80" rx="6" fill="${MADERA}" ${S}/><circle cx="0" cy="-34" r="62" fill="${VERDE2}" ${S}/><circle cx="-44" cy="0" r="38" fill="${VERDE2}" ${S}/><circle cx="44" cy="0" r="38" fill="${VERDE2}" ${S}/>`,
  ducha: `<path d="M-60 -90 V-50 Q-60 -70 -20 -70 H20" fill="none" ${S}/><path d="M0 -70 H60 L76 -40 H-16 Z" fill="${GRIS}" ${S}/>${[[-4, -10], [30, -10], [64, -10], [10, 30], [46, 30], [26, 70], [62, 66]].map(([x, y]) => `<path d="M${x} ${y} q-15 24 0 34 q15 -10 0 -34 Z" fill="${AZUL}" stroke="${T}" stroke-width="4"/>`).join("")}`,
  termostato: `<rect x="-74" y="-74" width="148" height="148" rx="30" fill="${C.blanco}" ${S}/><circle r="50" fill="${AZUL2}" ${S}/><text y="18" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="50" fill="${T}">21°</text>`,
  persiana: `<rect x="-80" y="-86" width="160" height="172" rx="10" fill="${C.blanco}" ${S}/>${[-62, -36, -10, 16].map((y) => `<rect x="-66" y="${y}" width="132" height="20" rx="4" fill="${C.crema}" stroke="${T}" stroke-width="4"/>`).join("")}<rect x="-66" y="42" width="132" height="34" fill="${AZUL2}" stroke="${T}" stroke-width="4"/>`,
  contador: `<rect x="-70" y="-86" width="140" height="172" rx="16" fill="${C.crema}" ${S}/><rect x="-50" y="-60" width="100" height="40" rx="6" fill="${T}"/><text y="-30" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="30" fill="${C.amarillo}">0425</text><circle cy="30" r="30" fill="${C.blanco}" ${S}/><path d="M0 30 L18 12" stroke="${C.coral}" stroke-width="7" stroke-linecap="round"/>`,
  baston: `<path d="M10 90 V-50 Q10 -90 -26 -90 Q-60 -90 -60 -56" fill="none" stroke="${MADERA}" stroke-width="22" stroke-linecap="round"/><rect x="-2" y="80" width="24" height="16" rx="6" fill="${T}"/>`,
  cinta: `<circle r="66" fill="${C.amarillo}" ${S}/><circle r="22" fill="${GRIS}" ${S}/><path d="M50 40 H120 V70 H40" fill="${C.amarillo}" ${S}/>${[62, 80, 98].map((x) => `<path d="M${x} 40 V54" stroke="${T}" stroke-width="5"/>`).join("")}`,
  herramientas: `<path d="M-50 -40 V-64 H50 V-40" fill="none" ${S}/><rect x="-96" y="-40" width="192" height="110" rx="14" fill="${C.rojo}" ${S}/><rect x="-96" y="-4" width="192" height="16" fill="${C.ladrilloOsc}"/><rect x="-18" y="-10" width="36" height="28" rx="6" fill="${GRIS}" ${S}/>`,
  plano: `<rect x="-90" y="-70" width="180" height="140" rx="8" fill="${AZUL}" ${S}/><path d="M-60 40 V-40 H10 V0 H60 V40 Z" fill="none" stroke="${C.blanco}" stroke-width="6" stroke-linejoin="round"/><path d="M-60 0 H10" stroke="${C.blanco}" stroke-width="5" stroke-dasharray="10 8"/><path d="M-30 40 V22" stroke="${C.blanco}" stroke-width="6"/>`,
};

// ---------- temas: qué dibujos van juntos y cuándo encajan ----------
export const TEMAS = {
  obra: { re: /obra|reform|albañil|constru|empresa|presupuest|instalador/i, i: ["casco", "martillo", "ladrillos", "llave", "taladro", "nivel", "carretilla", "grua", "cinta", "herramientas", "plano"] },
  pintura: { re: /pint|fachada|interior|acabado|baño|cocina|reforma/i, i: ["rodillo", "brocha", "cubo", "azulejos", "casa", "nivel"] },
  energia: { re: /placa|solar|autoconsumo|luz|electric|energ|enchuf|bateri|renovable/i, i: ["sol", "placa", "bombilla", "enchufe", "rayo", "bateria", "molino", "contador"] },
  clima: { re: /aisla|calefac|aerotermia|frío|frio|calor|térmic|termic|caldera|ventan/i, i: ["termometro", "radiador", "copo", "llama", "ventana", "casa", "termostato", "persiana"] },
  agua: { re: /agua|baño|ducha|humedad|gotera|fontaner|grifo/i, i: ["grifo", "gota", "banera", "azulejos", "llave"] },
  papeles: { re: /document|papel|solicit|requisit|formular|bases|certificad|registr|firma|sede|trámite|tramite/i, i: ["documento", "sello", "boli", "carpeta", "sobre", "clip", "plano"] },
  dinero: { re: /€|euro|dinero|pag|cobr|factura|ayuda|subvenci|deduc|ahorr|importe|presupuest/i, i: ["billete", "moneda", "tarjeta", "calculadora", "hucha", "documento"] },
  tiempo: { re: /plazo|cierra|días|dias|fecha|tarde|espera|antes|después|despues|tiempo|meses|año/i, i: ["reloj", "arena", "calendario", "campana", "alerta"] },
  casa: { re: /casa|vivienda|piso|hogar|edificio|comunidad|vecin|propietari|alquil/i, i: ["casa", "edificio", "llavecasa", "puerta", "pin", "ventana", "persiana", "tejado"] },
  accesibilidad: { re: /accesib|ascensor|mayores|silla|rampa|escalera|movilidad|discapac/i, i: ["silla", "escalera", "ascensor", "casa", "check", "baston"] },
  digital: { re: /web|internet|online|móvil|movil|cl@ve|clave|certificado digital|app|ordenador|telegram/i, i: ["movil", "portatil", "candado", "documento", "check"] },
  aviso: { re: /ojo|cuidado|error|fallo|nunca|no hagas|pierdes|deneg|rechaz|atenci/i, i: ["alerta", "megafono", "campana", "cruz", "bandera"] },
  exito: { re: /consegu|aprob|concedid|bien|perfecto|listo|lo tienes|cobras|enhorabuena/i, i: ["trofeo", "estrella", "check", "corazon", "moneda"] },
  buscar: { re: /busca|encontr|enter|sabías|sabias|mira|dónde|donde|zona|municip|pueblo|ayuntamiento/i, i: ["lupa", "mapa", "pin", "idea", "pregunta"] },
  tejado: { re: /tejad|cubierta|teja|gotera|chimenea|desv[áa]n|buhardilla/i, i: ["tejado", "teja", "chimenea", "gota", "andamio", "casco"] },
  impuestos: { re: /\bibi\b|icio|impuesto|tasa|bonific|hacienda|renta|irpf|ayuntamiento/i, i: ["ayuntamiento", "porcentaje", "documento", "calculadora", "moneda", "sello"] },
  bano: { re: /baño|ducha|bañera|aseo/i, i: ["ducha", "banera", "azulejos", "grifo", "gota", "silla"] },
  pueblo: { re: /pueblo|rural|campo|aldea|mas[íi]a|vac[íi]a/i, i: ["casarural", "arbol", "mapa", "pin", "llavecasa", "sol"] },
};

// ---------- coreografías ----------
const dib = (gid, nombre, x, y, s = 1, extra = "") => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${gid}" ${extra}>${I[nombre]}</g></g>`;
const oculto = 'style="visibility:hidden"';
const ver = (sel, t) => `tl.set("${sel}",{visibility:"visible"},${r3(t)});`;
const elegir = (lista, n, giro) => { const r = [...lista.slice(giro % lista.length), ...lista.slice(0, giro % lista.length)]; return r.filter((_, k) => k % 2 === 0).concat(r.filter((_, k) => k % 2)).slice(0, Math.min(n, lista.length)); };
const girar = (sel, desde, hasta, dur, t, ease = "none") => `tl.fromTo("${sel}",{attr:{transform:"rotate(${desde})"}},{attr:{transform:"rotate(${hasta})"},duration:${r3(dur)},ease:"${ease}"},${r3(t)});`;
const suelo = `<rect x="60" y="560" width="780" height="14" rx="7" fill="${C.crema}"/>`;

const COREO = {
  // Los dibujos caen del cielo y rebotan en el suelo, uno tras otro
  caen: ({ id, a, d, t, ic }) => {
    const xs = [170, 360, 550, 740].slice(0, ic.length);
    return { svg: suelo + ic.map((n, k) => dib(`${id}-${k}`, n, xs[k], 460, 0.95, oculto)).join(""),
      tl: ic.flatMap((n, k) => [ver(`#${id}-${k}`, t + k * 0.22), `tl.fromTo("#${id}-${k}",{y:-620},{y:0,duration:0.55,ease:"bounce.out"},${r3(t + k * 0.22)});`])
        .concat(`tl.to("#${id}-0",{scale:1.12,transformOrigin:"50% 100%",duration:0.3,yoyo:true,repeat:${Math.max(1, Math.floor(d / 0.6))}},${r3(t + ic.length * 0.22 + 0.5)});`),
      sfx: ic.map((_, k) => ["pop", r3(t + k * 0.22 + 0.3)]) };
  },
  // Un dibujo grande en el centro y los demás girando a su alrededor
  orbita: ({ id, a, d, t, ic }) => {
    const [c, ...r] = ic;
    const sat = r.map((n, k) => { const g = (k / r.length) * Math.PI * 2; return `<g transform="translate(${r3(Math.cos(g) * 250)} ${r3(Math.sin(g) * 210)}) scale(0.7)"><g id="${id}-s${k}" transform="rotate(0)">${I[n]}</g></g>`; }).join("");
    const dur = Math.max(2, d);
    return { svg: `<g transform="translate(450 310)"><g id="${id}-orb" transform="rotate(0)">${sat}</g></g>${dib(`${id}-c`, c, 450, 310, 1.25)}`,
      tl: [pop(`#${id}-c`, a + 0.05), `tl.fromTo("#${id}-orb",{opacity:0},{opacity:1,duration:0.2},${r3(a + 0.1)});`, girar(`#${id}-orb`, 0, 300, dur, a + 0.1),
        ...r.map((_, k) => girar(`#${id}-s${k}`, 0, -300, dur, a + 0.1)),
        `tl.to("#${id}-c",{scale:1.1,transformOrigin:"50% 50%",duration:0.25,yoyo:true,repeat:1},${r3(t)});`],
      sfx: [["whoosh", r3(a + 0.1)], ["ding", r3(t + 0.1)]] };
  },
  // Cinta transportadora: los dibujos pasan de izquierda a derecha y les cae un sello de «hecho»
  cinta: ({ id, a, d, t, ic }) => {
    const belt = `<rect x="30" y="470" width="840" height="46" rx="23" fill="${T}"/>${Array.from({ length: 9 }, (_, k) => `<circle cx="${80 + k * 92}" cy="493" r="14" fill="${GRIS}"/>`).join("")}`;
    const xs = ic.map((_, k) => 450 + (k - (ic.length - 1) / 2) * 215);
    const piezas = ic.map((n, k) => dib(`${id}-${k}`, n, xs[k], 375, 0.95, oculto)).join("");
    const paso = Math.max(0.3, Math.min(0.6, (t - a) / (ic.length + 0.5)));
    return { svg: belt + piezas + `<g transform="translate(780 150) scale(0.8)"><g id="${id}-ok" ${oculto}>${I.check}</g></g>`,
      tl: ic.flatMap((_, k) => [ver(`#${id}-${k}`, a + k * paso), `tl.fromTo("#${id}-${k}",{x:${r3(-200 - xs[k])}},{x:0,duration:${r3(paso * 1.6)},ease:"power2.out"},${r3(a + k * paso)});`])
        .concat([ver(`#${id}-ok`, t), pop(`#${id}-ok`, t), `tl.to("#${id}-${ic.length - 1}",{y:-30,duration:0.2,yoyo:true,repeat:3},${r3(t)});`]),
      sfx: [["whoosh", r3(a + 0.1)], ["ding", r3(t + 0.1)]] };
  },
  // Rejilla de fichas que se dan la vuelta una a una
  fichas: ({ id, a, d, t, ic }) => {
    const pos = ic.length <= 4 ? [[250, 180], [650, 180], [250, 450], [650, 450]] : [[190, 180], [450, 180], [710, 180], [190, 450], [450, 450], [710, 450]];
    const piezas = ic.map((n, k) => `<g transform="translate(${pos[k][0]} ${pos[k][1]})"><g id="${id}-${k}" ${oculto}><rect x="-112" y="-112" width="224" height="224" rx="34" fill="${[C.blanco, C.crema, AZUL2, "#FFE3A8"][k % 4]}" ${S}/><g transform="scale(0.85)">${I[n]}</g></g></g>`).join("");
    return { svg: piezas,
      tl: ic.flatMap((_, k) => [ver(`#${id}-${k}`, a + 0.1 + k * 0.18), `tl.fromTo("#${id}-${k}",{scaleX:0},{scaleX:1,transformOrigin:"50% 50%",duration:0.3,ease:"power2.out"},${r3(a + 0.1 + k * 0.18)});`])
        .concat(`tl.to("#${id}-0",{scale:1.12,transformOrigin:"50% 50%",duration:0.22,yoyo:true,repeat:3},${r3(t)});`),
      sfx: ic.map((_, k) => ["pop", r3(a + 0.15 + k * 0.18)]) };
  },
  // Antes (tachado) → flecha → después (con visto bueno)
  cambio: ({ id, a, d, t, ic }) => {
    const [x1, x2] = [ic[0], ic[1] || ic[0]];
    return { svg: `${dib(`${id}-a`, x1, 200, 300, 1)}<g transform="translate(200 300)"><g id="${id}-x" ${oculto}><g transform="scale(0.5)">${I.cruz}</g></g></g>
      <g transform="translate(450 300)"><g id="${id}-f" ${oculto}><path d="M-70 0 H50 M20 -36 L60 0 L20 36" stroke="${T}" stroke-width="18" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>
      ${dib(`${id}-b`, x2, 700, 300, 1.1, oculto)}<g transform="translate(790 190)"><g id="${id}-ok" ${oculto}><g transform="scale(0.5)">${I.check}</g></g></g>`,
      tl: [pop(`#${id}-a`, a + 0.05), ver(`#${id}-x`, a + 0.5), pop(`#${id}-x`, a + 0.5), ver(`#${id}-f`, t - 0.2),
        `tl.fromTo("#${id}-f",{x:-60},{x:0,duration:0.35,ease:"power3.out"},${r3(t - 0.2)});`, ver(`#${id}-b`, t), pop(`#${id}-b`, t), ver(`#${id}-ok`, t + 0.35), pop(`#${id}-ok`, t + 0.35)],
      sfx: [["pop", r3(a + 0.5)], ["whoosh", r3(t - 0.2)], ["ding", r3(t + 0.4)]] };
  },
  // Una caja se abre y los dibujos saltan en abanico
  caja: ({ id, a, d, t, ic }) => {
    const box = `<g transform="translate(450 470)"><path d="M-150 -60 H150 V90 H-150 Z" fill="${MADERA}" ${S}/><g id="${id}-tapa"><path d="M-160 -60 H160 L150 -96 H-150 Z" fill="#B57A3E" ${S}/></g></g>`;
    const xs = ic.map((_, k) => 450 + (k - (ic.length - 1) / 2) * 190);
    return { svg: ic.map((n, k) => dib(`${id}-${k}`, n, xs[k], 230 - (k % 2) * 40, 0.8, oculto)).join("") + box,
      tl: [`tl.fromTo("#${id}-tapa",{rotation:0},{rotation:-35,transformOrigin:"0% 100%",duration:0.35,ease:"back.out(2)"},${r3(t - 0.1)});`,
        ...ic.flatMap((_, k) => [ver(`#${id}-${k}`, t + k * 0.12), `tl.fromTo("#${id}-${k}",{x:${r3(450 - xs[k])},y:260,scale:0.2},{x:0,y:0,scale:1,duration:0.5,ease:"back.out(1.6)"},${r3(t + k * 0.12)});`])],
      sfx: [["golpe", r3(t - 0.05)], ["pop", r3(t + 0.2)]] };
  },
  // Camino con paradas: un marcador va recorriendo y en cada parada aparece un dibujo
  camino: ({ id, a, d, t, ic }) => {
    const pts = ic.map((_, k) => [130 + k * (640 / Math.max(1, ic.length - 1)), k % 2 ? 500 : 340]);
    const ruta = `M${pts.map((p) => p.join(" ")).join(" L")}`;
    const paso = Math.max(0.35, (d - 0.6) / ic.length);
    return { svg: `<path d="${ruta}" stroke="${C.crema}" stroke-width="16" stroke-dasharray="26 18" fill="none" stroke-linecap="round"/>` +
      ic.map((n, k) => `<g transform="translate(${pts[k][0]} ${pts[k][1] - 140})"><g id="${id}-${k}" ${oculto}><g transform="scale(0.85)">${I[n]}</g></g></g><circle cx="${pts[k][0]}" cy="${pts[k][1]}" r="20" fill="${C.amarillo}" ${S}/>`).join("") +
      `<g transform="translate(${pts[0][0]} ${pts[0][1]})"><g id="${id}-m"><g transform="scale(0.4) translate(0 -100)">${I.pin}</g></g></g>`,
      tl: ic.flatMap((_, k) => [k ? `tl.to("#${id}-m",{x:${r3(pts[k][0] - pts[0][0])},y:${r3(pts[k][1] - pts[0][1])},duration:${r3(paso * 0.6)},ease:"power2.inOut"},${r3(a + 0.1 + k * paso - paso * 0.6)});` : "",
        ver(`#${id}-${k}`, a + 0.1 + k * paso), pop(`#${id}-${k}`, a + 0.1 + k * paso)]).filter(Boolean),
      sfx: ic.map((_, k) => ["pop", r3(a + 0.15 + k * paso)]) };
  },
  // Balanza: lo que pagas contra lo que te devuelven, y se inclina
  balanza: ({ id, a, d, t, ic }) => {
    const [izq, der] = [ic[0], ic[1] || "moneda"];
    return { svg: `<path d="M450 560 V170 M380 560 H520" ${S} fill="none" stroke-width="12"/><g transform="translate(450 170)"><g id="${id}-b" transform="rotate(-14)">
      <path d="M-280 0 H280" stroke="${T}" stroke-width="14" stroke-linecap="round"/>
      <g transform="translate(-260 0)"><path d="M0 0 L-70 140 H70 Z M0 0" fill="none" stroke="${T}" stroke-width="4"/><path d="M-90 140 H90 Q80 175 0 175 Q-80 175 -90 140 Z" fill="${C.crema}" ${S}/><g transform="translate(0 60) scale(0.75)">${I[izq]}</g></g>
      <g transform="translate(260 0)"><path d="M0 0 L-70 140 H70 Z" fill="none" stroke="${T}" stroke-width="4"/><path d="M-90 140 H90 Q80 175 0 175 Q-80 175 -90 140 Z" fill="${C.crema}" ${S}/><g id="${id}-d" ${oculto}><g transform="translate(0 60) scale(0.75)">${I[der]}</g></g></g>
      </g></g><circle cx="450" cy="170" r="20" fill="${C.amarillo}" ${S}/>`,
      tl: [ver(`#${id}-d`, t), pop(`#${id}-d`, t), girar(`#${id}-b`, -14, 12, 0.7, t + 0.2, "elastic.out(1,0.5)")],
      sfx: [["pop", r3(t)], ["golpe", r3(t + 0.25)]] };
  },
  // Foco: rayos girando detrás de un dibujo grande y destellos alrededor
  foco: ({ id, a, d, t, ic }) => {
    const rayos = Array.from({ length: 12 }, (_, k) => `<path d="M0 0 L${r3(Math.cos((k / 12) * 6.283) * 380)} ${r3(Math.sin((k / 12) * 6.283) * 380)} L${r3(Math.cos(((k + 0.45) / 12) * 6.283) * 380)} ${r3(Math.sin(((k + 0.45) / 12) * 6.283) * 380)} Z" fill="${k % 2 ? C.amarillo : "#FFE3A8"}"/>`).join("");
    const chispas = ic.slice(1, 4).map((n, k) => dib(`${id}-s${k}`, n, [150, 760, 740][k], [150, 140, 500][k], 0.6, oculto)).join("");
    return { svg: `<g transform="translate(450 320)"><g id="${id}-r" transform="rotate(0)">${rayos}</g></g>${chispas}${dib(`${id}-c`, ic[0], 450, 320, 1.35)}`,
      tl: [`tl.fromTo("#${id}-r",{opacity:0},{opacity:1,duration:0.25},${r3(a)});`, girar(`#${id}-r`, 0, 90, Math.max(1.5, d), a), pop(`#${id}-c`, a + 0.1),
        ...ic.slice(1, 4).flatMap((_, k) => [ver(`#${id}-s${k}`, t + k * 0.15), pop(`#${id}-s${k}`, t + k * 0.15)])],
      sfx: [["ding", r3(a + 0.2)], ["pop", r3(t)]] };
  },
  // Burbujas que suben con un dibujo dentro cada una
  burbujas: ({ id, a, d, t, ic }) => {
    const xs = [160, 340, 560, 740, 450];
    return { svg: ic.map((n, k) => `<g transform="translate(${xs[k % 5]} 330)"><g id="${id}-${k}" ${oculto}><circle r="110" fill="${[AZUL2, "#FFE3A8", C.crema, "#D6F5E3"][k % 4]}" ${S}/><g transform="scale(0.62)">${I[n]}</g></g></g>`).join(""),
      tl: ic.flatMap((_, k) => [ver(`#${id}-${k}`, a + k * 0.2), `tl.fromTo("#${id}-${k}",{y:520,scale:0.6},{y:${(k % 2 ? 80 : -60)},scale:1,duration:0.7,ease:"power3.out"},${r3(a + k * 0.2)});`,
        `tl.to("#${id}-${k}",{y:"-=30",duration:0.8,ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(d / 0.8))}},${r3(a + k * 0.2 + 0.7)});`]),
      sfx: ic.map((_, k) => ["pop", r3(a + 0.3 + k * 0.2)]) };
  },
  // Torre: los dibujos se apilan uno encima de otro
  torre: ({ id, a, d, t, ic }) => {
    const n = ic.length, alto = 520 / n;
    return { svg: suelo + ic.map((nm, k) => `<g transform="translate(${450 + (k % 2 ? 30 : -30)} ${560 - alto * (k + 0.5)})"><g id="${id}-${k}" ${oculto}><g transform="scale(${r3(Math.min(0.75, alto / 200))})">${I[nm]}</g></g></g>`).join(""),
      tl: ic.flatMap((_, k) => [ver(`#${id}-${k}`, a + 0.1 + k * 0.25), `tl.fromTo("#${id}-${k}",{y:-700},{y:0,duration:0.4,ease:"power4.in"},${r3(a + 0.1 + k * 0.25)});`,
        `tl.fromTo("#${id}-${k}",{scaleY:0.8},{scaleY:1,transformOrigin:"50% 100%",duration:0.2},${r3(a + 0.5 + k * 0.25)});`]),
      sfx: ic.map((_, k) => ["golpe", r3(a + 0.5 + k * 0.25)]) };
  },
  // Desfile: entran grandes por un lado y se quedan en fila abajo
  fila: ({ id, a, d, t, ic }) => {
    const xs = ic.map((_, k) => 450 + (k - (ic.length - 1) / 2) * 200);
    return { svg: ic.map((n, k) => dib(`${id}-${k}`, n, xs[k], 380, 0.8, oculto)).join(""),
      tl: ic.flatMap((_, k) => [ver(`#${id}-${k}`, a + 0.05 + k * 0.3), `tl.fromTo("#${id}-${k}",{x:${r3(450 - xs[k])},y:-80,scale:2.2},{x:0,y:0,scale:1,duration:0.45,ease:"expo.out"},${r3(a + 0.05 + k * 0.3)});`])
        .concat(`tl.to("#${id}-${ic.length - 1}",{rotation:8,transformOrigin:"50% 50%",duration:0.15,yoyo:true,repeat:5},${r3(t)});`),
      sfx: ic.map((_, k) => ["whoosh", r3(a + k * 0.3)]) };
  },
  // Lluvia: muchos dibujos pequeños caen como confeti y uno grande se queda en el centro
  lluvia: ({ id, a, d, t, ic }) => {
    const gotas = Array.from({ length: 14 }, (_, k) => dib(`${id}-g${k}`, ic[k % ic.length], 60 + ((k * 137) % 780), -120, 0.32)).join("");
    return { svg: gotas + dib(`${id}-c`, ic[0], 450, 330, 1.25, oculto),
      tl: Array.from({ length: 14 }, (_, k) => `tl.fromTo("#${id}-g${k}",{y:0,rotation:0},{y:900,rotation:${k % 2 ? 200 : -200},transformOrigin:"50% 50%",duration:${r3(1.2 + (k % 4) * 0.25)},ease:"none",repeat:${Math.max(0, Math.floor(d / 1.4))}},${r3(a + (k % 7) * 0.12)});`)
        .concat([ver(`#${id}-c`, t), pop(`#${id}-c`, t)]),
      sfx: [["ding", r3(t + 0.1)]] };
  },
};

// ---------- todas las combinaciones ----------
export const GEN = {};
for (const [tema, { i }] of Object.entries(TEMAS)) {
  for (const [cn, fn] of Object.entries(COREO)) {
    const nombre = `gen-${tema}-${cn}`;
    const giro = [...nombre].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const cuantos = { orbita: 5, cinta: 4, fichas: i.length >= 6 ? 6 : 4, cambio: 2, caja: 3, camino: 4, balanza: 2, foco: 4, burbujas: 4, torre: 4, fila: 3, lluvia: 3, caen: 4 }[cn] || 4;
    const ic = elegir(i, cuantos, giro % i.length);
    GEN[nombre] = ({ id, a, d, en }) => {
      const r = fn({ id, a, d, ic, t: en(TEMAS[tema].re, 0.35) });
      return { ...r, svg: `<g transform="translate(450 300) scale(1.12) translate(-450 -300)">${r.svg}</g>` };  // que se vea grande
    };
  }
}
// Escenas que encajan con un texto: las de los temas que aparecen en él
export function generadasPara(texto) {
  return Object.entries(TEMAS).filter(([, v]) => v.re.test(texto)).flatMap(([tema]) => Object.keys(COREO).map((c) => `gen-${tema}-${c}`));
}
export const COREOGRAFIAS = Object.keys(COREO);
