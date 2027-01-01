// Reel en dibujo 2D con la voz Puck, música y efectos. Uso: node scripts/redes/reel_2d.mjs <guion.json> <carpeta>
// FOTOS="0:0.8,1:0.5" (escena:fracción) saca solo esos fotogramas, para revisar.
import { obriPosado } from "./memes_obri.mjs";
import { createRequire } from "node:module";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.resolve(AQUI, "../..");
const [guionF, salida] = process.argv.slice(2);
const guion = JSON.parse(fs.readFileSync(guionF, "utf8"));
fs.mkdirSync(salida, { recursive: true });
const tmp = fs.mkdtempSync(path.join(salida, ".tmp-"));
const FPS = 30, W = 1080, H = 1920;
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

// la voz es siempre la misma: si no se puede generar, no hay reel (SIN_VOZ=1 solo para revisar dibujos)
let conVoz = false;
if (!process.env.SIN_VOZ) { execFileSync("python3", [path.join(AQUI, "voz_gemini.py"), guionF, tmp], { stdio: ["ignore", "inherit", "inherit"], timeout: 900000 }); conVoz = true; }
// portada (segundos): imagen fija antes de empezar, que también es la miniatura del perfil
// Instagram enseña esta imagen en el perfil y en el inicio antes de reproducir: tiene que ser la primera escena del
// propio vídeo (si es otra imagen, se ve un salto). Y sin marca «@obrayuda» arriba: la tapa el nombre de la cuenta.
const PORTADA = guion.portada || (guion.motor ? 0 : 0.6);
const escenas = []; let t = PORTADA;
for (const [i, s] of guion.escenas.entries()) {
  if (!s.amb) s.amb = s.tipo === "cta" ? ["fiesta", "calor"] : /€|euros|deducci|desgrav|renta|ahorr/i.test(s.voz) ? ["monedas", "calor"] : /frío|fría|calefac/i.test(s.voz) ? ["viento"] : i ? [] : ["golpe"];
  const mp3 = path.join(tmp, `e${i}.mp3`), hayVoz = conVoz && fs.existsSync(mp3);
  const n = s.voz.split(/\s+/).length;
  const d = Math.max(hayVoz ? dur(mp3) + 0.12 : n / 2.7 + 0.5, s.min || 1.8);
  let pal = hayVoz ? JSON.parse(fs.readFileSync(path.join(tmp, `e${i}.json`), "utf8")) : [];
  if (!pal.length) pal = s.voz.split(/\s+/).map((w, k) => ({ w, ini: 0.1 + k * (d - 0.4) / n, fin: 0.1 + (k + 1) * (d - 0.4) / n }));
  escenas.push({ ...s, a: t, d, pal, mp3: hayVoz ? mp3 : null }); t += d;
}
const total = t;

// arriba va solo la idea clave (dos o tres palabras); lo que se dice va en los subtítulos.
// Los guiones traen «titular»; en los reels que se crean solos (ayudas y noticias) se saca de aquí.
const titular = (s) => {
  if (s.titular !== undefined) return s.titular;
  if (s.tipo === "cta") return "";  // ya está el cartel de «Comenta…»
  const negrita = [...String(s.texto).matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]).join(" ");
  if (negrita && negrita.length <= 28) return `**${negrita}**`;
  if (s.veredicto) return "¿**Mito** o verdad?";
  if (s.tipo === "cifra") return "Puedes **recibir**";
  const x = `${s.texto} ${s.voz}`.toLowerCase();
  return /plazo|cierra|días|hasta el \d/.test(x) ? "El **plazo**" : /document|papel/.test(x) ? "Los **papeles**" : /certificad/.test(x) ? "El **certificado**"
    : s.tipo === "pregunta" ? "¿Vas a **reformar**?" : "**Requisito**";
};

