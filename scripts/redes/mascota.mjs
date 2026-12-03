// Mascota de Obrayuda: una casita con casco de obra que reacciona a lo que se cuenta.
// mascota(id, pose) -> SVG (lienzo 0..300 x 0..360, pies en y=350). Poses: saluda, senala, sorpresa, celebra, piensa, triste.
const C = { verde: "#0D7A63", amarillo: "#FFC23D", casco: "#F2B21F", coral: "#FF6B4A", crema: "#FFF4E0", tinta: "#11302A", blanco: "#FFFFFF", mejilla: "#FF9C8A", ladrillo: "#E07A4F" };

const BRAZOS = {
  // [izquierdo, derecho] como trazos desde los hombros (60,215) y (240,215)
  saluda: ["M62 220 Q30 250 40 290", "M238 215 Q280 180 270 130"],
  senala: ["M62 220 Q30 250 40 290", "M238 222 Q290 225 320 205"],
  sorpresa: ["M62 215 Q20 190 25 150", "M238 215 Q280 190 275 150"],
  celebra: ["M62 212 Q30 160 40 110", "M238 212 Q270 160 260 110"],
  piensa: ["M62 220 Q30 250 40 290", "M238 236 Q262 290 194 276"],
  triste: ["M62 225 Q45 270 55 305", "M238 225 Q255 270 245 305"],
};
const MANO = { saluda: [[40, 290], [270, 130]], senala: [[40, 290], [320, 205]], sorpresa: [[25, 150], [275, 150]], celebra: [[40, 110], [260, 110]], piensa: [[40, 290], [190, 276]], triste: [[55, 305], [245, 305]] };

const CARA = {
  saluda: { ojos: "abiertos", boca: `<path d="M128 262 Q150 284 172 262" fill="none" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`, cejas: "" },
  senala: { ojos: "abiertos", boca: `<path d="M130 262 Q150 278 170 262 Z" fill="${C.tinta}"/>`, cejas: `<path d="M108 202 L132 198 M168 198 L192 202" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round"/>` },
  sorpresa: { ojos: "grandes", boca: `<ellipse cx="150" cy="272" rx="14" ry="18" fill="${C.tinta}"/>`, cejas: `<path d="M106 196 Q120 188 134 194 M166 194 Q180 188 194 196" fill="none" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round"/>` },
  celebra: { ojos: "felices", boca: `<path d="M124 258 Q150 296 176 258 Z" fill="${C.tinta}"/><path d="M138 276 Q150 286 162 276" fill="none" stroke="${C.coral}" stroke-width="6" stroke-linecap="round"/>`, cejas: "" },
  piensa: { ojos: "arriba", boca: `<path d="M134 268 L166 262" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`, cejas: `<path d="M106 200 L132 196 M168 194 L194 190" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round"/>` },
  triste: { ojos: "abiertos", boca: `<path d="M130 272 Q150 256 170 272" fill="none" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`, cejas: `<path d="M106 204 L132 194 M168 194 L194 204" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round"/>` },
};

function ojos(id, tipo) {
  if (tipo === "felices") return `<path d="M108 226 Q122 210 136 226 M164 226 Q178 210 192 226" fill="none" stroke="${C.tinta}" stroke-width="8" stroke-linecap="round"/>`;
  const r = tipo === "grandes" ? 22 : 18, dy = tipo === "arriba" ? -7 : 0, dx = tipo === "arriba" ? 5 : 0;
  return `<g id="${id}-ojos">
    <ellipse cx="122" cy="222" rx="${r}" ry="${r + 3}" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/>
    <ellipse cx="178" cy="222" rx="${r}" ry="${r + 3}" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/>
    <circle cx="${125 + dx}" cy="${225 + dy}" r="9" fill="${C.tinta}"/><circle cx="${181 + dx}" cy="${225 + dy}" r="9" fill="${C.tinta}"/>
    <circle cx="${128 + dx}" cy="${221 + dy}" r="3" fill="${C.blanco}"/><circle cx="${184 + dx}" cy="${221 + dy}" r="3" fill="${C.blanco}"/></g>`;
}

export function mascota(id, pose = "saluda") {
  const cara = CARA[pose] || CARA.saluda, [bi, bd] = BRAZOS[pose] || BRAZOS.saluda, [mi, md] = MANO[pose] || MANO.saluda;
  const mano = (x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="${C.crema}" stroke="${C.tinta}" stroke-width="6"/>`;
  return `<g id="${id}">
  <!-- piernas -->
  <path d="M115 318 V340 M185 318 V340" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/>
  <ellipse cx="108" cy="346" rx="22" ry="11" fill="${C.tinta}"/><ellipse cx="192" cy="346" rx="22" ry="11" fill="${C.tinta}"/>
  <!-- brazos (detrás del cuerpo) -->
  <g id="${id}-bi"><path d="${bi}" fill="none" stroke="${C.tinta}" stroke-width="11" stroke-linecap="round"/>${mano(...mi)}</g>
  ${pose === "piensa" ? "" : `<g id="${id}-bd"><path d="${bd}" fill="none" stroke="${C.tinta}" stroke-width="11" stroke-linecap="round"/>${mano(...md)}</g>`}
  <!-- cuerpo: casa -->
  <rect x="60" y="160" width="180" height="165" rx="26" fill="${C.crema}" stroke="${C.tinta}" stroke-width="7"/>
  <rect x="72" y="292" width="156" height="22" rx="8" fill="${C.ladrillo}" opacity="1"/>
  <path d="M90 300 H118 M134 300 H166 M182 300 H210" stroke="#B85B36" stroke-width="5" stroke-linecap="round"/>
  <!-- tejado -->
  <path d="M40 176 L150 78 L260 176 Q262 186 250 186 H50 Q38 186 40 176 Z" fill="${C.coral}" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"/>
  <!-- casco -->
  <g id="${id}-casco"><path d="M98 92 A52 46 0 0 1 202 92 Z" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/>
  <rect x="84" y="86" width="132" height="16" rx="8" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/>
  <rect x="142" y="46" width="16" height="40" rx="6" fill="${C.casco}"/></g>
  <!-- cara -->
  ${ojos(id, cara.ojos)}${cara.cejas}
  <ellipse cx="98" cy="258" rx="13" ry="8" fill="${C.mejilla}"/><ellipse cx="202" cy="258" rx="13" ry="8" fill="${C.mejilla}"/>
  ${cara.boca}
  ${pose === "piensa" ? `<g id="${id}-bd"><path d="${bd}" fill="none" stroke="${C.tinta}" stroke-width="11" stroke-linecap="round"/>${mano(...md)}</g>` : ""}
</g>`;
}

export const POSES = Object.keys(CARA);
