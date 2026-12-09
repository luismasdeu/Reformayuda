// Escenas animadas genéricas para cualquier reel (se eligen solas por lo que dice cada escena).
// Mismas reglas que visuales.mjs: todo opaco y nítido, texto siempre sobre placa sólida.
// Cada escena: ({ id, a, d, en, s }) -> { svg, tl, sfx }  (lienzo 900x620)
import { C, r3, documento, moneda, cruz, check, pop } from "./visuales.mjs";
import { GEN, generadasPara } from "./visuales_gen.mjs";

// ---------- piezas ----------
// Placa con texto centrada en (x, y): fondo sólido, borde y sombra
const placa = (id, x, y, texto, { fondo = C.blanco, color = C.tinta, borde = C.tinta, size = 40 } = {}) => {
  const w = Math.round(texto.length * size * 0.66 + 56), h = Math.round(size * 1.7);
  return `<g transform="translate(${x} ${y})"><g id="${id}">
    <rect x="${-w / 2 + 6}" y="${-h / 2 + 8}" width="${w}" height="${h}" rx="${h / 2.6}" fill="${C.tinta}" opacity=".35"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2.6}" fill="${fondo}" stroke="${borde}" stroke-width="5"/>
    <text y="${size * 0.36}" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="${size}" fill="${color}">${texto}</text></g></g>`;
};
const persona = (id, x, y, camisa = C.verde, s = 1, pelo = C.tinta) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}">
  <path d="M-62 150 V112 A62 52 0 0 1 62 112 V150 Z" fill="${camisa}"/>
  <circle cy="22" r="46" fill="#F2C29B"/><path d="M-46 14 A46 46 0 0 1 46 14 Q30 -8 0 -6 Q-28 -8 -46 14 Z" fill="${pelo}"/>
  <circle cx="-16" cy="26" r="5" fill="${C.tinta}"/><circle cx="16" cy="26" r="5" fill="${C.tinta}"/>
  <path d="M-12 46 Q0 54 12 46" fill="none" stroke="${C.tinta}" stroke-width="5" stroke-linecap="round"/></g></g>`;
const casa = (x, y, w, h, pared = C.crema, tejado = C.coral) => `<g transform="translate(${x} ${y})">
  <rect y="${h * 0.38}" width="${w}" height="${h * 0.62}" fill="${pared}" stroke="${C.tinta}" stroke-width="6"/>
  <path d="M-24 ${h * 0.4} L${w / 2} 0 L${w + 24} ${h * 0.4} Z" fill="${tejado}" stroke="${C.tinta}" stroke-width="6" stroke-linejoin="round"/>
  <rect x="${w * 0.42}" y="${h * 0.68}" width="${w * 0.16}" height="${h * 0.32}" fill="${C.ladrilloOsc}" stroke="${C.tinta}" stroke-width="5"/></g>`;
const entra = (sel, t, desde = "y:70") => `tl.fromTo("${sel}",{${desde}},{${desde.split(":")[0]}:0,duration:0.5,ease:"expo.out"},${r3(t)});`;
const aparece = (sel, t) => `tl.set("${sel}",{visibility:"visible"},${r3(t)});`;
const oculto = 'style="visibility:hidden"';
const cifraDe = (s) => {
  const m = `${s.cifra || ""} ${s.texto || ""} ${s.voz || ""}`.replace(/\*\*/g, "").match(/(\d{1,3}(?:\.\d{3})+|\d+)\s?(€|euros|%)/i);
  return m ? `${m[1]}${m[2] === "%" ? " %" : " €"}` : "";
};

export const EXTRA = {
  ...GEN,
  // Ventana vieja con corriente de frío → se cambia por una nueva y entra el sol
  "ventana": ({ id, a, d, en }) => {
    const t = en(/nueva|cambi|ventan/i, 0.4);
    const marco = (gid, x, fr, cristal, grieta) => `<g transform="translate(${x} 90)"><g id="${gid}">
      <rect width="300" height="400" rx="12" fill="${fr}" stroke="${C.tinta}" stroke-width="6"/>
      <rect x="26" y="26" width="248" height="348" fill="${cristal}"/>
      <path d="M150 26 V374 M26 200 H274" stroke="${fr}" stroke-width="18"/>
      ${grieta ? `<path d="M60 60 L100 110 L84 150 L120 190" fill="none" stroke="${C.tinta}" stroke-width="5" stroke-linecap="round"/>` : `<path d="M54 60 L90 40 M180 250 L230 220" stroke="${C.blanco}" stroke-width="10" stroke-linecap="round"/>`}
    </g></g>`;
    const aire = [0, 1, 2].map((k) => `<path id="${id}-f${k}" d="M610 ${190 + k * 90} q40 -24 80 0 t80 0" fill="none" stroke="#7CC6F2" stroke-width="12" stroke-linecap="round"/>`).join("");
    const svg = `${aire}${marco(`${id}-vieja`, 300, "#8B5E3C", "#BFE3F2", true)}${marco(`${id}-nueva`, 300, C.blanco, "#9FD8F5", false)}
      <g transform="translate(150 140)"><g id="${id}-sol"><circle r="62" fill="${C.amarillo}" stroke="#E0A21F" stroke-width="6"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((g) => `<rect x="76" y="-7" width="34" height="14" rx="7" fill="${C.amarillo}" transform="rotate(${g})"/>`).join("")}</g></g>
      ${check(`${id}-ok`, 640, 470, 0.8)}`;
    const tl = [
      entra(`#${id}-vieja`, a + 0.05),
      ...[0, 1, 2].map((k) => `tl.fromTo("#${id}-f${k}",{x:120},{x:-40,duration:1.1,ease:"sine.inOut",repeat:-1 + Math.ceil(${d}),yoyo:true},${r3(a + 0.2 + k * 0.1)});`),
      `tl.to("#${id}-vieja",{x:-760,duration:0.45,ease:"power3.in"},${r3(t - 0.3)});`,
      `tl.fromTo("#${id}-nueva",{y:-760},{y:0,duration:0.55,ease:"back.out(1.3)"},${r3(t)});`,
      `tl.to(["#${id}-f0","#${id}-f1","#${id}-f2"],{x:400,opacity:0,duration:0.4},${r3(t)});`,
      pop(`#${id}-sol`, t + 0.4), `tl.fromTo("#${id}-sol",{rotation:0},{rotation:90,duration:${r3(Math.max(1, d))},ease:"none"},${r3(t + 0.4)});`,
      pop(`#${id}-ok`, t + 0.7),
    ];
    return { svg: svg.replace(`<g id="${id}-nueva">`, `<g id="${id}-nueva" ${oculto}>`), tl: [aparece(`#${id}-nueva`, t), ...tl], sfx: [["whoosh", r3(t - 0.3)], ["ding", r3(t + 0.75)]] };
  },

  // Casa: el sol sale y las placas se colocan en el tejado una a una, con rayo de energía y monedas
  "placas": ({ id, a, d, en }) => {
    const t = en(/placa|solar|tejado|autoconsumo/i, 0.3);
    const A = [250, 330], B = [450, 160], len = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [(B[1] - A[1]) / -len, (B[0] - A[0]) / len];
    const p = (u, off = 0) => [A[0] + (B[0] - A[0]) * u + n[0] * off, A[1] + (B[1] - A[1]) * u + n[1] * off].map(Math.round).join(" ");
    const paneles = [0, 1, 2].map((k) => { const u0 = 0.1 + k * 0.24, u1 = u0 + 0.21; return `<polygon id="${id}-p${k}" ${oculto} points="${p(u0, 12)} ${p(u1, 12)} ${p(u1, 62)} ${p(u0, 62)}" fill="#1F3A68" stroke="${C.blanco}" stroke-width="5"/>`; }).join("");
    const svg = `${casa(250, 160, 400, 420)}${paneles}
      <g transform="translate(760 110)"><g id="${id}-sol"><circle r="58" fill="${C.amarillo}" stroke="#E0A21F" stroke-width="6"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((g) => `<rect x="70" y="-7" width="30" height="14" rx="7" fill="${C.amarillo}" transform="rotate(${g})"/>`).join("")}</g></g>
      <path id="${id}-rayo" ${oculto} d="M700 260 L650 360 H700 L660 460" fill="none" stroke="${C.amarillo}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      ${moneda(`${id}-m0`, 120, 260, 40)}${moneda(`${id}-m1`, 120, 370, 40)}`;
    const tl = [
      `tl.fromTo("#${id}-sol",{y:200,scale:0.4},{y:0,scale:1,duration:0.6,ease:"back.out(1.5)"},${r3(a + 0.1)});`,
      `tl.fromTo("#${id}-sol",{rotation:0},{rotation:120,duration:${r3(d)},ease:"none"},${r3(a + 0.1)});`,
      ...[0, 1, 2].flatMap((k) => [aparece(`#${id}-p${k}`, t + k * 0.22), `tl.fromTo("#${id}-p${k}",{y:-300},{y:0,duration:0.35,ease:"power3.out"},${r3(t + k * 0.22)});`]),
      aparece(`#${id}-rayo`, t + 0.9), `tl.fromTo("#${id}-rayo",{strokeDasharray:400,strokeDashoffset:400},{strokeDashoffset:0,duration:0.4,ease:"power2.out"},${r3(t + 0.9)});`,
      pop(`#${id}-m0`, t + 1.2), pop(`#${id}-m1`, t + 1.35),
    ];
    return { svg, tl, sfx: [["pop", r3(t)], ["pop", r3(t + 0.44)], ["ding", r3(t + 1.25)]] };
  },

  // Casa fría (copos) → el termómetro sube y sale el calor
  "termometro": ({ id, a, d, en }) => {
    const t = en(/calor|calient|aisl|aerot|ahorr|calefac|bomba/i, 0.45);
    const copos = [[90, 120], [170, 230], [80, 330], [200, 420]].map(([x, y], k) => `<g transform="translate(${x} ${y})"><g id="${id}-c${k}"><path d="M0 -26 V26 M-22 -13 L22 13 M-22 13 L22 -13" stroke="#BFE3F2" stroke-width="9" stroke-linecap="round"/></g></g>`).join("");
    const ondas = [0, 1, 2].map((k) => `<path id="${id}-o${k}" ${oculto} d="M${330 + k * 70} 150 q-18 -26 0 -52 t0 -52" fill="none" stroke="${C.coral}" stroke-width="12" stroke-linecap="round"/>`).join("");
    const svg = `${copos}${casa(280, 170, 320, 380)}${ondas}
      <g transform="translate(720 70)"><rect x="-32" y="0" width="64" height="380" rx="32" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/>
      <circle cy="430" r="62" fill="${C.rojo}" stroke="${C.tinta}" stroke-width="7"/>
      <rect id="${id}-mer" x="-16" y="40" width="32" height="360" rx="16" fill="${C.rojo}"/></g>
      ${placa(`${id}-pl`, 150, 540, "21 °C", { fondo: C.blanco, color: C.rojo, borde: C.rojo, size: 44 })}`;
    const tl = [
      ...[0, 1, 2, 3].map((k) => pop(`#${id}-c${k}`, a + 0.1 + k * 0.1)),
      ...[0, 1, 2, 3].map((k) => `tl.fromTo("#${id}-c${k}",{rotation:0},{rotation:180,duration:${r3(Math.max(0.6, t - a))},ease:"none"},${r3(a + 0.1)});`),
      `tl.set("#${id}-mer",{scaleY:0.12,transformOrigin:"50% 100%"},${r3(a)});`,
      `tl.to("#${id}-mer",{scaleY:0.95,duration:0.9,ease:"power2.inOut"},${r3(t)});`,
      `tl.to(["#${id}-c0","#${id}-c1","#${id}-c2","#${id}-c3"],{scale:0,duration:0.3,ease:"back.in(2)"},${r3(t + 0.2)});`,
      ...[0, 1, 2].flatMap((k) => [aparece(`#${id}-o${k}`, t + 0.5 + k * 0.12), `tl.fromTo("#${id}-o${k}",{strokeDasharray:200,strokeDashoffset:200},{strokeDashoffset:0,duration:0.5},${r3(t + 0.5 + k * 0.12)});`]),
      pop(`#${id}-pl`, t + 0.9),
    ];
    return { svg, tl, sfx: [["whoosh", r3(t)], ["ding", r3(t + 0.95)]] };
  },

  // Edificio: el ascensor sube planta a planta con una persona dentro
  "ascensor": ({ id, a, d, en }) => {
    const t = r3(a + Math.min(0.6, d * 0.15));
    const vent = [0, 1, 2, 3, 4].map((f) => [0, 1].map((c) => `<rect x="${c ? 520 : 290}" y="${470 - f * 98}" width="70" height="56" rx="6" fill="#9FD8F5" stroke="${C.tinta}" stroke-width="5"/>`).join("")).join("");
    const svg = `<rect x="250" y="20" width="400" height="590" fill="${C.crema}" stroke="${C.tinta}" stroke-width="7"/>${vent}
      <rect x="395" y="20" width="110" height="590" fill="#D9D2C5" stroke="${C.tinta}" stroke-width="5"/>
      <g id="${id}-cab"><rect x="405" y="500" width="90" height="100" rx="8" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/>
      <circle cx="450" cy="530" r="14" fill="#F2C29B"/><path d="M432 572 a18 16 0 0 1 36 0 V590 H432 Z" fill="${C.verde}"/></g>
      <g transform="translate(760 120)"><rect x="-70" y="-60" width="140" height="120" rx="20" fill="${C.tinta}"/>${[0, 1, 2, 3, 4].map((f) => `<text id="${id}-n${f}" ${f ? oculto : ""} y="34" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="92" fill="${C.amarillo}">${f}</text>`).join("")}</g>`;
    const paso = Math.max(0.35, Math.min(0.6, (a + d - t - 0.4) / 4));
    const tl = [entra(`#${id}-cab`, a + 0.05, "y:40")];
    for (let f = 1; f <= 4; f++) tl.push(`tl.fromTo("#${id}-cab",{y:${-(f - 1) * 98}},{y:${-f * 98},duration:${r3(paso * 0.8)},ease:"power2.inOut",immediateRender:false},${r3(t + (f - 1) * paso)});`);
    for (let f = 1; f <= 4; f++) tl.push(`tl.set("#${id}-n${f - 1}",{visibility:"hidden"},${r3(t + f * paso - 0.15)});`, aparece(`#${id}-n${f}`, t + f * paso - 0.15));
    return { svg, tl, sfx: [["ding", r3(t + 4 * paso)]] };
  },

  // Bañera → plato de ducha con agua
  "ducha": ({ id, a, d, en }) => {
    const t = en(/ducha|plato|cambi/i, 0.45);
    const gotas = [0, 1, 2, 3, 4].map((k) => `<rect id="${id}-g${k}" ${oculto} x="${404 + k * 22}" y="210" width="8" height="34" rx="4" fill="#4FB3E8"/>`).join("");
    const svg = `<rect x="80" y="560" width="740" height="16" rx="8" fill="${C.crema}"/>
      <g id="${id}-ban"><path d="M140 380 H760 V430 A110 110 0 0 1 650 540 H250 A110 110 0 0 1 140 430 Z" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/>
      <rect x="120" y="360" width="660" height="30" rx="15" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/></g>
      ${placa(`${id}-mal`, 450, 270, "BAÑERA", { fondo: C.blanco, color: C.rojo, borde: C.rojo })}
      <g id="${id}-du" ${oculto}><rect x="300" y="520" width="300" height="34" rx="10" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/>
      <rect x="590" y="160" width="14" height="360" fill="#9FD8F5" stroke="${C.tinta}" stroke-width="4"/>
      <path d="M330 520 V150 Q330 120 360 120 H440 V170" fill="none" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/>
      <rect x="400" y="170" width="120" height="30" rx="12" fill="${C.tinta}"/>${gotas}</g>
      ${check(`${id}-ok`, 740, 330, 0.8)}`;
    const tl = [
      entra(`#${id}-ban`, a + 0.05), pop(`#${id}-mal`, a + 0.35),
      `tl.to(["#${id}-ban","#${id}-mal"],{x:-900,duration:0.45,ease:"power3.in"},${r3(t - 0.35)});`,
      aparece(`#${id}-du`, t), `tl.fromTo("#${id}-du",{x:900},{x:0,duration:0.5,ease:"expo.out"},${r3(t)});`,
      ...[0, 1, 2, 3, 4].flatMap((k) => [aparece(`#${id}-g${k}`, t + 0.5), `tl.fromTo("#${id}-g${k}",{y:0},{y:290,duration:0.55,ease:"power1.in",repeat:${Math.max(1, Math.ceil(d))}},${r3(t + 0.5 + k * 0.09)});`]),
      pop(`#${id}-ok`, t + 0.8),
    ];
    return { svg, tl, sfx: [["whoosh", r3(t - 0.3)], ["ding", r3(t + 0.85)]] };
  },

  // Calendario: los días se tachan y el último queda marcado en rojo
  "calendario": ({ id, a, d, en }) => {
    const t = en(/plazo|días|dias|cierra|termina|fecha|tarde|esper|último|ultimo/i, 0.3);
    let dias = "", tl = [entra(`#${id}-cal`, a + 0.05)];
    const N = 15;
    for (let k = 0; k < N; k++) {
      const x = 225 + (k % 5) * 90, y = 230 + Math.floor(k / 5) * 100;
      dias += `<text x="${x}" y="${y}" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="46" fill="${C.tinta}">${k + 1}</text>`;
      if (k < N - 1) {
        dias += `<path id="${id}-x${k}" ${oculto} d="M${x - 28} ${y - 44} L${x + 28} ${y + 8} M${x + 28} ${y - 44} L${x - 28} ${y + 8}" stroke="${C.rojo}" stroke-width="9" stroke-linecap="round"/>`;
        tl.push(aparece(`#${id}-x${k}`, t + k * 0.08));
      }
    }
    const xu = 225 + ((N - 1) % 5) * 90, yu = 230 + Math.floor((N - 1) / 5) * 100;
    const svg = `<g id="${id}-cal"><rect x="160" y="40" width="580" height="530" rx="30" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/>
      <path d="M160 70 A30 30 0 0 1 190 40 H710 A30 30 0 0 1 740 70 V140 H160 Z" fill="${C.rojo}"/>
      <text x="450" y="116" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="56" fill="${C.blanco}">PLAZO</text>${dias}
      <circle id="${id}-ult" cx="${xu}" cy="${yu - 18}" r="44" fill="none" stroke="${C.rojo}" stroke-width="10"/></g>
      ${placa(`${id}-pl`, 450, 590, "ÚLTIMO DÍA", { fondo: C.rojo, color: C.blanco, borde: C.blanco, size: 42 })}`;
    tl.push(pop(`#${id}-ult`, t + N * 0.08 + 0.1), pop(`#${id}-pl`, t + N * 0.08 + 0.3));
    tl.push(`tl.set("#${id}-ult",{scale:0},${r3(a)});`);
    return { svg, tl, sfx: [["pop", r3(t + N * 0.08 + 0.1)], ["golpe", r3(t + N * 0.08 + 0.3)]] };
  },

  // Monedas que caen en la hucha y la cantidad en una placa
  "hucha": ({ id, a, d, en, s }) => {
    const t = en(/€|euros|dinero|ayuda|dan|ahorr|hasta/i, 0.3), cant = cifraDe(s);
    const svg = `<g transform="translate(450 380)"><g id="${id}-h">
      <ellipse rx="230" ry="170" fill="#F59CB2" stroke="${C.tinta}" stroke-width="7"/>
      <ellipse cx="210" cy="10" rx="44" ry="54" fill="#F7B3C4" stroke="${C.tinta}" stroke-width="7"/><circle cx="200" cy="0" r="7" fill="${C.tinta}"/><circle cx="222" cy="20" r="7" fill="${C.tinta}"/>
      <path d="M-110 -150 L-70 -210 L-40 -160 Z" fill="#F59CB2" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"/>
      <circle cx="120" cy="-50" r="11" fill="${C.tinta}"/>
      <rect x="-60" y="-175" width="120" height="18" rx="9" fill="${C.tinta}"/>
      ${[-140, -60, 60, 140].map((x) => `<rect x="${x - 22}" y="140" width="44" height="60" rx="10" fill="#F59CB2" stroke="${C.tinta}" stroke-width="7"/>`).join("")}
    </g></g>
    ${[0, 1, 2].map((k) => moneda(`${id}-m${k}`, 450, 60, 42)).join("")}
    ${cant ? placa(`${id}-pl`, 450, 380, cant, { fondo: C.blanco, color: C.verde, borde: C.verde, size: 64 }) : ""}`;
    const tl = [
      `tl.fromTo("#${id}-h",{scale:0.6,transformOrigin:"50% 50%"},{scale:1,duration:0.5,ease:"back.out(1.8)"},${r3(a + 0.05)});`,
      ...[0, 1, 2].flatMap((k) => [`tl.fromTo("#${id}-m${k}",{y:-160,scale:1},{y:120,duration:0.4,ease:"power2.in",immediateRender:true},${r3(t + k * 0.35)});`, `tl.to("#${id}-m${k}",{scale:0,duration:0.08},${r3(t + k * 0.35 + 0.4)});`]),
      `tl.fromTo("#${id}-h",{rotation:0},{rotation:4,duration:0.08,yoyo:true,repeat:5},${r3(t + 0.4)});`,
    ];
    if (cant) tl.push(pop(`#${id}-pl`, t + 1.2));
    return { svg, tl, sfx: [["pop", r3(t + 0.4)], ["pop", r3(t + 0.75)], ["ding", r3(t + 1.15)]] };
  },

  // Fila por orden de llegada: llegan personas con su número; el primero se lleva la ayuda
  "fila": ({ id, a, d, en }) => {
    const t = en(/primer|orden|llegada|antes|agota/i, 0.55);
    const cols = [C.verde, C.coral, "#4F7CC4", C.ladrilloOsc];
    const svg = `<rect x="40" y="560" width="820" height="14" rx="7" fill="${C.crema}"/>
      ${[0, 1, 2, 3].map((k) => persona(`${id}-p${k}`, 160 + k * 190, 300, cols[k], 1.4)).join("")}
      ${[0, 1, 2, 3].map((k) => placa(`${id}-n${k}`, 160 + k * 190, 190, String(k + 1), { fondo: C.amarillo, size: 54 })).join("")}
      ${check(`${id}-ok`, 160, 470, 0.7)}${moneda(`${id}-m`, 250, 380, 38)}`;
    const tl = [
      ...[0, 1, 2, 3].flatMap((k) => [`tl.fromTo("#${id}-p${k}",{x:900},{x:0,duration:0.5,ease:"expo.out"},${r3(a + 0.1 + k * 0.3)});`, pop(`#${id}-n${k}`, a + 0.4 + k * 0.3)]),
      pop(`#${id}-ok`, t), pop(`#${id}-m`, t + 0.2),
      `tl.fromTo(["#${id}-p3","#${id}-n3"],{y:0},{y:-14,duration:0.12,yoyo:true,repeat:3},${r3(t + 0.3)});`,
    ];
    return { svg, tl, sfx: [["pop", r3(a + 0.4)], ["ding", r3(t + 0.05)]] };
  },

  // Portapapeles con una lista que se va marcando
  "lista": ({ id, a, d, en }) => {
    const t = en(/papel|requisit|necesit|document|paso/i, 0.2), paso = Math.max(0.4, Math.min(0.9, (a + d - t - 0.5) / 3));
    const filas = [0, 1, 2].map((k) => `<rect x="300" y="${200 + k * 120}" width="70" height="70" rx="14" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/>
      <rect x="400" y="${220 + k * 120}" width="${230 - k * 40}" height="28" rx="14" fill="#D9D2C5"/>
      <path id="${id}-v${k}" d="M312 ${236 + k * 120} L332 ${256 + k * 120} L362 ${210 + k * 120}" fill="none" stroke="#2DB36F" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="120" stroke-dashoffset="120"/>`).join("");
    const svg = `<g id="${id}-cl"><rect x="240" y="60" width="440" height="540" rx="30" fill="${C.ladrilloOsc}" stroke="${C.tinta}" stroke-width="7"/>
      <rect x="270" y="110" width="380" height="470" rx="16" fill="${C.crema}"/>
      <rect x="370" y="40" width="180" height="70" rx="18" fill="${C.tinta}"/>${filas}</g>`;
    const tl = [entra(`#${id}-cl`, a + 0.05), ...[0, 1, 2].map((k) => `tl.to("#${id}-v${k}",{strokeDashoffset:0,duration:0.3,ease:"power2.out"},${r3(t + k * paso)});`)];
    return { svg, tl, sfx: [0, 1, 2].map((k) => ["pop", r3(t + k * paso + 0.1)]) };
  },

  // Hacienda: la declaración devuelve dinero
  "renta": ({ id, a, d, en, s }) => {
    const t = en(/devuelv|deduc|desgrav|renta|hacienda|irpf/i, 0.4);
    const titulo = /deduc|desgrav/i.test(`${s.texto} ${s.voz}`) ? "DEDUCCIÓN" : "RENTA";
    const svg = `${documento(`${id}-doc`, 90, 60, 330, 450, "", 6)}
      ${placa(`${id}-ti`, 255, 140, titulo, { fondo: C.verde, color: C.blanco, borde: C.tinta, size: 40 })}
      <path id="${id}-fl" d="M440 300 C520 200 600 200 660 280" fill="none" stroke="${C.amarillo}" stroke-width="14" stroke-linecap="round" stroke-dasharray="320" stroke-dashoffset="320"/>
      <path id="${id}-pu" ${oculto} d="M630 260 L668 290 L680 244" fill="none" stroke="${C.amarillo}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      ${[0, 1, 2].map((k) => moneda(`${id}-m${k}`, 720, 470 - k * 34, 52)).join("")}`;
    const tl = [entra(`#${id}-doc`, a + 0.05), pop(`#${id}-ti`, a + 0.3),
      `tl.to("#${id}-fl",{strokeDashoffset:0,duration:0.5,ease:"power2.inOut"},${r3(t)});`, aparece(`#${id}-pu`, t + 0.45),
      ...[0, 1, 2].map((k) => pop(`#${id}-m${k}`, t + 0.55 + k * 0.15))];
    return { svg, tl, sfx: [["whoosh", r3(t)], ["ding", r3(t + 0.9)]] };
  },

  // Comunidad: se encienden las ventanas, los vecinos votan y sale el acta aprobada
  "comunidad": ({ id, a, d, en }) => {
    const t = en(/junta|vot|acuerd|acta|vecin|comunidad/i, 0.4);
    let vent = "", tl = [];
    for (let f = 0; f < 4; f++) for (let c = 0; c < 3; c++) {
      const k = f * 3 + c;
      vent += `<rect id="${id}-w${k}" x="${120 + c * 100}" y="${120 + f * 110}" width="66" height="70" rx="6" fill="#36515A" stroke="${C.tinta}" stroke-width="5"/>`;
      tl.push(`tl.to("#${id}-w${k}",{fill:"${C.amarillo}",duration:0.1},${r3(a + 0.3 + ((k * 7) % 12) * 0.07)});`);
    }
    const svg = `<rect x="90" y="80" width="330" height="520" fill="${C.crema}" stroke="${C.tinta}" stroke-width="7"/>${vent}
      <g id="${id}-actaw" ${oculto}>${documento(`${id}-acta`, 520, 150, 280, 360, "ACTA", 5)}</g>${check(`${id}-ok`, 790, 160, 0.75)}`;
    tl.unshift(aparece(`#${id}-actaw`, t), entra(`#${id}-acta`, t, "x:300"));
    tl.push(`tl.set("#${id}-acta",{x:300},${r3(a)});`, pop(`#${id}-ok`, t + 0.6));
    return { svg, tl, sfx: [["whoosh", r3(t)], ["ding", r3(t + 0.65)]] };
  },

  // Pago: efectivo NO (cruz), factura y transferencia a tu nombre SÍ
  "pago": ({ id, a, d, en }) => {
    const t1 = en(/efectivo|metálico|metalico|mano/i, 0.3), t2 = en(/transfer|tarjeta|banco|factura|nombre/i, 0.65);
    const billete = (x, y) => `<rect x="${x}" y="${y}" width="190" height="96" rx="12" fill="#7FC28E" stroke="${C.tinta}" stroke-width="6"/><circle cx="${x + 95}" cy="${y + 48}" r="26" fill="#5BA46C" stroke="${C.tinta}" stroke-width="4"/>`;
    const svg = `<g id="${id}-ef">${billete(90, 90)}${billete(110, 130)}</g>${cruz(`${id}-x`, 330, 150, 0.6)}
      ${documento(`${id}-fac`, 90, 280, 240, 310, "FACTURA", 4)}
      <path id="${id}-fl" d="M350 430 H560" stroke="${C.amarillo}" stroke-width="14" stroke-linecap="round" stroke-dasharray="210" stroke-dashoffset="210"/>
      <g id="${id}-ba"><path d="M580 380 L710 310 L840 380 Z" fill="${C.crema}" stroke="${C.tinta}" stroke-width="6" stroke-linejoin="round"/>
      ${[0, 1, 2].map((k) => `<rect x="${605 + k * 80}" y="395" width="28" height="120" fill="${C.crema}" stroke="${C.tinta}" stroke-width="5"/>`).join("")}
      <rect x="580" y="520" width="260" height="30" fill="${C.crema}" stroke="${C.tinta}" stroke-width="6"/></g>${check(`${id}-ok`, 820, 300, 0.6)}`;
    const tl = [entra(`#${id}-ef`, a + 0.05), pop(`#${id}-x`, t1 + 0.1),
      entra(`#${id}-fac`, Math.max(a + 0.2, t2 - 0.5)), `tl.set("#${id}-fac",{y:70},${r3(a)});`,
      pop(`#${id}-ba`, Math.max(a + 0.3, t2 - 0.3)),
      `tl.to("#${id}-fl",{strokeDashoffset:0,duration:0.45,ease:"power2.inOut"},${r3(t2)});`, pop(`#${id}-ok`, t2 + 0.5)];
    return { svg, tl, sfx: [["golpe", r3(t1 + 0.1)], ["ding", r3(t2 + 0.55)]] };
  },

  // Etiqueta energética: la flecha baja de la F a la B
  "etiqueta": ({ id, a, d, en }) => {
    const t = en(/mejor|sube|ahorr|letra|cambi|consig|pasa/i, 0.5);
    const cols = ["#1E9E4A", "#57B947", "#B7D334", "#F3E41F", "#F6B81B", "#EE7A22", "#E5322D"];
    const barras = cols.map((c, k) => `<path d="M120 ${40 + k * 78} H${300 + k * 52} L${334 + k * 52} ${72 + k * 78} L${300 + k * 52} ${104 + k * 78} H120 Z" fill="${c}"/><text x="150" y="${90 + k * 78}" font-family="Bricolage" font-weight="800" font-size="52" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="3" paint-order="stroke">${"ABCDEFG"[k]}</text>`).join("");
    const svg = `<g id="${id}-et"><rect x="90" y="20" width="720" height="580" rx="24" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="7"/>${barras}</g>
      <g id="${id}-fl"><path d="M650 462 L720 412 H850 V512 H720 Z" fill="${C.tinta}"/><text x="785" y="478" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="44" fill="${C.amarillo}">TU CASA</text></g>`;
    const tl = [entra(`#${id}-et`, a + 0.05), `tl.fromTo("#${id}-fl",{x:200},{x:0,duration:0.45,ease:"expo.out"},${r3(a + 0.4)});`,
      `tl.to("#${id}-fl",{y:${-4 * 78},duration:0.9,ease:"power3.inOut"},${r3(t)});`];
    return { svg, tl, sfx: [["pop", r3(a + 0.45)], ["ding", r3(t + 0.9)]] };
  },

  // Humedad: la mancha se pinta y vuelve a salir
  "humedad": ({ id, a, d, en }) => {
    const t1 = en(/pint/i, 0.3), t2 = en(/vuelve|sale|basta|otra vez|volver/i, 0.7);
    const svg = `<rect x="120" y="40" width="660" height="520" fill="${C.crema}" stroke="${C.tinta}" stroke-width="7"/>
      <path id="${id}-ma" d="M300 380 C260 300 330 220 400 260 C450 180 560 220 540 300 C620 330 580 440 480 430 C420 480 320 460 300 380 Z" fill="#7C6A4A" stroke="#5E4F35" stroke-width="6"/>
      <rect id="${id}-pin" x="200" y="160" width="500" height="340" fill="${C.crema}"/>
      <g id="${id}-ro"><rect x="-90" y="-36" width="180" height="72" rx="20" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/><path d="M0 36 V120" stroke="${C.tinta}" stroke-width="16" stroke-linecap="round"/></g>
      ${cruz(`${id}-x`, 720, 120, 0.7)}`;
    const tl = [
      `tl.fromTo("#${id}-ma",{scale:0.3,transformOrigin:"50% 50%"},{scale:1,duration:0.8,ease:"power2.out"},${r3(a + 0.05)});`,
      `tl.fromTo("#${id}-pin",{scaleX:0,transformOrigin:"0% 50%"},{scaleX:1,duration:0.8,ease:"none"},${r3(t1)});`,
      `tl.fromTo("#${id}-ro",{x:200,y:330},{x:700,y:330,duration:0.8,ease:"none",immediateRender:true},${r3(t1)});`,
      `tl.to("#${id}-ro",{x:1100,duration:0.3},${r3(t1 + 0.85)});`,
      `tl.to("#${id}-pin",{opacity:0,duration:0.6},${r3(t2)});`, pop(`#${id}-x`, t2 + 0.5), `tl.set("#${id}-x",{scale:0},${r3(a)});`,
    ];
    return { svg, tl, sfx: [["whoosh", r3(t1)], ["golpe", r3(t2 + 0.5)]] };
  },

  // Fotos antes / durante / después
  "fotos": ({ id, a, d, en }) => {
    const t = en(/foto/i, 0.25), et = ["ANTES", "DURANTE", "DESPUÉS"], gir = [-8, 3, 9];
    const pol = (k) => `<g transform="translate(${170 + k * 280} 300) rotate(${gir[k]})"><g id="${id}-f${k}">
      <rect x="-120" y="-150" width="240" height="290" rx="10" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/>
      <rect x="-100" y="-130" width="200" height="190" fill="${["#9C8B6E", "#E9A15B", "#7FC6D8"][k]}"/>
      ${k === 0 ? `<path d="M-60 -40 L-20 10 L-40 40" stroke="${C.tinta}" stroke-width="6" fill="none"/>` : k === 1 ? iconoLadrillosMini() : `<circle cx="40" cy="-80" r="26" fill="${C.amarillo}"/>`}
      <text y="118" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="40" fill="${C.tinta}">${et[k]}</text></g></g>`;
    const svg = `<rect id="${id}-flash" x="0" y="0" width="900" height="620" fill="${C.blanco}" opacity="0"/>${[0, 1, 2].map(pol).join("")}`;
    const paso = Math.max(0.35, Math.min(0.7, (a + d - t - 0.4) / 3));
    const tl = [0, 1, 2].flatMap((k) => [`tl.fromTo("#${id}-flash",{opacity:0.7},{opacity:0,duration:0.18,immediateRender:false},${r3(t + k * paso)});`, pop(`#${id}-f${k}`, t + k * paso + 0.05)]);
    return { svg, tl, sfx: [0, 1, 2].map((k) => ["pop", r3(t + k * paso)]) };
  },

  // Pueblo: casa vieja que se rehabilita y aparece la llave
  "casa-pueblo": ({ id, a, d, en }) => {
    const t = en(/rehabilit|reform|arregl|ayuda|nueva|vacía|vacia/i, 0.45);
    const svg = `<path d="M0 520 Q200 420 450 500 T900 470 V620 H0 Z" fill="#0A5E4C"/>
      <g id="${id}-vie">${casa(300, 170, 300, 360, "#B8AFA0", "#8A7F70")}<path d="M380 360 L420 400 M420 360 L380 400" stroke="${C.tinta}" stroke-width="7"/></g>
      <g id="${id}-nue" ${oculto}>${casa(300, 170, 300, 360, C.crema, C.coral)}<rect x="360" y="350" width="60" height="60" fill="#9FD8F5" stroke="${C.tinta}" stroke-width="5"/><rect x="480" y="350" width="60" height="60" fill="#9FD8F5" stroke="${C.tinta}" stroke-width="5"/></g>
      ${casa(90, 330, 140, 170, C.crema, C.ladrillo)}${casa(680, 320, 140, 180, C.crema, C.ladrillo)}
      <g transform="translate(720 150)"><g id="${id}-ll"><circle r="44" fill="none" stroke="${C.amarillo}" stroke-width="18"/><path d="M44 0 H150 M120 0 V36 M146 0 V28" stroke="${C.amarillo}" stroke-width="18" stroke-linecap="round"/></g></g>`;
    const tl = [entra(`#${id}-vie`, a + 0.05), aparece(`#${id}-nue`, t), `tl.fromTo("#${id}-nue",{y:-700},{y:0,duration:0.5,ease:"back.out(1.2)"},${r3(t)});`, `tl.set("#${id}-vie",{visibility:"hidden"},${r3(t + 0.5)});`,
      pop(`#${id}-ll`, t + 0.8), `tl.set("#${id}-ll",{scale:0},${r3(a)});`];
    return { svg, tl, sfx: [["whoosh", r3(t)], ["ding", r3(t + 0.85)]] };
  },

  // Persona pensando, con interrogaciones y una moneda en el bocadillo
  "pensando": ({ id, a, d }) => {
    const svg = `${persona(`${id}-p`, 300, 260, C.coral, 2)}
      <circle id="${id}-b1" cx="470" cy="250" r="16" fill="${C.blanco}"/><circle id="${id}-b2" cx="510" cy="200" r="26" fill="${C.blanco}"/>
      <g transform="translate(660 120)"><g id="${id}-bo"><ellipse rx="190" ry="120" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="6"/>
      <text x="-80" y="42" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="120" fill="${C.verde}">?</text>
      <text x="80" y="42" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="120" fill="${C.coral}">€</text></g></g>`;
    const tl = [entra(`#${id}-p`, a + 0.05, "y:120"), pop(`#${id}-b1`, a + 0.4), pop(`#${id}-b2`, a + 0.55), pop(`#${id}-bo`, a + 0.7),
      `tl.fromTo("#${id}-bo",{rotation:-3},{rotation:3,duration:0.5,yoyo:true,repeat:${Math.max(1, Math.round(d * 2))},ease:"sine.inOut"},${r3(a + 1.1)});`];
    return { svg, tl, sfx: [["pop", r3(a + 0.7)]] };
  },

  // Señal de alerta que golpea y vibra
  "alerta": ({ id, a, d, en }) => {
    const t = en(/error|cuidado|ojo|fallo|equivoc|nunca|no /i, 0.25);
    const svg = `${[0, 1].map((k) => `<circle id="${id}-r${k}" style="opacity:0" cx="450" cy="330" r="200" fill="none" stroke="${C.amarillo}" stroke-width="12"/>`).join("")}
      <g transform="translate(450 330)"><g id="${id}-tri"><path d="M0 -230 L230 170 H-230 Z" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="16" stroke-linejoin="round"/>
      <rect x="-22" y="-110" width="44" height="170" rx="22" fill="${C.tinta}"/><circle cy="115" r="26" fill="${C.tinta}"/></g></g>`;
    const tl = [`tl.fromTo("#${id}-tri",{scale:2.2,opacity:0,transformOrigin:"50% 50%"},{scale:1,opacity:1,duration:0.3,ease:"power4.in"},${r3(t)});`,
      `tl.fromTo("#${id}-tri",{rotation:0},{rotation:5,duration:0.06,yoyo:true,repeat:5},${r3(t + 0.3)});`,
      ...[0, 1].map((k) => `tl.fromTo("#${id}-r${k}",{scale:0.9,opacity:1,transformOrigin:"50% 50%"},{scale:1.5,opacity:0,duration:0.8,ease:"power2.out",immediateRender:false},${r3(t + 0.3 + k * 0.25)});`)];
    return { svg, tl, sfx: [["golpe", r3(t + 0.28)]] };
  },

  // Canal de Telegram: el móvil recibe avisos de ayudas nuevas
  "telegram": ({ id, a, d }) => {
    const avisos = [0, 1, 2].map((k) => `<g id="${id}-a${k}"><rect x="290" y="${130 + k * 120}" width="320" height="100" rx="20" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/>
      <circle cx="340" cy="${180 + k * 120}" r="26" fill="#2AABEE"/><path d="M328 ${180 + k * 120} L352 ${170 + k * 120} L346 ${194 + k * 120} Z" fill="${C.blanco}"/>
      <text x="380" y="${174 + k * 120}" font-family="Bricolage" font-weight="800" font-size="30" fill="${C.tinta}">Nueva ayuda</text>
      <rect x="380" y="${188 + k * 120}" width="${190 - k * 30}" height="14" rx="7" fill="#D9D2C5"/></g>`).join("");
    const svg = `<rect x="260" y="20" width="380" height="590" rx="50" fill="${C.tinta}"/><rect x="276" y="60" width="348" height="530" rx="34" fill="${C.crema}"/>${avisos}
      <g transform="translate(720 140)"><g id="${id}-ca"><path d="M-50 30 Q-50 -50 0 -54 Q50 -50 50 30 L66 52 H-66 Z" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6" stroke-linejoin="round"/><circle cy="70" r="16" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/></g></g>`;
    const tl = [...[0, 1, 2].map((k) => `tl.fromTo("#${id}-a${k}",{x:420},{x:0,duration:0.45,ease:"expo.out"},${r3(a + 0.3 + k * 0.45)});`),
      pop(`#${id}-ca`, a + 0.2), `tl.fromTo("#${id}-ca",{rotation:-14},{rotation:14,duration:0.1,yoyo:true,repeat:7,transformOrigin:"50% 0%"},${r3(a + 0.6)});`];
    return { svg, tl, sfx: [0, 1, 2].map((k) => ["ding", r3(a + 0.35 + k * 0.45)]) };
  },

  // Obra: casco, martillo que golpea y ladrillos que se apilan
  "obra": ({ id, a, d, en }) => {
    const t = en(/obra|reform|empresa|albañil|constru/i, 0.3);
    const ladr = [0, 1, 2].flatMap((f) => [0, 1, 2].map((c) => `<rect id="${id}-b${f * 3 + c}" ${oculto} x="${500 + c * 104 - (f % 2) * 52}" y="${500 - f * 56}" width="96" height="48" rx="6" fill="${C.ladrillo}" stroke="${C.ladrilloOsc}" stroke-width="5"/>`)).join("");
    const svg = `<rect x="60" y="550" width="780" height="14" rx="7" fill="${C.crema}"/>${ladr}
      <g transform="translate(240 300)"><g id="${id}-casco"><path d="M-160 60 A160 150 0 0 1 160 60 Z" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="8"/>
      <rect x="-200" y="50" width="400" height="40" rx="20" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="8"/><rect x="-24" y="-90" width="48" height="140" rx="16" fill="#F2B21F"/></g></g>
      <g transform="translate(700 230)"><g id="${id}-mar"><rect x="-14" y="-20" width="28" height="200" rx="12" fill="${C.ladrilloOsc}" stroke="${C.tinta}" stroke-width="5"/>
      <rect x="-70" y="-60" width="140" height="56" rx="10" fill="#6B7A80" stroke="${C.tinta}" stroke-width="6"/></g></g>`;
    const tl = [pop(`#${id}-casco`, a + 0.1),
      ...Array.from({ length: 9 }, (_, k) => [aparece(`#${id}-b${k}`, t + k * 0.1), `tl.fromTo("#${id}-b${k}",{y:-120},{y:0,duration:0.22,ease:"power3.out"},${r3(t + k * 0.1)});`]).flat(),
      pop(`#${id}-mar`, a + 0.3),
      `tl.fromTo("#${id}-mar",{rotation:0,transformOrigin:"50% 90%"},{rotation:-40,duration:0.18,yoyo:true,repeat:5,ease:"power2.in"},${r3(t + 0.2)});`];
    return { svg, tl, sfx: [["pop", r3(t)], ["golpe", r3(t + 0.4)]] };
  },
};
const iconoLadrillosMini = () => `<g transform="translate(-70 -70)">${[0, 1, 2].map((f) => [0, 1].map((c) => `<rect x="${c * 74 + (f % 2) * 30}" y="${f * 36}" width="68" height="30" rx="5" fill="${C.ladrillo}" stroke="${C.ladrilloOsc}" stroke-width="4"/>`).join("")).join("")}</g>`;

