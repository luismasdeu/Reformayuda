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
  <g id="${id}-pi"><path d="M115 312 V340" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/><ellipse cx="108" cy="346" rx="22" ry="11" fill="${C.tinta}"/></g>
  <g id="${id}-pd"><path d="M185 312 V340" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/><ellipse cx="192" cy="346" rx="22" ry="11" fill="${C.tinta}"/></g>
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

// ---------- Obri en un reel ----------
// Elige el gesto de cada escena según lo que se cuenta
export function poseDe(s, i) {
  if (s.mascota) return s.mascota;
  const t = `${s.texto || ""} ${s.voz || ""}`;
  if (s.tipo === "cta") return "senala";
  if (s.marca === "mal" || s.visual === "denegada" || /perd|pierd|deneg|sin la ayuda|te quedas sin|rechaz/i.test(t)) return "triste";
  if (s.marca === "bien" || s.tipo === "cifra" || ["orden-bien", "hucha", "renta"].includes(s.visual) || /devuelv|ahorr|te dan|consigue/i.test(t)) return "celebra";
  if (s.tipo === "pregunta") return i === 0 ? "saluda" : "piensa";
  if (s.tipo === "golpe") return "sorpresa";
  return ["senala", "piensa"][i % 2];
}

// Adornos que acompañan a cada gesto (coordenadas del dibujo)
const ADORNO = {
  sorpresa: (id) => `<g transform="translate(290 40)"><g id="${id}"><circle r="34" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/><rect x="-6" y="-22" width="12" height="28" rx="6" fill="${C.tinta}"/><circle cy="15" r="6" fill="${C.tinta}"/></g></g>`,
  triste: (id) => `<g transform="translate(98 238)"><g id="${id}"><path d="M0 -16 Q12 4 0 12 Q-12 4 0 -16 Z" fill="#4FB3E8" stroke="${C.tinta}" stroke-width="3"/></g></g>`,
  celebra: (id) => `<g transform="translate(150 120)"><g id="${id}">${[[-120, -60, C.amarillo], [120, -70, C.coral], [-90, -120, "#43D17A"], [100, -130, C.amarillo], [0, -150, C.coral], [-150, 10, "#4FB3E8"], [150, 0, "#43D17A"]].map(([x, y, c], k) => `<g transform="translate(${x} ${y})"><rect id="${id}-${k}" x="-8" y="-14" width="16" height="28" rx="4" fill="${c}"/></g>`).join("")}</g></g>`,
  piensa: (id) => `<g transform="translate(285 50)"><g id="${id}"><circle cx="-38" cy="52" r="9" fill="${C.blanco}"/><circle cx="-20" cy="30" r="14" fill="${C.blanco}"/><circle r="36" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/><text y="18" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="52" fill="${C.verde}">?</text></g></g>`,
};