// Portada de los reels de ayudas (escena con «cubierta»): cuánto, para qué y para quién. Se queda toda la primera
// escena, para que la imagen del perfil sea la del propio vídeo y no haya salto.
const cubiertaHTML = (c) => {
  if (!c) return "";
  const e = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const rayos = Array.from({ length: 18 }, (_, k) => `<path d="M0 0 L-130 -1900 L130 -1900 Z" fill="#108A71" transform="rotate(${k * 20})"/>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#0D7A63"/><g transform="translate(540 1230)"><g id="cr">${rayos}</g></g>
    <ellipse cx="540" cy="1498" rx="230" ry="30" fill="#11302A" opacity=".3"/><g transform="translate(${540 - 150 * 1.6} ${1500 - 350 * 1.6}) scale(1.6)"><g id="co">${obriPosado("fiesta")}</g></g><g id="cm" opacity="0">${Array.from({ length: 6 }, () => `<g><circle r="30" fill="#FFC23D" stroke="#11302A" stroke-width="7"/><text y="14" font-size="40" text-anchor="middle" fill="#11302A">€</text></g>`).join("")}</g></svg>
  <div class="ct"><div class="h">${c.cifra ? "Hasta" : "Nueva"}</div><div class="n${c.cifra ? "" : " s"}">${c.cifra ? e(c.cifra) : "ayuda"}</div>
    <div class="p">${e(c.para)}</div><div class="q">${e(c.quien)}</div>${c.plazo ? `<div class="f">${e(c.plazo)}</div>` : ""}</div>`;
};
const fuente = (f) => fs.readFileSync(path.join(RAIZ, "web", "fonts", f)).toString("base64");
const html = `<html><head><meta charset="utf-8"><style>
@font-face{font-family:Bricolage;font-weight:800;src:url(data:font/woff2;base64,${fuente("bricolage-grotesque.woff2")})}
@font-face{font-family:NunitoS;font-weight:800;src:url(data:font/woff2;base64,${fuente("bricolage-grotesque.woff2")})}
@font-face{font-family:Bric;font-weight:800;src:url(data:font/woff2;base64,${fuente("bricolage-grotesque.woff2")})}
body{margin:0;width:${W}px;height:${H}px;overflow:hidden;font-family:Bric;font-weight:800;color:#fff}
#c{position:absolute;inset:0}
#tit{position:absolute;left:50px;right:50px;top:215px;font-size:92px;line-height:1.02;letter-spacing:-2px;text-align:center;text-transform:uppercase;text-shadow:0 8px 30px rgba(0,0,0,.6);-webkit-text-stroke:14px #11302A;paint-order:stroke fill}
#tit em{font-style:normal;color:#FFC23D}
#cub{position:absolute;inset:0;display:none;text-transform:uppercase;text-align:center}#cub svg{position:absolute;inset:0}
#es{position:absolute;left:0;right:0;display:none;text-align:center}#es span{background:#FFC23D;color:#11302A;border-radius:60px;padding:8px 34px;font-size:48px;text-transform:uppercase}
.ct{position:absolute;left:50px;right:50px;top:285px;line-height:1.02;text-shadow:0 6px 24px rgba(0,0,0,.45)}
.ct .h{font-size:80px}.ct .n{font-size:230px;letter-spacing:-8px;color:#FFC23D;white-space:nowrap}.ct .n.s{font-size:130px;letter-spacing:-3px;white-space:normal}
.ct .p{font-size:88px;letter-spacing:-2px;margin-top:6px}
.ct .q,.ct .f{display:table;margin:34px auto 0;padding:14px 36px;border-radius:60px;font-size:54px;text-shadow:none}
.ct .q{background:#FFC23D;color:#11302A}.ct .f{background:#FF6B4A;margin-top:20px}
#sub{position:absolute;left:60px;right:120px;top:1550px;text-align:center;font-size:76px;line-height:1.15;text-transform:uppercase}
#sub span{display:inline-block;margin:0 .1em;padding:0 .12em;border-radius:16px;-webkit-text-stroke:12px #000;paint-order:stroke fill}
#sub span.on{background:#FFC23D;color:#11302A;-webkit-text-stroke:0}
#barra{position:absolute;left:0;top:0;height:12px;background:#FFC23D} #flash{position:absolute;inset:0;background:#fff;opacity:0}
</style></head><body><div id="c"></div><div id="cub">${cubiertaHTML(escenas[0].cubierta)}</div><div id="barra"></div>${!escenas[0].cubierta && !guion.noticia ? '<div id="es"><span>En España</span></div>' : ""}<div id="tit"></div><div id="sub"></div><div id="flash"></div>
<script type="module" src="/escena.js"></script></body></html>`;

const nav = await chromium.launch();
const pag = await nav.newPage({ viewport: { width: W, height: H } });
pag.on("pageerror", (e) => { console.error("Error en la escena:", e.message); process.exit(1); });
await pag.route("http://reel.local/**", (r) => {
  const u = new URL(r.request().url()).pathname;
  if (u === "/") return r.fulfill({ contentType: "text/html", body: html });
  const f = path.join(AQUI, u === "/escena.js" ? guion.motor || "escena2d.js" : u.slice(1));
  if (!f.startsWith(AQUI + path.sep)) return r.abort();
  return r.fulfill({ contentType: f.endsWith(".jpg") ? "image/jpeg" : "text/javascript", body: fs.readFileSync(f) });
});
await pag.goto("http://reel.local/");
await pag.waitForFunction(() => window.listo);
// para que no se repitan los dibujos, se evitan los de los 12 últimos reels publicados
const publicadas = path.join(RAIZ, "docs/redes/publicadas");
const evitar = fs.existsSync(publicadas) ? fs.readdirSync(publicadas).filter((d) => d.includes("reel") && path.resolve(publicadas, d) !== path.resolve(salida)).sort().slice(-90)
  .flatMap((d) => { try { return JSON.parse(fs.readFileSync(path.join(publicadas, d, "visuales.json"), "utf8")); } catch { return []; } }).filter(Boolean) : [];
const elegidos = await pag.evaluate(([x, g, extra]) => window.preparar(x, g, extra), [escenas.map((e) => [e.a, e.d]),
  escenas.map(({ tipo, texto, voz, palabra, visual, pal, cifra, pie, veredicto, comentario, banner, abajo, marca, escena, dibujo, dinero }) => ({ tipo, texto, voz, palabra, visual, pal, cifra, pie, veredicto, comentario, banner, abajo, marca, escena, dibujo, dinero })),
  { evitar, noticia: guion.noticia ? guion.rotulo || "NUEVA AYUDA PARA OBRAS · OBRAYUDA.ES" : "" }]);
console.log("Dibujos:", elegidos.filter((v) => v.startsWith("d:")).map((v) => v.slice(2)).join(", "));
fs.writeFileSync(path.join(salida, "visuales.json"), JSON.stringify(elegidos) + "\n");

const marca = (s) => s.replace(/ (?=[%€])/g, "\u00a0").replace(/\*\*(.+?)\*\*/g, "<em>$1</em>");
const fotograma = (t) => pag.evaluate(({ t, esc, total, portada, fija }) => {
  // en la portada se ve la primera escena ya montada (con su titular), sin subtítulos
  const cubierta = t < portada, i = window.pintar(cubierta && fija ? esc[0].a + fija : t), s = esc[i], lt = cubierta && fija ? fija : Math.max(0, t - s.a);
  const k = Math.min(1, lt / 0.25), tit = document.getElementById("tit");
  tit.innerHTML = s.titulo; const n = tit.textContent.length; tit.style.fontSize = n > 24 ? "100px" : n > 14 ? "118px" : "136px"; tit.style.transform = `scale(${1 + 0.25 * (1 - k) ** 2})`; tit.style.opacity = i ? k : 1;
  let g = []; const grupos = [];
  for (const p of s.pal) { g.push(p); if (g.length === 3 || /[.,?!]$/.test(p.w)) { grupos.push(g); g = []; } }
  if (g.length) grupos.push(g);
  const actual = [...grupos].reverse().find((x) => x[0].ini <= lt) || grupos[0];
  const activa = [...actual].reverse().find((p) => p.ini <= lt);
  document.getElementById("sub").innerHTML = actual.map((p) => `<span class="${p === activa ? "on" : ""}">${p.w}</span>`).join("");
  document.getElementById("barra").style.width = `${100 * t / total}%`;
  document.getElementById("flash").style.opacity = i ? Math.max(0, 0.45 - lt * 3) : 0;
  for (const x of ["tit", "sub", "barra"]) document.getElementById(x).style.visibility = cubierta && !(fija && x === "tit") ? "hidden" : "visible";
  tit.style.top = cubierta ? "300px" : "215px";  // el perfil de Instagram recorta 240 px por arriba
  const es = document.getElementById("es");  // en los reels generales se ve desde el primer segundo que es para España
  if (es) { es.style.display = i ? "none" : "block"; es.style.top = cubierta ? "205px" : "122px"; }
  const cub = document.getElementById("cub"), conCub = !i && cub.childElementCount > 0;
  cub.style.display = conCub ? "block" : "none";
  if (conCub) {
    tit.style.visibility = "hidden";
    // El primer fotograma (la foto del perfil) está completo y quieto; enseguida todo se mueve desde ahí, sin saltos
    const u = Math.max(0, t - 0.3), salto = Math.abs(Math.sin(u * 4.5));
    document.getElementById("cr").setAttribute("transform", `rotate(${u * 9})`);
    document.getElementById("co").setAttribute("transform", `translate(0 ${-salto * 40}) rotate(${Math.sin(u * 4.5) * 5} 150 350)`);
    const n = cub.querySelector(".n"); n.style.transform = `scale(${1 + 0.07 * Math.abs(Math.sin(u * 3.2))})`;
    cub.querySelectorAll(".q,.f").forEach((x, k) => { x.style.transform = `translateX(${Math.sin(u * 3 + k * 2) * Math.min(1, u) * 16}px)`; });
    const m = document.getElementById("cm"); m.setAttribute("opacity", Math.min(1, u * 3));
    [...m.children].forEach((x, k) => x.setAttribute("transform", `translate(${k % 2 ? 1000 - k * 18 : 80 + k * 18} ${560 + ((u * 420 + k * 210) % 1000)}) rotate(${u * 120 + k * 60})`));
  }
}, { t, esc: escenas.map((e) => ({ a: e.a, pal: e.pal, titulo: marca(titular(e)) })), total, portada: PORTADA, fija: guion.motor ? 0 : Math.min(1.2, escenas[0].d * 0.6) });

// «miniatura»: la foto del perfil va aparte (portada.jpg) y el vídeo empieza directamente en la primera escena
if (guion.miniatura) { await fotograma(-1); await pag.screenshot({ path: path.join(salida, "portada.jpg"), type: "jpeg", quality: 92 }); }

if (process.env.FOTOS) {
  for (const [k, x] of process.env.FOTOS.split(",").entries()) {
    const [i, f] = x.split(":").map(Number); await fotograma(escenas[i].a + escenas[i].d * f);
    await pag.screenshot({ path: path.join(salida, `foto${String(k).padStart(2, "0")}.jpg`), quality: 85, type: "jpeg" });
  }
  await nav.close(); console.log("Fotos listas"); process.exit(0);
}

// vídeo sin sonido, fotograma a fotograma
const mudo = path.join(tmp, "mudo.mp4");
const [sonidos, visuales] = await pag.evaluate(() => [window.sonidos || [], window.visualesSonido || []]);
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", mudo], { stdio: ["pipe", "inherit", "inherit"] });
const nf = Math.round(total * FPS), t0 = Date.now();
for (let n = 0; n < nf; n++) {
  await fotograma(n / FPS);
  const img = await pag.screenshot({ type: "jpeg", quality: 90 });
  if (!ff.stdin.write(img)) await new Promise((ok) => ff.stdin.once("drain", ok));
  if (n % 100 === 0) console.error(`${n}/${nf} fotogramas · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
ff.stdin.end(); await new Promise((ok) => ff.on("close", ok));
await nav.close();

// sonido: voz + música y efectos (sonido.py); la música se agacha cuando habla la voz
const datos = path.join(tmp, "amb.json"), fx = path.join(tmp, "fx.wav");
fs.writeFileSync(datos, JSON.stringify({ total, pops: sonidos, escenas: escenas.map((e, i) => ({ a: e.a, d: e.d, amb: e.amb || [], visual: e.cubierta ? { tipo: "cubierta", dinero: !!e.cubierta.cifra } : visuales[i] })) }));
execFileSync("python3", [path.join(AQUI, "sonido.py"), datos, fx], { stdio: "inherit" });
const conVozF = escenas.filter((e) => e.mp3);
const entradas = ["-i", mudo, "-i", fx, "-i", path.join(tmp, "fx-musica.wav")];
conVozF.forEach((e) => entradas.push("-i", e.mp3));
const filtros = conVozF.map((e, k) => { const ms = Math.round((e.a + 0.1) * 1000); return `[${k + 3}:a]aresample=44100,adelay=${ms}|${ms}[v${k}]`; });
if (conVozF.length) filtros.push(`${conVozF.map((_, k) => `[v${k}]`).join("")}amix=inputs=${conVozF.length}:normalize=0,volume=1.45,apad,atrim=0:${total.toFixed(2)},asplit=2[voz][guia]`, "[2:a][guia]sidechaincompress=threshold=0.04:ratio=5:attack=20:release=300[mus]", "[voz][mus][1:a]amix=inputs=3:normalize=0,apad,atrim=0:" + total.toFixed(2) + ",alimiter=limit=0.95[a]");
else filtros.push(`[1:a][2:a]amix=inputs=2:normalize=0,apad,atrim=0:${total.toFixed(2)}[a]`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...entradas, "-filter_complex", filtros.join(";"),
  "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", path.join(salida, "reel.mp4")]);
fs.copyFileSync(fx, path.join(salida, "fx.wav"));  // efectos sin música ni voz, para validar_reel.py (que lo borra)
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Reel listo: ${total.toFixed(1)} s · voz ${conVoz ? "sí" : "no"}`);