// ---------- elegir escena por lo que se dice ----------
const REGLAS = [
  ["denegada", /deneg|rechaz|te la quitan|reintegr|devolver la ayuda|pierdes la ayuda|perdido la ayuda/i],
  ["ventana", /ventan|cristal|carpinter/i],
  ["placas", /placa|solar|fotovolt|autoconsumo/i],
  ["ducha", /bañera|ducha|plato de/i],
  ["ascensor", /ascensor|salvaescal|accesib|rampa|movilidad reducida/i],
  ["humedad", /humedad|moho|gotera|filtraci/i],
  ["etiqueta", /certificado energ|etiqueta energ|letra [a-g]\b|calificaci/i],
  ["termometro", /aisla|calefac|aerotermia|frío|frio|calor|bomba de calor|caldera|térmic|termic/i],
  ["fila", /orden de llegada|por orden|primeros en|se agota|hasta agotar/i],
  ["telegram", /telegram|te avis|avisamos|canal/i],
  ["fotos", /\bfotos?\b/i],
  ["renta", /hacienda|renta|irpf|deduc|desgrav|declaraci/i],
  ["comunidad", /comunidad(?! aut)|vecin|junta|\bacta\b|edificio|fachada/i],
  ["pago", /factura|efectivo|transferencia|pagar|pago|a tu nombre/i],
  ["casa-pueblo", /pueblo|vacía|vacia|rural|casa antigua|rehabilit/i],
  ["calendario", /plazo|cierra|días|dias|termina|último día|ultimo dia|fecha|esperes/i],
  ["lupa-bases", /bases|letra pequeña|convocatoria|bdns|boe|boletín|boletin/i],
  ["lista", /papeles|requisit|document|necesitas|pasos/i],
  ["hucha", /€|euros|dinero|te pueden dar|te dan|ahorr|hasta \d/i],
  ["alerta", /error|cuidado|ojo|fallo|equivoc|nunca|no hagas/i],
  ["obra", /obra|reforma|empresa|albañil|constru/i],
];
const COMODINES = {
  pregunta: ["pensando", "alerta", "obra", "hucha", "calendario", "lista", "casa-pueblo"],
  golpe: ["alerta", "hucha", "calendario", "pensando", "lista"],
  punto: ["lista", "obra", "hucha", "pensando", "alerta", "calendario"],
};

