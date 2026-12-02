// Escenas animadas a medida para los reels (SVG + GSAP), con los colores de Obrayuda.
// Cada visual cuenta lo que dice la voz y se sincroniza con sus palabras.
// Uso desde reel_hf.mjs: VISUALES[nombre]({ id, a, d, en }) -> { svg, tl: [líneas JS] }
//   id: prefijo único · a: inicio absoluto de la escena · d: duración · en(re, frac): segundo absoluto
//   en que se dice la primera palabra que encaja con re (o a + d*frac si no aparece).
// Reglas de calidad (para todas las escenas nuevas):
//   · Nitidez: nada de desenfoques ni de piezas semitransparentes; las piezas entran opacas
//     (aparecen de golpe o se deslizan) y sin rebotes largos que emborronen el movimiento.
//   · Contraste: todo texto va sobre una placa sólida (blanca/crema con texto oscuro o rojo,
//     o tinta con texto claro) con borde y sombra; nunca texto de color directamente sobre el fondo.
const C = { verde: "#0D7A63", verdeOsc: "#0A5E4C", amarillo: "#FFC23D", coral: "#FF6B4A", rojo: "#E5322D", crema: "#FFF4E0", tinta: "#11302A", blanco: "#FFFFFF", ladrillo: "#E07A4F", ladrilloOsc: "#B85B36" };
const r3 = (x) => Math.round(x * 1000) / 1000;

