// Obri, la mascota de Obrayuda: una casita con casco de obra, articulada (hombros, codos, piernas,
// cejas, ojos y boca) para que todos los gestos pasen de uno a otro de forma fluida.
// Dibujo en coordenadas propias (unos 340 x 360, pies en y≈350).
//   obriSVG()                         -> SVG del muñeco (ids con prefijo "o-")
//   animarMascota(escenas, total, r3) -> { html, tl } para reel_hf.mjs
const C = { verde: "#0D7A63", amarillo: "#FFC23D", casco: "#F2B21F", coral: "#FF6B4A", crema: "#FFF4E0", tinta: "#11302A", blanco: "#FFFFFF", mejilla: "#FF9C8A", ladrillo: "#E07A4F", madera: "#C98A4B" };

// ---------- dibujo ----------
// Brazo: hombro en (x,y); el brazo cuelga hacia abajo (+y) y gira con rotate() alrededor del hombro y del codo.
const brazo = (lado, x, y, a0, b0) => `<g transform="translate(${x} ${y})"><g id="o-${lado}s" transform="rotate(${a0})">
  <path d="M0 0 V44" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/>
  <g transform="translate(0 44)"><g id="o-${lado}e" transform="rotate(${b0})">
    <path d="M0 0 V42" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/>
    ${lado === "r" ? `<rect id="o-pulgar" x="-5" y="18" width="11" height="24" rx="5.5" fill="${C.crema}" stroke="${C.tinta}" stroke-width="5" opacity="0"/>` : ""}
    <circle cy="46" r="15" fill="${C.crema}" stroke="${C.tinta}" stroke-width="6"/>
  </g></g></g></g>`;
const ceja = (id, cx) => `<g id="${id}" transform="translate(0 0) rotate(0 ${cx} 198)"><path d="M${cx - 13} 198 H${cx + 13}" stroke="${C.tinta}" stroke-width="6" stroke-linecap="round"/></g>`;
const BOCAS = {
  sonrisa: `<path d="M128 262 Q150 284 172 262" fill="none" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`,
  abierta: `<ellipse cx="150" cy="270" rx="13" ry="16" fill="${C.tinta}"/>`,
  grande: `<path d="M124 258 Q150 296 176 258 Z" fill="${C.tinta}"/><path d="M138 276 Q150 286 162 276" fill="none" stroke="${C.coral}" stroke-width="6" stroke-linecap="round"/>`,
  plana: `<path d="M134 266 H166" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`,
  triste: `<path d="M130 274 Q150 256 170 274" fill="none" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`,
  ladeada: `<path d="M134 270 Q152 266 168 260" fill="none" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`,
};

export function obriSVG() {
  return `<g id="o">
  <g id="o-pi"><path d="M115 312 V340" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/><ellipse cx="108" cy="346" rx="22" ry="11" fill="${C.tinta}"/></g>
  <g id="o-pd"><path d="M185 312 V340" stroke="${C.tinta}" stroke-width="12" stroke-linecap="round"/><ellipse cx="192" cy="346" rx="22" ry="11" fill="${C.tinta}"/></g>
  <rect x="60" y="160" width="180" height="165" rx="26" fill="${C.crema}" stroke="${C.tinta}" stroke-width="7"/>
  <rect x="72" y="292" width="156" height="22" rx="8" fill="${C.ladrillo}"/>
  <path d="M90 300 H118 M134 300 H166 M182 300 H210" stroke="#B85B36" stroke-width="5" stroke-linecap="round"/>
  <path d="M40 176 L150 78 L260 176 Q262 186 250 186 H50 Q38 186 40 176 Z" fill="${C.coral}" stroke="${C.tinta}" stroke-width="7" stroke-linejoin="round"/>
  <g id="o-casco"><path d="M98 92 A52 46 0 0 1 202 92 Z" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/>
    <rect x="84" y="86" width="132" height="16" rx="8" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/><rect x="142" y="46" width="16" height="40" rx="6" fill="${C.casco}"/></g>
  <g id="o-ojos"><ellipse cx="122" cy="224" rx="18" ry="21" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/><ellipse cx="178" cy="224" rx="18" ry="21" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/>
    <g id="o-pupilas"><circle cx="124" cy="227" r="9" fill="${C.tinta}"/><circle cx="180" cy="227" r="9" fill="${C.tinta}"/><circle cx="127" cy="223" r="3" fill="${C.blanco}"/><circle cx="183" cy="223" r="3" fill="${C.blanco}"/></g></g>
  <path id="o-ojosf" opacity="0" d="M106 228 Q122 210 138 228 M162 228 Q178 210 194 228" fill="none" stroke="${C.tinta}" stroke-width="8" stroke-linecap="round"/>
  ${ceja("o-ci", 122)}${ceja("o-cd", 178)}
  <ellipse cx="98" cy="258" rx="13" ry="8" fill="${C.mejilla}"/><ellipse cx="202" cy="258" rx="13" ry="8" fill="${C.mejilla}"/>
  ${Object.entries(BOCAS).map(([k, v]) => `<g id="o-b-${k}" opacity="${k === "sonrisa" ? 1 : 0}">${v}</g>`).join("")}
  ${brazo("l", 66, 222, 12, -8)}${brazo("r", 234, 222, -12, 8)}
</g>`;
}