// Devuelve el nombre de la escena animada para s (o null), sin repetir las ya usadas en el reel.
// «evitar»: dibujos de los últimos reels publicados, para que no se parezcan entre sí (se usan solo si no hay otro
// que encaje). «primera»: la escena del gancho, que nunca repite el dibujo inicial de los reels anteriores.
export function elegirVisual(s, usadas, disponibles, evitar = new Set(), primera = false, inicios = new Set(), giro = 0) {
  if (s.visual === false || s.tipo === "cifra" || s.veredicto) return null;
  if (s.tipo === "cta") {
    const v = /telegram/i.test(`${s.texto} ${s.voz}`) ? "telegram" : "movil-comenta";
    return usadas.has(v) ? (usadas.has("movil-comenta") ? null : "movil-comenta") : v;
  }
  const txt = `${s.texto || ""} ${s.voz || ""}`.replace(/\*\*/g, "");
  const coreo = (v) => (v.startsWith("gen-") ? v.split("-").pop() : v);
  const coreosUsadas = new Set([...usadas].map(coreo));
  const ok = (v, estricto) => disponibles[v] && !usadas.has(v) && !(primera && inicios.has(v)) && !(estricto && evitar.has(v))
    && !(estricto && v.startsWith("gen-") && coreosUsadas.has(coreo(v)));  // en un mismo reel, coreografías distintas
  // Candidatas: las hechas a mano que encajan con lo que se dice + las de la biblioteca grande de esos temas.
  // Se baraja según el reel, así que cada vez sale otra aunque el texto se parezca.
  const reglas = REGLAS.filter(([, re]) => re.test(txt)).map(([v]) => v);
  const gen = generadasPara(txt);
  const base = COMODINES[s.tipo] || COMODINES.punto;
  const comodines = [...base, ...generadasPara("obra dinero casa papeles tiempo buscar")];
  const barajar = (l) => l.map((v, k) => [v, ((k + 1) * 2654435761 + giro * 40503) % 1000003]).sort((x, y) => x[1] - y[1]).map(([v]) => v);
  const encajan = barajar([...new Set([...reglas, ...gen])]);
  const pasos = [[encajan, true], [barajar(comodines), true], ...(primera ? [] : [[encajan, false]]), [comodines, false]];
  for (const [lista, estricto] of pasos) for (const v of lista) if (ok(v, estricto)) return v;
  return null;
}