// --------- piezas ---------
const documento = (id, x, y, w, h, titulo, lineas = 5, color = C.blanco) => `
<g transform="translate(${x} ${y})"><g id="${id}">
  <rect width="${w}" height="${h}" rx="22" fill="${color}" />
  <path d="M${w - 70} 0 H${w - 22} A22 22 0 0 1 ${w} 22 V70 Z" fill="#E8E1D4"/>
  ${titulo ? `<text x="${w / 2}" y="74" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="${Math.min(46, Math.floor((w - 30) / (titulo.length * 0.68)))}" fill="${C.tinta}">${titulo}</text>` : ""}
  ${Array.from({ length: lineas }, (_, k) => `<rect id="${id}-l${k}" x="44" y="${116 + k * 46}" width="${w - 88 - (k % 2) * 70}" height="18" rx="9" fill="#D9D2C5"/>`).join("")}
</g></g>`;
const moneda = (id, x, y, r = 42) => `<g transform="translate(${x} ${y})"><g id="${id}"><circle r="${r}" fill="${C.amarillo}" stroke="#E0A21F" stroke-width="7"/><text y="${r * 0.36}" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="${r * 1.05}" fill="#8A5A00">€</text></g></g>`;
const tarjeta = (id, x, y, w, h, texto, color, icono = "") => `
<g transform="translate(${x} ${y})"><g id="${id}">
  <rect width="${w}" height="${h}" rx="26" fill="${color}" />
  ${icono}
  <text x="${w / 2}" y="${h - 34}" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="40" fill="${C.tinta}">${texto}</text>
</g></g>`;
const iconoLadrillos = (cx, cy) => `<g transform="translate(${cx - 70} ${cy - 50})">${[0, 1, 2].map((f) => [0, 1].map((c) => `<rect x="${c * 74 + (f % 2) * 34}" y="${f * 36}" width="68" height="30" rx="5" fill="${C.ladrillo}" stroke="${C.ladrilloOsc}" stroke-width="4"/>`).join("")).join("")}</g>`;
const iconoPapel = (cx, cy) => `<g transform="translate(${cx - 44} ${cy - 56})"><rect width="88" height="112" rx="12" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/><rect x="18" y="26" width="52" height="9" rx="4" fill="#C9C1B3"/><rect x="18" y="48" width="44" height="9" rx="4" fill="#C9C1B3"/><rect x="18" y="70" width="52" height="9" rx="4" fill="#C9C1B3"/></g>`;
const cruz = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><circle r="70" fill="${C.rojo}"/><path d="M-30 -30 L30 30 M30 -30 L-30 30" stroke="${C.blanco}" stroke-width="16" stroke-linecap="round"/></g></g>`;
const check = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}"><circle r="70" fill="#2DB36F"/><path d="M-32 2 L-8 26 L34 -24" fill="none" stroke="${C.blanco}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
const pop = (sel, t, extra = "") => `tl.fromTo("${sel}",{scale:0,opacity:0,transformOrigin:"50% 50%"},{scale:1,opacity:1,duration:0.42,ease:"back.out(2)"${extra}},${r3(t)});`;

// --------- escenas ---------
export const VISUALES = {
  // Un muro se levanta ladrillo a ladrillo mientras la solicitud espera a un lado
  "obra-solicitud": ({ id, a, d, en }) => {
    const filas = 5, cols = 5, bw = 92, bh = 46;
    let ladrillos = "", tl = [];
    for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
      const x = 380 + c * (bw + 6) - (f % 2 ? bw / 2 : 0), y = 520 - f * (bh + 6);
      if (x < 330 || x > 820) continue;
      ladrillos += `<rect id="${id}-b${f}-${c}" style="visibility:hidden" x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${C.ladrillo}" stroke="${C.ladrilloOsc}" stroke-width="5"/>`;
    }
    const tObra = en(/obra|empezad/i, 0.6);
    const svg = `<line x1="40" y1="572" x2="860" y2="572" stroke="${C.crema}" stroke-width="8" stroke-linecap="round"/>
      ${ladrillos}
      <g id="${id}-sol">${documento(`${id}-doc`, 60, 260, 230, 300, "", 4)}${moneda(`${id}-mon`, 250, 270, 46)}
      <text x="175" y="610" text-anchor="middle" font-family="NunitoS" font-weight="800" font-size="34" fill="${C.crema}">SUBVENCIÓN</text></g>`;
    tl.push(`tl.fromTo("#${id}-sol",{y:80,opacity:0},{y:0,opacity:1,duration:0.6,ease:"expo.out"},${r3(a + 0.1)});`);
    let k = 0;
    const inicio = Math.min(a + 0.5, tObra - 1.2), paso = Math.max(0.06, (tObra + 0.4 - inicio) / 22);
    for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
      const x = 380 + c * (bw + 6) - (f % 2 ? bw / 2 : 0);
      if (x < 330 || x > 820) continue;
      tl.push(`tl.set("#${id}-b${f}-${c}",{visibility:"visible"},${r3(inicio + k * paso)});`, `tl.fromTo("#${id}-b${f}-${c}",{y:-24,scale:0.7,transformOrigin:"50% 100%"},{y:0,scale:1,duration:0.28,ease:"back.out(2)",immediateRender:false},${r3(inicio + k * paso)});`);
      k++;
    }
    tl.push(`tl.fromTo("#${id}-mon",{rotation:0,transformOrigin:"50% 50%"},{rotation:360,duration:1,ease:"power2.inOut"},${r3(a + 0.6)});`);
    tl.push(`tl.fromTo("#${id}-sol",{rotation:0,transformOrigin:"50% 100%"},{rotation:-6,duration:0.12,yoyo:true,repeat:5,ease:"sine.inOut"},${r3(tObra)});`);
    return { svg, tl, sfx: [["pop", r3(a + 0.12)]] };
  },

  // Sello rojo «DENEGADA» sobre la solicitud y las monedas se van
  "denegada": ({ id, a, d, en }) => {
    const tSello = en(/perdid|pierd|sin la ayuda|ayuda/i, 0.45);
    const svg = `${documento(`${id}-doc`, 270, 40, 360, 470, "SOLICITUD", 6)}
      ${[0, 1, 2, 3].map((k) => moneda(`${id}-m${k}`, 700 + (k % 2) * 70, 120 + k * 90, 40)).join("")}
      <g transform="translate(450 300) rotate(-12)"><g id="${id}-sello">
      <rect x="-262" y="-60" width="540" height="140" rx="18" fill="${C.tinta}" opacity=".55"/>
      <rect x="-270" y="-74" width="540" height="140" rx="18" fill="${C.blanco}" stroke="${C.rojo}" stroke-width="14"/>
      <text y="30" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="96" fill="${C.rojo}" letter-spacing="4">DENEGADA</text></g></g>`;
    const tl = [
      `tl.fromTo("#${id}-doc",{y:60,opacity:0},{y:0,opacity:1,duration:0.5,ease:"expo.out"},${r3(a + 0.05)});`,
      ...[0, 1, 2, 3].map((k) => pop(`#${id}-m${k}`, a + 0.2 + k * 0.08)),
      `tl.fromTo("#${id}-sello",{scale:3,opacity:0,transformOrigin:"50% 50%"},{scale:1,opacity:1,duration:0.22,ease:"power4.in"},${r3(tSello)});`,
      `tl.fromTo("#${id}-doc",{x:0},{x:14,duration:0.05,yoyo:true,repeat:3},${r3(tSello + 0.22)});`,
      ...[0, 1, 2, 3].map((k) => `tl.to("#${id}-m${k}",{x:${260 + k * 30},y:${-200 + k * 120},rotation:${200 + k * 60},opacity:0,duration:0.9,ease:"power2.in"},${r3(tSello + 0.3 + k * 0.08)});`),
    ];
    return { svg, tl, sfx: [["golpe", r3(tSello + 0.2)], ["whoosh", r3(tSello + 0.4)]] };
  },

  // Orden equivocado: primero la obra, luego la solicitud → cruz roja
  "orden-mal": ({ id, a, d, en }) => {
    const tCruz = en(/no puede|no pued|empezado/i, 0.55);
    const svg = `<path id="${id}-flecha" d="M80 470 H820" stroke="${C.crema}" stroke-width="10" stroke-linecap="round" stroke-dasharray="1" pathLength="1"/>
      <path d="M800 450 L830 470 L800 490" fill="none" stroke="${C.crema}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" id="${id}-punta"/>
      ${tarjeta(`${id}-t1`, 90, 150, 300, 260, "1. OBRA", "#FFD9CF", iconoLadrillos(150, 100))}
      ${tarjeta(`${id}-t2`, 510, 150, 300, 260, "2. SOLICITUD", C.crema, iconoPapel(150, 96))}
      ${cruz(`${id}-x`, 450, 280, 1.3)}`;
    const tl = [
      `tl.fromTo("#${id}-flecha",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.8,ease:"power2.inOut"},${r3(a + 0.1)});`,
      pop(`#${id}-punta`, a + 0.8),
      pop(`#${id}-t1`, a + 0.3), pop(`#${id}-t2`, a + 0.6),
      pop(`#${id}-x`, tCruz),
      `tl.fromTo(["#${id}-t1","#${id}-t2"],{opacity:1},{opacity:0.45,duration:0.3},${r3(tCruz + 0.1)});`,
    ];
    return { svg, tl, sfx: [["golpe", r3(tCruz + 0.05)]] };
  },

  // Orden correcto: las tarjetas se intercambian y sale el check verde
  "orden-bien": ({ id, a, d, en }) => {
    const tSwap = en(/primero/i, 0.2), tCheck = en(/luego|empieza/i, 0.6);
    const svg = `<path d="M80 470 H820" stroke="${C.crema}" stroke-width="10" stroke-linecap="round"/>
      <path d="M800 450 L830 470 L800 490" fill="none" stroke="${C.crema}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      ${tarjeta(`${id}-obra`, 90, 150, 300, 260, "OBRA", "#FFD9CF", iconoLadrillos(150, 100))}
      ${tarjeta(`${id}-sol`, 510, 150, 300, 260, "SOLICITUD", C.crema, iconoPapel(150, 96))}
      <text id="${id}-n1" x="240" y="120" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="64" fill="${C.amarillo}">1</text>
      <text id="${id}-n2" x="660" y="120" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="64" fill="${C.amarillo}">2</text>
      ${check(`${id}-ok`, 450, 280, 1.3)}`;
    const tl = [
      pop(`#${id}-obra`, a + 0.1), pop(`#${id}-sol`, a + 0.25),
      `tl.fromTo("#${id}-sol",{x:0,y:0},{x:-420,y:0,duration:0.6,ease:"power3.inOut"},${r3(tSwap)});`,
      `tl.fromTo("#${id}-obra",{x:0,y:0},{x:420,y:0,duration:0.6,ease:"power3.inOut"},${r3(tSwap)});`,
      `tl.fromTo("#${id}-sol",{y:0},{y:-60,duration:0.3,yoyo:true,repeat:1,ease:"sine.inOut"},${r3(tSwap)});`,
      pop(`#${id}-n1`, tSwap + 0.6), pop(`#${id}-n2`, tSwap + 0.7),
      pop(`#${id}-ok`, tCheck),
    ];
    return { svg, tl, sfx: [["whoosh", r3(tSwap)], ["ding", r3(tCheck + 0.1)]] };
  },

  // Una lupa recorre las bases y subraya las líneas; aparece el contrato con un check
  "lupa-bases": ({ id, a, d, en, s = {} }) => {
    const txt = `${s.texto || ""} ${s.voz || ""}`;
    const titulo = /boletín|boletin|\bboe\b|bop/i.test(txt) && !/bases/i.test(txt) ? "BOLETÍN" : "BASES";
    const conContrato = /contrat|presupuest|empresa/i.test(txt) || !s.texto;
    const tBases = en(/bases|boletín|boletin|sali/i, 0.35), tContrato = en(/contratar|contrat|cerraba|cierra|plazo/i, 0.8);
    const svg = `${documento(`${id}-doc`, 120, 30, 380, 520, titulo, 7)}
      ${[0, 1, 2, 3, 4, 5, 6].map((k) => `<rect id="${id}-h${k}" x="164" y="${146 + k * 46 - 12}" width="${292 - (k % 2) * 70}" height="18" rx="9" fill="${C.amarillo}"/>`).join("")}
      <g transform="translate(190 170)"><g id="${id}-lupa"><circle r="70" fill="rgba(255,255,255,.25)" stroke="${C.tinta}" stroke-width="16"/><path d="M50 50 L110 110" stroke="${C.tinta}" stroke-width="22" stroke-linecap="round"/></g></g>
      ${conContrato ? `<g id="${id}-con">${documento(`${id}-c`, 570, 220, 230, 300, "CONTRATO", 4, C.crema)}${check(`${id}-ok`, 790, 230, 0.7)}</g>` : check(`${id}-ok`, 680, 300, 1.3)}`;
    const tl = [
      `tl.fromTo("#${id}-doc",{y:60,opacity:0},{y:0,opacity:1,duration:0.5,ease:"expo.out"},${r3(a + 0.05)});`,
      pop(`#${id}-lupa`, a + 0.3),
      `tl.fromTo("#${id}-lupa",{x:0,y:0},{x:180,y:300,duration:${r3(Math.max(1.2, tContrato - tBases))},ease:"sine.inOut"},${r3(tBases)});`,
      ...[0, 1, 2, 3, 4, 5, 6].map((k) => `tl.fromTo("#${id}-h${k}",{scaleX:0,transformOrigin:"0% 50%"},{scaleX:1,duration:0.25,ease:"power2.out"},${r3(tBases + k * Math.max(0.12, (tContrato - tBases) / 8))});`),
      ...(conContrato ? [`tl.fromTo("#${id}-con",{x:200,opacity:0},{x:0,opacity:1,duration:0.5,ease:"expo.out"},${r3(tContrato - 0.2)});`] : []),
      pop(`#${id}-ok`, tContrato + 0.3),
    ];
    return { svg, tl, sfx: [["pop", r3(a + 0.3)], ["ding", r3(tContrato + 0.35)]] };
  },

  // Móvil: alguien escribe el comentario y llega la respuesta
  "movil-comenta": ({ id, a, d, en, palabra = "AYUDA" }) => {
    const letras = palabra.split("");
    const svg = `<g transform="translate(330 10)"><g id="${id}-tel"><rect width="240" height="420" rx="36" fill="${C.tinta}"/><rect x="14" y="20" width="212" height="380" rx="24" fill="${C.crema}"/>
      <rect x="30" y="300" width="180" height="58" rx="29" fill="${C.blanco}" stroke="#D9D2C5" stroke-width="4"/>
      ${letras.map((l, k) => `<text id="${id}-l${k}" x="${52 + k * 30}" y="340" font-family="Bricolage" font-weight="800" font-size="36" fill="${C.verde}">${l}</text>`).join("")}
      <g id="${id}-resp"><rect x="30" y="60" width="180" height="90" rx="20" fill="${C.verde}"/><text x="120" y="118" text-anchor="middle" font-family="NunitoS" font-weight="800" font-size="24" fill="${C.blanco}">¡Te lo mando!</text></g></g></g>
      ${moneda(`${id}-m1`, 230, 120, 36)}${moneda(`${id}-m2`, 680, 220, 30)}`;
    const tl = [
      `tl.fromTo("#${id}-tel",{y:120,opacity:0},{y:0,opacity:1,duration:0.5,ease:"expo.out"},${r3(a + 0.05)});`,
      ...letras.map((_, k) => `tl.fromTo("#${id}-l${k}",{opacity:0},{opacity:1,duration:0.05},${r3(a + 0.5 + k * 0.12)});`),
      pop(`#${id}-resp`, a + 0.6 + letras.length * 0.12 + 0.3),
      pop(`#${id}-m1`, a + 0.4), pop(`#${id}-m2`, a + 0.55),
      `tl.fromTo(["#${id}-m1","#${id}-m2"],{y:0},{y:-30,duration:${r3(d)},ease:"sine.inOut"},${r3(a + 0.6)});`,
    ];
    return { svg, tl, sfx: [["ding", r3(a + 0.6 + letras.length * 0.12 + 0.3)]] };
  },
};

export { C, r3, documento, moneda, tarjeta, cruz, check, pop, iconoPapel, iconoLadrillos };