// ---------- gestos ----------
// brazos: [hombro izq, codo izq, hombro der, codo der] en grados (positivo = sentido horario).
// cejas: [subir izq, girar izq, subir der, girar der] · mirar: [x, y] de las pupilas
export const G = {
  reposo:   { b: [12, -8, -12, 8], boca: "sonrisa", ojos: "normal", cejas: [0, 0, 0, 0], mirar: [0, 0] },
  saluda:   { b: [12, -8, -130, -40], boca: "sonrisa", ojos: "normal", cejas: [-3, 0, -3, 0], mirar: [3, 0] },
  senala:   { b: [12, -8, -100, -12], boca: "sonrisa", ojos: "normal", cejas: [-5, 0, -5, 0], mirar: [6, -2] },
  arriba:   { b: [12, -8, -158, -6], boca: "abierta", ojos: "normal", cejas: [-6, 0, -6, 0], mirar: [4, -6] },
  sorpresa: { b: [140, 25, -140, -25], boca: "abierta", ojos: "grandes", cejas: [-10, -6, -10, 6], mirar: [0, 0] },
  ohno:     { b: [20, -110, -20, 110], boca: "abierta", ojos: "grandes", cejas: [-4, -14, -4, 14], mirar: [0, 2] },
  celebra:  { b: [165, 12, -165, -12], boca: "grande", ojos: "felices", cejas: [-6, 0, -6, 0], mirar: [0, 0] },
  pulgar:   { b: [12, -8, -40, -128], boca: "grande", ojos: "felices", cejas: [-4, 0, -4, 0], mirar: [0, 0] },
  piensa:   { b: [12, -8, 25, 40], boca: "ladeada", ojos: "normal", cejas: [0, 8, -7, -6], mirar: [5, -6] },
  encoge:   { b: [30, 88, -30, -88], boca: "plana", ojos: "normal", cejas: [-8, 0, -8, 0], mirar: [0, 0] },
  triste:   { b: [4, 0, -4, 0], boca: "triste", ojos: "normal", cejas: [0, -12, 0, 12], mirar: [0, 5] },
  trepa:    { b: [170, 0, -125, -35], boca: "plana", ojos: "normal", cejas: [-3, 0, -3, 0], mirar: [0, -6] },
};
const BOCA_IDS = Object.keys(BOCAS).map((k) => `#o-b-${k}`);