// Devuelve { html, tl } con Obri moviéndose durante todo el reel.
// escenas: [{ s, i, ini, d }], hueco(s): true si la escena deja libre la franja de abajo (puede pasear).
export function animarMascota(escenas, total, r3) {
  const poses = escenas.map((e) => poseDe(e.s, e.i));
  const usadas = [...new Set(poses)];
  const tl = [];
  const adornos = escenas.map((e, k) => ADORNO[poses[k]] ? ADORNO[poses[k]](`obri-a${k}`) : "").join("");
  const html = `<div id="obri" class="clip" data-start="0" data-duration="${total}" data-track-index="7" style="z-index:60"><div id="obri-x"><svg viewBox="0 20 340 345">
    <g id="obri-salto"><g id="obri-resp"><g id="obri-c">${usadas.map((p) => `<g id="obri-${p}" style="visibility:hidden">${mascota(`o-${p}`, p)}</g>`).join("")}${adornos}</g></g></g></svg></div></div>\n`;
  // Dónde se pone en cada escena (px hacia la derecha): con dibujo abajo se queda a la izquierda; si no, pasea
  const sitio = escenas.map((e, k) => {
    const s = e.s, abajo = s.tipo === "pregunta" || s.tipo === "golpe";
    if (abajo) return 0;
    if (s.tipo === "cta") return 400;
    return [260, 470, 120][k % 3];
  });
  // Entrada: sube desde abajo con un saltito
  tl.push(`tl.fromTo("#obri-salto",{y:420},{y:0,duration:0.55,ease:"back.out(1.6)"},0.3);`);
  // Respira y se balancea siempre (nunca está quieto)
  const ciclos = Math.max(1, Math.floor(total / 0.9));
  tl.push(`tl.fromTo("#obri-resp",{scaleY:1,scaleX:1,rotation:-2,svgOrigin:"150 350"},{scaleY:1.04,scaleX:0.98,rotation:2,svgOrigin:"150 350",duration:0.45,yoyo:true,repeat:${ciclos * 2 - 1},ease:"sine.inOut"},0);`);
  // Parpadeo cada ~2,6 s
  for (let t = 1.4; t < total - 0.3; t += 2.6) usadas.forEach((p) => { if (p !== "celebra") tl.push(`tl.fromTo("#o-${p}-ojos",{scaleY:1,svgOrigin:"150 222"},{scaleY:0.1,svgOrigin:"150 222",duration:0.07,yoyo:true,repeat:1,immediateRender:false},${r3(t)});`); });
  let x = 0;
  escenas.forEach((e, k) => {
    const t0 = r3(e.ini + (k ? 0.05 : 0)), p = poses[k];
    let llegada = k ? t0 + 0.32 : 0.9;
    if (k) {
      const nx = sitio[k];
      if (nx === x) {
        // Se queda en su sitio: da un brinco y aterriza con un pequeño aplastamiento
        tl.push(`tl.fromTo("#obri-salto",{y:0},{y:-70,duration:0.16,ease:"power2.out",immediateRender:false},${t0});`);
        tl.push(`tl.to("#obri-salto",{y:0,duration:0.16,ease:"power2.in"},${r3(t0 + 0.16)});`);
        tl.push(`tl.fromTo("#obri-c",{scaleY:0.88,scaleX:1.08,svgOrigin:"150 350"},{scaleY:1,scaleX:1,svgOrigin:"150 350",duration:0.35,ease:"back.out(3)",immediateRender:false},${r3(t0 + 0.32)});`);
      } else {
        // Camina hasta su nuevo sitio: piernas alternas, cuerpo que sube y baja e inclinado hacia donde va
        const pasoT = 0.15, dur = Math.min(1.6, Math.max(0.6, Math.abs(nx - x) / 330)), pasos = Math.max(2, Math.round(dur / pasoT)), dir = nx > x ? 1 : -1;
        const pi = usadas.map((q) => `#o-${q}-pi`).join(","), pd = usadas.map((q) => `#o-${q}-pd`).join(",");
        tl.push(`tl.fromTo("#obri-x",{x:${x}},{x:${nx},duration:${r3(pasos * pasoT)},ease:"none",immediateRender:false},${t0});`);
        tl.push(`tl.fromTo("${pi}",{rotation:22,svgOrigin:"115 312"},{rotation:-22,svgOrigin:"115 312",duration:${pasoT},yoyo:true,repeat:${pasos - 1},ease:"sine.inOut",immediateRender:false},${t0});`);
        tl.push(`tl.fromTo("${pd}",{rotation:-22,svgOrigin:"185 312"},{rotation:22,svgOrigin:"185 312",duration:${pasoT},yoyo:true,repeat:${pasos - 1},ease:"sine.inOut",immediateRender:false},${t0});`);
        tl.push(`tl.set("${pi}",{rotation:0,svgOrigin:"115 312"},${r3(t0 + pasos * pasoT)});`, `tl.set("${pd}",{rotation:0,svgOrigin:"185 312"},${r3(t0 + pasos * pasoT)});`);
        tl.push(`tl.fromTo("#obri-salto",{y:0},{y:-12,duration:${r3(pasoT / 2)},yoyo:true,repeat:${pasos * 2 - 1},ease:"sine.inOut",immediateRender:false},${t0});`);
        tl.push(`tl.fromTo("#obri-c",{rotation:0,svgOrigin:"150 350"},{rotation:${dir * 6},svgOrigin:"150 350",duration:0.2,ease:"sine.out",immediateRender:false},${t0});`);
        tl.push(`tl.to("#obri-c",{rotation:0,svgOrigin:"150 350",duration:0.25,ease:"back.out(2)"},${r3(t0 + pasos * pasoT)});`);
        llegada = t0 + pasos * pasoT + 0.15;
      }
      x = nx;
    }
    // Cambia de gesto al empezar la escena, o al llegar si ha tenido que caminar
    const tCambio = r3(k && llegada > t0 + 0.4 ? llegada - 0.15 : t0);
    usadas.forEach((q) => tl.push(`tl.set("#obri-${q}",{visibility:"${q === p ? "visible" : "hidden"}"},${tCambio});`));
    const ta = r3(Math.min(llegada + 0.1, e.ini + e.d - 0.6));
    if (p === "saluda") tl.push(`tl.fromTo("#o-saluda-bd",{rotation:0,svgOrigin:"238 215"},{rotation:-22,svgOrigin:"238 215",duration:0.2,yoyo:true,repeat:7,ease:"sine.inOut",immediateRender:false},${ta});`);
    if (p === "senala") tl.push(`tl.fromTo("#o-senala-bd",{rotation:0,svgOrigin:"238 222"},{rotation:-14,svgOrigin:"238 222",duration:0.25,yoyo:true,repeat:5,ease:"sine.inOut",immediateRender:false},${ta});`);
    if (p === "celebra") tl.push(`tl.fromTo("#obri-c",{y:0},{y:-40,duration:0.2,yoyo:true,repeat:5,ease:"power2.out",immediateRender:false},${ta});`);
    if (p === "piensa") tl.push(`tl.fromTo("#o-piensa-ojos",{x:-4},{x:6,duration:0.5,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:false},${ta});`);
    if (p === "triste") tl.push(`tl.fromTo("#obri-c",{rotation:0,svgOrigin:"150 350"},{rotation:-5,svgOrigin:"150 350",duration:0.4,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:false},${ta});`);
    // Adorno del gesto
    if (ADORNO[p]) {
      const a = `#obri-a${k}`;
      tl.push(`tl.set("${a}",{visibility:"hidden"},0);`, `tl.set("${a}",{visibility:"visible"},${ta});`, `tl.set("${a}",{visibility:"hidden"},${r3(e.ini + e.d)});`);
      if (p === "sorpresa") tl.push(`tl.fromTo("${a}",{scale:0,svgOrigin:"0 0"},{scale:1,svgOrigin:"0 0",duration:0.35,ease:"back.out(3)",immediateRender:false},${ta});`, `tl.fromTo("${a}",{rotation:-10},{rotation:10,svgOrigin:"0 0",duration:0.12,yoyo:true,repeat:5,immediateRender:false},${r3(ta + 0.35)});`);
      if (p === "triste") tl.push(`tl.fromTo("${a}",{y:0,opacity:1},{y:70,opacity:0,duration:0.9,ease:"power1.in",repeat:2,immediateRender:false},${ta});`);
      if (p === "piensa") tl.push(`tl.fromTo("${a}",{scale:0,svgOrigin:"0 0"},{scale:1,svgOrigin:"0 0",duration:0.4,ease:"back.out(2.5)",immediateRender:false},${ta});`, `tl.fromTo("${a}",{y:0},{y:-12,duration:0.5,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:false},${r3(ta + 0.4)});`);
      if (p === "celebra") for (let c = 0; c < 7; c++) tl.push(`tl.fromTo("${a}-${c}",{x:0,y:40,rotation:0},{x:${(c % 2 ? 1 : -1) * (20 + c * 8)},y:${-60 - c * 10},rotation:${180 + c * 40},duration:0.7,ease:"power2.out",immediateRender:false},${ta});`, `tl.to("${a}-${c}",{y:"+=180",duration:0.8,ease:"power1.in"},${r3(ta + 0.7)});`);
    }
  });
  return { html, tl };
}