export function gestoDe(s, i) {
  if (s.mascota) return s.mascota;
  const t = `${s.texto || ""} ${s.voz || ""}`;
  if (s.tipo === "cta") return "arriba";
  if (s.visual === "denegada" || /deneg|perd|pierd|sin la ayuda|te quedas sin|rechaz/i.test(t)) return s.tipo === "golpe" || s.visual === "denegada" ? "ohno" : "triste";
  if (s.marca === "mal") return "triste";
  if (s.marca === "bien" || s.tipo === "cifra" || ["orden-bien", "hucha", "renta"].includes(s.visual) || /devuelv|ahorr|te dan|consigue/i.test(t)) return i % 2 ? "pulgar" : "celebra";
  if (s.tipo === "pregunta") return i === 0 ? "saluda" : "piensa";
  if (s.tipo === "golpe") return "sorpresa";
  return ["senala", "piensa", "encoge", "senala"][i % 4];
}
const SEGUNDO = { senala: "pulgar", piensa: "encoge", encoge: "senala", celebra: "baila", pulgar: "celebra", saluda: "senala", sorpresa: "ohno", ohno: "triste", triste: "encoge", arriba: "saluda" };

// Adornos de algunos gestos (coordenadas del muñeco)
const ADORNO = {
  sorpresa: (id) => `<g transform="translate(290 40)"><g id="${id}"><circle r="34" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="6"/><rect x="-6" y="-22" width="12" height="28" rx="6" fill="${C.tinta}"/><circle cy="15" r="6" fill="${C.tinta}"/></g></g>`,
  ohno: (id) => `<g transform="translate(248 190)"><g id="${id}"><path d="M0 -18 Q13 4 0 13 Q-13 4 0 -18 Z" fill="#4FB3E8" stroke="${C.tinta}" stroke-width="3"/></g></g>`,
  triste: (id) => `<g transform="translate(108 244)"><g id="${id}"><path d="M0 -14 Q11 4 0 11 Q-11 4 0 -14 Z" fill="#4FB3E8" stroke="${C.tinta}" stroke-width="3"/></g></g>`,
  celebra: (id) => `<g transform="translate(150 120)"><g id="${id}">${[[-120, -60, C.amarillo], [120, -70, C.coral], [-90, -120, "#43D17A"], [100, -130, C.amarillo], [0, -150, C.coral], [-150, 10, "#4FB3E8"], [150, 0, "#43D17A"]].map(([x, y, c], k) => `<g transform="translate(${x} ${y})"><rect id="${id}-${k}" x="-8" y="-14" width="16" height="28" rx="4" fill="${c}"/></g>`).join("")}</g></g>`,
  piensa: (id) => `<g transform="translate(290 40)"><g id="${id}"><circle cx="-38" cy="52" r="9" fill="${C.blanco}"/><circle cx="-20" cy="30" r="14" fill="${C.blanco}"/><circle r="36" fill="${C.blanco}" stroke="${C.tinta}" stroke-width="5"/><text y="18" text-anchor="middle" font-family="Bricolage" font-weight="800" font-size="52" fill="${C.verde}">?</text></g></g>`,
};
const ESCALERA = `<g id="obri-esc" style="visibility:hidden"><g transform="translate(150 350)"><g id="obri-esc-in">
  <path d="M-84 0 V-360 M84 0 V-360" stroke="${C.tinta}" stroke-width="20" stroke-linecap="round"/><path d="M-84 0 V-360 M84 0 V-360" stroke="${C.madera}" stroke-width="10" stroke-linecap="round"/>
  ${[-40, -100, -160, -220, -280, -340].map((y) => `<path d="M-84 ${y} H84" stroke="${C.tinta}" stroke-width="16" stroke-linecap="round"/><path d="M-84 ${y} H84" stroke="${C.madera}" stroke-width="7" stroke-linecap="round"/>`).join("")}
</g></g></g>`;

// ---------- animación ----------
export function animarMascota(escenas, total, r3, semilla = 0) {
  const tl = [];
  const T = (x) => r3(x);
  const rot = (sel, deg, t, dur, ease) => tl.push(`tl.to("${sel}",{attr:{transform:"rotate(${deg})"},duration:${dur},ease:"${ease}"},${T(t)});`);
  const brazos = (b, t, dur = 0.42, ease = "back.out(1.7)") => ["#o-ls", "#o-le", "#o-rs", "#o-re"].forEach((sel, k) => rot(sel, b[k], t + (k % 2) * 0.04, dur, ease));
  let ojosAhora = "normal", bocaAhora = "sonrisa";
  function cara(g, t) {
    if (g.boca !== bocaAhora) {
      tl.push(`tl.to(${JSON.stringify(BOCA_IDS.filter((b) => b !== `#o-b-${g.boca}`))},{opacity:0,duration:0.12},${T(t)});`, `tl.to("#o-b-${g.boca}",{opacity:1,duration:0.12},${T(t + 0.04)});`);
      bocaAhora = g.boca;
    }
    const felices = g.ojos === "felices";
    if (felices !== (ojosAhora === "felices")) tl.push(`tl.to("#o-ojos",{opacity:${felices ? 0 : 1},duration:0.12},${T(t)});`, `tl.to("#o-ojosf",{opacity:${felices ? 1 : 0},duration:0.12},${T(t)});`);
    tl.push(`tl.to("#o-ojos",{scale:${g.ojos === "grandes" ? 1.14 : 1},svgOrigin:"150 224",duration:0.3,ease:"back.out(2)"},${T(t)});`);
    ojosAhora = g.ojos;
    const [ya, ra, yb, rb] = g.cejas;
    tl.push(`tl.to("#o-ci",{attr:{transform:"translate(0 ${ya}) rotate(${ra} 122 198)"},duration:0.3,ease:"power2.out"},${T(t)});`);
    tl.push(`tl.to("#o-cd",{attr:{transform:"translate(0 ${yb}) rotate(${rb} 178 198)"},duration:0.3,ease:"power2.out"},${T(t)});`);
    tl.push(`tl.to("#o-pupilas",{x:${g.mirar[0]},y:${g.mirar[1]},duration:0.3,ease:"power2.out"},${T(t)});`);
  }
  // Pasa a un gesto con anticipación (un pequeño recogerse antes) y rebote al llegar
  function gesto(nombre, t) {
    const g = G[nombre] || G.reposo;
    tl.push(`tl.to("#obri-c",{scaleY:0.95,scaleX:1.03,svgOrigin:"150 350",duration:0.1,ease:"power1.out"},${T(t)});`, `tl.to("#obri-c",{scaleY:1,scaleX:1,svgOrigin:"150 350",duration:0.35,ease:"back.out(3)"},${T(t + 0.1)});`);
    brazos(g.b, t + 0.05);
    cara(g, t + 0.05);
    tl.push(`tl.to("#o-pulgar",{opacity:${nombre === "pulgar" ? 1 : 0},duration:0.1},${T(t + 0.15)});`);
    const ta = t + 0.45;
    if (nombre === "saluda") rot("#o-re", 5, ta, 0.24, "sine.inOut"), tl.push(`tl.to("#o-re",{attr:{transform:"rotate(-40)"},duration:0.24,ease:"sine.inOut",repeat:4,yoyo:true},${T(ta + 0.24)});`);
    if (nombre === "senala" || nombre === "arriba") tl.push(`tl.to("#o-rs",{attr:{transform:"rotate(${g.b[2] + 8})"},duration:0.3,ease:"sine.inOut",repeat:3,yoyo:true},${T(ta)});`);
    if (nombre === "celebra") {
      tl.push(`tl.to(["#o-le","#o-re"],{attr:{transform:"rotate(0)"},duration:0.2,ease:"sine.inOut",repeat:5,yoyo:true},${T(ta)});`);
      tl.push(`tl.to("#obri-c",{y:-40,duration:0.2,ease:"power2.out",repeat:5,yoyo:true},${T(ta)});`);
    }
    if (nombre === "pulgar") tl.push(`tl.to("#obri-c",{rotation:-6,svgOrigin:"150 350",duration:0.25,ease:"sine.inOut",repeat:3,yoyo:true},${T(ta)});`);
    if (nombre === "piensa") tl.push(`tl.to("#o-pupilas",{x:-4,duration:0.5,ease:"sine.inOut",repeat:3,yoyo:true},${T(ta)});`, `tl.to("#o-re",{attr:{transform:"rotate(48)"},duration:0.4,ease:"sine.inOut",repeat:3,yoyo:true},${T(ta)});`);
    if (nombre === "encoge") tl.push(`tl.to("#obri-c",{rotation:5,svgOrigin:"150 350",duration:0.3,ease:"sine.inOut",repeat:1,yoyo:true},${T(ta)});`, `tl.to("#obri-resp",{y:-6,duration:0.25,ease:"sine.inOut",repeat:1,yoyo:true},${T(ta)});`);
    if (nombre === "triste") tl.push(`tl.to("#obri-c",{rotation:-4,scaleY:0.97,svgOrigin:"150 350",duration:0.6,ease:"sine.inOut",repeat:1,yoyo:true},${T(ta)});`);
    if (nombre === "ohno") tl.push(`tl.to("#obri-c",{x:6,duration:0.06,ease:"none",repeat:7,yoyo:true},${T(ta)});`);
    if (nombre === "sorpresa") tl.push(`tl.fromTo("#obri-c",{y:0},{y:-30,duration:0.15,ease:"power2.out",repeat:1,yoyo:true,immediateRender:false},${T(t + 0.05)});`);
    if (nombre === "baila") {
      for (let k = 0; k < 4; k++) {
        const a = k % 2 ? [40, 60, -120, -30] : [120, 30, -40, -60];
        brazos(a, ta + k * 0.3, 0.28, "sine.inOut");
        tl.push(`tl.to("#obri-c",{rotation:${k % 2 ? 6 : -6},svgOrigin:"150 350",duration:0.28,ease:"sine.inOut"},${T(ta + k * 0.3)});`);
      }
      tl.push(`tl.to("#obri-c",{rotation:0,svgOrigin:"150 350",duration:0.25},${T(ta + 1.2)});`);
      cara(G.celebra, t);
    }
    return ta;
  }
  // Caminar de x0 a x1: piernas y brazos alternos, sube y baja con cada paso, inclinado hacia donde va
  function caminar(x0, x1, t) {
    const pasoT = 0.16, pasos = Math.max(2, Math.round(Math.min(1.7, Math.max(0.55, Math.abs(x1 - x0) / 330)) / pasoT)), d = pasos * pasoT, dir = x1 > x0 ? 1 : -1;
    tl.push(`tl.fromTo("#obri-x",{x:${x0}},{x:${x1},duration:${T(d)},ease:"sine.inOut",immediateRender:false},${T(t)});`);
    tl.push(`tl.fromTo("#o-pi",{rotation:20,svgOrigin:"115 312"},{rotation:-20,svgOrigin:"115 312",duration:${pasoT},yoyo:true,repeat:${pasos - 1},ease:"sine.inOut",immediateRender:false},${T(t)});`);
    tl.push(`tl.fromTo("#o-pd",{rotation:-20,svgOrigin:"185 312"},{rotation:20,svgOrigin:"185 312",duration:${pasoT},yoyo:true,repeat:${pasos - 1},ease:"sine.inOut",immediateRender:false},${T(t)});`);
    tl.push(`tl.to(["#o-pi","#o-pd"],{rotation:0,duration:0.12},${T(t + d)});`);
    brazos([28, -15, -2, 12], t, 0.2, "sine.out");
    tl.push(`tl.to("#o-ls",{attr:{transform:"rotate(-4)"},duration:${pasoT},ease:"sine.inOut",repeat:${pasos - 1},yoyo:true},${T(t + 0.2)});`);
    tl.push(`tl.to("#o-rs",{attr:{transform:"rotate(-30)"},duration:${pasoT},ease:"sine.inOut",repeat:${pasos - 1},yoyo:true},${T(t + 0.2)});`);
    tl.push(`tl.fromTo("#obri-salto",{y:0},{y:-12,duration:${r3(pasoT / 2)},yoyo:true,repeat:${pasos * 2 - 1},ease:"sine.inOut",immediateRender:false},${T(t)});`);
    tl.push(`tl.to("#obri-c",{rotation:${dir * 6},svgOrigin:"150 350",duration:0.2,ease:"sine.out"},${T(t)});`, `tl.to("#obri-c",{rotation:0,svgOrigin:"150 350",duration:0.3,ease:"back.out(2)"},${T(t + d)});`);
    tl.push(`tl.to("#o-pupilas",{x:${dir * 7},duration:0.2},${T(t)});`);
    return t + d + 0.1;
  }
  // Brinco en el sitio
  function brinco(t) {
    tl.push(`tl.fromTo("#obri-salto",{y:0},{y:-70,duration:0.17,ease:"power2.out",immediateRender:false},${T(t)});`, `tl.to("#obri-salto",{y:0,duration:0.17,ease:"power2.in"},${T(t + 0.17)});`);
    tl.push(`tl.to("#obri-c",{scaleY:0.86,scaleX:1.1,svgOrigin:"150 350",duration:0.06},${T(t + 0.34)});`, `tl.to("#obri-c",{scaleY:1,scaleX:1,svgOrigin:"150 350",duration:0.35,ease:"back.out(3)"},${T(t + 0.4)});`);
    return t + 0.45;
  }
  // Trepar por la escalera de obra
  function trepar(t, alto = 150) {
    tl.push(`tl.set("#obri-esc",{visibility:"visible"},${T(t)});`, `tl.fromTo("#obri-esc-in",{scaleY:0,svgOrigin:"0 0"},{scaleY:1,svgOrigin:"0 0",duration:0.35,ease:"back.out(1.6)",immediateRender:false},${T(t)});`);
    const t1 = t + 0.3, pasos = 6, pasoT = 0.2;
    for (let k = 0; k < pasos; k++) {
      const a = k % 2 ? [125, 35, -170, 0] : [170, 0, -125, -35];
      brazos(a, t1 + k * pasoT, pasoT, "sine.inOut");
      tl.push(`tl.to("#o-pi",{rotation:${k % 2 ? -25 : 10},svgOrigin:"115 312",duration:${pasoT},ease:"sine.inOut"},${T(t1 + k * pasoT)});`);
      tl.push(`tl.to("#o-pd",{rotation:${k % 2 ? 10 : -25},svgOrigin:"185 312",duration:${pasoT},ease:"sine.inOut"},${T(t1 + k * pasoT)});`);
      tl.push(`tl.to("#obri-salto",{y:${-Math.round(((k + 1) * alto) / pasos)},duration:${pasoT},ease:"power1.inOut"},${T(t1 + k * pasoT)});`);
    }
    cara(G.trepa, t1);
    tl.push(`tl.to(["#o-pi","#o-pd"],{rotation:0,duration:0.15},${T(t1 + pasos * pasoT)});`);
    return t1 + pasos * pasoT + 0.05;
  }

  // Sitios por escena (px hacia la derecha): con dibujo abajo, a la izquierda; si no, pasea
  const libre = (s) => !(s.tipo === "pregunta" || s.tipo === "golpe");
  const RECORRIDOS = [[0, 150, 300, 470], [0, 470, 150, 300], [0, 300, 470, 150]];
  const sitios = RECORRIDOS[Math.floor(semilla / 3) % RECORRIDOS.length];
  let x = 0, usadosAdorno = [];
  const adornos = [];
  // Entrada (cambia de un reel a otro): sube desde abajo, cae desde arriba, entra andando o aparece de un salto
  const entrada = semilla % 4;
  if (entrada === 0) tl.push(`tl.fromTo("#obri-salto",{y:460},{y:0,duration:0.5,ease:"power2.out"},0.25);`);
  if (entrada === 1) tl.push(`tl.fromTo("#obri-salto",{y:-900},{y:0,duration:0.5,ease:"power2.in"},0.25);`);
  if (entrada === 2) { tl.push(`tl.set("#obri-x",{x:-360},0);`); caminar(-360, 0, 0.1); }
  if (entrada === 3) tl.push(`tl.fromTo("#obri-salto",{scale:0,svgOrigin:"150 350"},{scale:1,svgOrigin:"150 350",duration:0.5,ease:"back.out(2.2)"},0.25);`);
  if (entrada !== 2) tl.push(`tl.to("#obri-c",{scaleY:0.86,scaleX:1.1,svgOrigin:"150 350",duration:0.06},0.75);`, `tl.to("#obri-c",{scaleY:1,scaleX:1,svgOrigin:"150 350",duration:0.4,ease:"back.out(3)"},0.81);`);
  // Respira y se balancea siempre; parpadea cada 2,4–3 s
  const ciclos = Math.max(1, Math.floor(total / 0.9));
  tl.push(`tl.fromTo("#obri-resp",{scaleY:1,scaleX:1,rotation:-1.5,svgOrigin:"150 350"},{scaleY:1.035,scaleX:0.985,rotation:1.5,svgOrigin:"150 350",duration:0.45,yoyo:true,repeat:${ciclos * 2 - 1},ease:"sine.inOut"},0);`);
  for (let t = 1.6, k = 0; t < total - 0.3; t += 2.4 + (k++ % 3) * 0.3) tl.push(`tl.to("#o-ojos",{scaleY:0.1,svgOrigin:"150 224",duration:0.07,yoyo:true,repeat:1},${T(t)});`);

  escenas.forEach((e, k) => {
    const s = e.s, fin = e.ini + e.d;
    let t = k ? e.ini + 0.05 : (entrada === 2 ? 1.35 : 0.85);
    const nombre = gestoDe(s, e.i);
    if (k) {
      const objetivo = libre(s) ? sitios[(k * 2 + 1) % sitios.length] : 0;
      t = objetivo !== x ? caminar(x, objetivo, t) : brinco(t);
      x = objetivo;
    }
    if (s.tipo === "cta" && fin - t > 1.9) t = trepar(t);
    const ta = gesto(nombre, t);
    if (ADORNO[nombre]) {
      const id = `obri-a${k}`;
      adornos.push(ADORNO[nombre](id));
      tl.push(`tl.set("#${id}",{visibility:"hidden"},0);`, `tl.set("#${id}",{visibility:"visible"},${T(ta - 0.2)});`, `tl.set("#${id}",{visibility:"hidden"},${T(fin)});`);
      if (nombre === "sorpresa" || nombre === "piensa") tl.push(`tl.fromTo("#${id}",{scale:0,svgOrigin:"0 0"},{scale:1,svgOrigin:"0 0",duration:0.35,ease:"back.out(3)",immediateRender:false},${T(ta - 0.2)});`, `tl.to("#${id}",{y:-10,rotation:6,svgOrigin:"0 0",duration:0.4,ease:"sine.inOut",repeat:3,yoyo:true},${T(ta + 0.15)});`);
      if (nombre === "triste" || nombre === "ohno") tl.push(`tl.fromTo("#${id}",{y:0,opacity:1},{y:${nombre === "ohno" ? 30 : 70},opacity:0,duration:0.9,ease:"power1.in",repeat:2,immediateRender:false},${T(ta - 0.2)});`);
      if (nombre === "celebra") for (let c = 0; c < 7; c++) tl.push(`tl.fromTo("#${id}-${c}",{x:0,y:40,rotation:0},{x:${(c % 2 ? 1 : -1) * (20 + c * 8)},y:${-60 - c * 10},rotation:${180 + c * 40},duration:0.7,ease:"power2.out",immediateRender:false},${T(ta - 0.2)});`, `tl.to("#${id}-${c}",{y:"+=180",duration:0.8,ease:"power1.in"},${T(ta + 0.5)});`);
    }
    // Escena larga: da un paseo y hace un segundo gesto (o, si no puede pasear, solo el segundo gesto)
    if (s.tipo !== "cta" && fin - ta > 2.4) {
      let t2 = ta + 1.3;
      if (libre(s)) {
        const otro = sitios.filter((v) => v !== x)[(k + 1) % 3];
        t2 = caminar(x, otro, t2);
        x = otro;
      }
      if (fin - t2 > 0.9) gesto(SEGUNDO[nombre] || "senala", t2);
    }
  });
  const html = `<div id="obri" class="clip" data-start="0" data-duration="${total}" data-track-index="7" style="z-index:60"><div id="obri-x"><svg viewBox="0 20 340 345">
    ${ESCALERA}<g id="obri-salto"><g id="obri-resp"><g id="obri-c">${obriSVG()}${adornos.join("")}</g></g></g></svg></div></div>\n`;
  return { html, tl };
}
