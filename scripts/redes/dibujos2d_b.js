// Variantes 2, 3 y 4 de cada concepto (segunda tanda)
import { utiles } from "./dibujos2d_u.js";

export function variantesB(h) {
  const { p, t, r, c, d, raya, lineas, casa, persona, check, cruz, euro, C, txt, azar, G, AZ2, MAD, PIEL, GRIS, VE,
    vaiven, hoja, pantalla, movil, sol, gotas, fila, moneda, arbol, lupa, billete, saco, escalera, casco, cono, bocadillo, llave, sobre, reloj, llama, copo, mano } = utiles(h);
  const ventana = (w, a, marco, vidrio) => `${r(-w / 2, -a / 2, w, a, marco)}${r(-w / 2 + 30, -a / 2 + 30, w - 60, a - 60, vidrio, 8)}${raya(`M0 ${-a / 2 + 20} V${a / 2 - 20}`, marco, 22)}`;
  const aire = (x, y) => fila([0, 1, 2], (k) => raya(`M${x + ((t * 120 + k * 60) % 140)} ${y + k * 80} q35 -28 70 0 t70 0`, AZ2, 11));
  const panel = (w, a) => `${r(-w / 2, -a / 2, w, a, "#2B5A9A", 8)}${raya(`M${-w / 6} ${-a / 2} V${a / 2} M${w / 6} ${-a / 2} V${a / 2} M${-w / 2} 0 H${w / 2}`, AZ2, 6)}`;
  return {
    "desglose": [
      () => p(0, 0, 0, c(0, 0, 230, "#fff") + d("M0 0 V-230 A230 230 0 0 1 199 115 Z", C.coral) + d("M0 0 L199 115 A230 230 0 0 1 -199 115 Z", C.amarillo) + d("M0 0 L-199 115 A230 230 0 0 1 0 -230 Z", "#43D17A")) + p(1, 300, -200, bocadillo(230, "material")) + p(2, -300, -200, bocadillo(230, "mano obra")) + p(3, 0, 270, bocadillo(150, "IVA")),
      () => p(0, -190, 0, hoja(300, 420, "", 0) + txt("TODO", 0, -40, 66, C.coral) + txt("INCLUIDO", 0, 40, 50, C.coral) + `<g transform="translate(0 130) scale(.8)">${cruz}</g>`, -6) + p(1, 190, 0, hoja(300, 420, "PARTIDAS", 6) + `<g transform="translate(90 160) scale(.8)">${check}</g>`, 6),
      () => fila([["Ventanas", "#4FB3E8"], ["Tejado", C.coral], ["Pintura", C.amarillo], ["Total", "#43D17A"]], ([s, col], k) => p(k, 0, -210 + k * 140, r(-340, -56, 680, 112, "#fff") + c(-270, 0, 34, col) + txt(s, -80, 20, 54) + txt("€", 260, 22, 60, VE))),
    ],
    "tarjeta": [
      () => p(0, 0, 0, r(-290, -180, 580, 360, "#2B5A9A", 36) + r(-230, -100, 110, 80, C.amarillo, 14) + r(-290, 100, 580, 0, "#fff", 0) + lineas(-230, 40, 460, 1) + txt("**** 2026", -40, 120, 56, "#fff") + c(190, -100, 40, C.coral) + c(230, -100, 40, C.amarillo)) + p(1, 250, 170, check),
      () => p(0, -100, 0, movil(txt("PAGO", 0, -180, 50) + `<g transform="translate(0 -40) scale(1.6)">${check}</g>` + txt("€", 0, 160, 110, VE))) + p(1, 190, 40, r(-80, -200, 160, 400, C.tinta, 30) + fila([0, 1, 2], (k) => raya(`M${-30 - k * 26} ${-60 - k * 20} q${-30} ${60 + k * 20} 0 ${120 + k * 40}`, "#fff", 10))),
      () => fila([[-220, "#4FB3E8"], [220, C.coral]], ([x, col], k) => p(k, x, 70, persona(col))) + p(2, 0 + vaiven(2.2, 90), -110, r(-130, -84, 260, 168, C.amarillo, 22) + r(-95, -40, 64, 48, G, 8) + raya("M-95 48 H90", C.tinta, 12)) + p(3, 0, 190, bocadillo(300, "con rastro")),
    ],
    "no-efectivo": [
      () => p(0, 0, 60, d("M-260 -20 Q-200 -80 -100 -40 L120 -30 Q180 -20 140 30 L-20 40 L180 60 L300 -20 Q350 -20 320 30 L180 140 H-120 L-260 90 Z", PIEL)) + p(1, -20, -110, billete(330, 170), -12) + p(2, 190, -170, cruz),
      () => p(0, 0, 0, c(0, 0, 270, "#fff") + billete(330, 180) + `<circle r="270" fill="none" stroke="${C.rojo}" stroke-width="44"/>` + raya("M-190 -190 L190 190", C.rojo, 44)),
      () => p(0, -200, 40, r(-160, -140, 320, 280, GRIS) + r(-190, -190, 380, 60, G) + txt("€", 0, 50, 140, "#fff")) + p(1, 200, 0, hoja(300, 440, "FACTURA", 6)) + p(2, -200, 210, cruz) + p(3, 200, 250, check),
    ],
    "transferencia": [
      () => p(0, -270, 40, persona("#4FB3E8")) + p(1, 260, 50, r(-130, -80, 260, 190, C.crema, 6) + d("M-160 -80 L0 -190 L160 -80 Z", C.amarillo) + fila([-70, 0, 70], (x) => r(x - 18, -40, 36, 130, "#fff", 4))) + fila([0, 1, 2, 3], (k) => { const f = (t * 0.5 + k / 4) % 1; return `<circle cx="${-160 + f * 270}" cy="60" r="18" fill="${C.amarillo}" ${""}/>`; }) + p(2, 0, -190, bocadillo(350, "transferencia")),
      () => p(0, 0, 0, pantalla(txt("BANCO", 0, -130, 56, VE) + r(-220, -90, 440, 70, "#EEF1F2") + txt("Justificante", -40, -42, 40) + txt("✓", 160, -40, 56, VE) + r(-220, 0, 440, 70, "#EEF1F2") + txt("Pago obra", -40, 48, 40) + txt("€", 160, 50, 50) + r(-90, 90, 180, 44, VE, 10))) + p(1, 310, -240, moneda(60)),
      () => p(0, -60, 0, hoja(380, 520, "JUSTIFICANTE", 4) + `<g transform="translate(0 150) scale(1.2)">${check}</g>`) + p(1, 260, -120 + vaiven(2.5), sobre(200)) + p(2, -290, 160, moneda(64)),
    ],
    "ventana-fria": [
      () => p(0, -60, 0, ventana(420, 500, MAD, "#1B3560") + fila([0, 1, 2, 3, 4, 5, 6], (k) => copo(-150 + azar(k) * 300, -200 + ((t * 90 + k * 70) % 400), 20))) + p(1, 260, 100, persona(C.coral) + raya("M-60 30 Q0 60 60 30", C.amarillo, 26)),
      () => p(0, -120, 0, ventana(400, 480, "#8A6A5A", "#35586E") + raya("M-160 -190 L-60 -60 L-110 20 M70 60 L140 170", "#fff", 8)) + aire(-340, -100) + p(1, 250, 0, r(-55, -230, 110, 400, "#fff", 55) + r(-14, 0 + vaiven(3, 20), 28, 130, "#4FB3E8", 14) + c(0, 170, 70, "#4FB3E8")),
      () => p(0, 0, -10, ventana(520, 480, MAD, "#1B3560")) + p(1, -240, 0, d("M-90 -270 H60 Q-10 0 60 260 H-90 Z", C.coral)) + p(2, 240, 0, d("M90 -270 H-60 Q10 0 -60 260 H90 Z", C.coral)) + aire(-140, -80),
    ],
    "ventana-nueva": [
      () => p(0, -170, 0, ventana(300, 420, "#8A6A5A", "#35586E") + raya("M-100 -120 L-30 -40 L-70 40", "#fff", 8)) + p(1, 0, 0, raya("M-35 0 H35 M10 -26 L38 0 L10 26", C.amarillo, 18)) + p(2, 190, 0, ventana(300, 420, "#fff", "#FFD98A") + raya("M-100 -80 L-50 -140", "#fff", 12)) + p(3, 190, 250, check),
      () => p(0, 0, 0, ventana(420, 500, "#fff", AZ2) + sol(100, -110, 0.5)) + p(1, -300, 60, persona("#4FB3E8") + casco(0, -100)) + p(2, 270, 40 + vaiven(2.5), r(-60, -100, 120, 200, C.amarillo, 16) + txt("2x", 0, 20, 62)),
      () => fila([-250, 0, 250], (x, k) => p(k, x, 0, ventana(210, 320, "#fff", ["#35586E", AZ2, "#FFD98A"][k]) + txt(["1", "2", "3"][k], 0, 230, 70, "#fff"))) + p(3, 0, -240, bocadillo(330, "¿cuál pones?")),
    ],
    "capas-pared": [
      () => p(0, 0, 20, r(-280, -90, 560, 300, "#B85B36", 8) + fila([0, 1, 2, 3], (k) => raya(`M-275 ${-30 + k * 62} H275`, "#8A3F22", 7)) + d("M-330 -90 L0 -300 L330 -90 Z", C.coral)) + p(1, -350 + Math.min(70, t * 90), 60, r(-40, -150, 80, 300, C.amarillo, 30)) + p(2, 350 - Math.min(70, t * 90), 60, r(-40, -150, 80, 300, C.amarillo, 30)),
      () => p(0, -80, 0, r(-260, -250, 420, 500, C.crema, 8)) + fila([0, 1, 2], (k) => p(k + 1, -180 + k * 130, -40 + k * 25, r(-58, -200, 116, 400, C.amarillo, 26) + raya("M-30 -150 q60 40 0 80 t0 80 t0 80", "#E0A21F", 10))) + p(4, 290, 90, persona(VE) + casco(0, -100)),
      () => p(0, 0, 0, casa(440)) + p(1, 0, 40, `<path d="M-270 -70 L0 -270 L270 -70 V200 H-270 Z" fill="none" stroke="${C.amarillo}" stroke-width="30" stroke-dasharray="60 30" stroke-dashoffset="${-t * 60}" stroke-linejoin="round"/>`) + p(2, 310, -220, bocadillo(230, "aislada")),
    ],
    "tejado-corte": [
      () => p(0, 0, 110, r(-280, -60, 560, 230, C.crema) + d("M-350 -60 L0 -300 L350 -60 Z", C.coral)) + fila([0, 1, 2, 3, 4], (k) => p(k + 1, -200 + k * 100, -40, r(-48, -26, 96, 52, C.amarillo, 20))) + p(6, 0, 110, persona("#4FB3E8").replace("Z", "Z")),
      () => p(0, -40, 90, casa(440)) + p(1, 240, -130, escalera(0, 330, 340)) + p(2, 220, -150 + vaiven(2), persona(VE) + casco(0, -100)) + p(3, -300, -220, copo(0, 0, 55)),
      () => p(0, 0, 60, d("M-380 120 L0 -220 L380 120 Z", "#A5482E") + d("M-250 120 L0 -100 L250 120 Z", C.crema) + raya("M-300 80 L0 -185 L300 80", C.amarillo, 40)) + fila([-120, 0, 120], (x, k) => p(k + 1, x, -220 - ((t * 60 + k * 30) % 60), raya("M0 40 q-20 -20 0 -40 t0 -40", C.coral, 14))) + p(4, 0, 90, llama(0, 0, 0.55)),
    ],
    "termostato": [
      () => p(0, -110, 0, hoja(390, 540, "FACTURA LUZ", 4) + fila([0, 1, 2, 3], (k) => r(-150 + k * 82, 230 - (60 + k * 40), 56, 60 + k * 40, k === 3 ? C.coral : G, 8))) + p(1, 220, -60, bocadillo(200, "¡€€€!")) + p(2, 250, 150, persona(C.coral)),
      () => p(0, 0, 0, r(-230, -260, 460, 520, "#fff", 40) + r(-180, -210, 360, 200, C.tinta) + txt(`${19 + Math.floor(t * 1.4) % 5} °C`, 0, -80, 100, C.amarillo) + c(-90, 110, 62, C.coral) + c(90, 110, 62, "#4FB3E8") + txt("+", -90, 134, 70, "#fff") + txt("−", 90, 134, 70, "#fff")),
      () => p(0, -200, 40, r(-55, -260, 110, 420, "#fff", 55) + r(-14, -200 + Math.abs(vaiven(1.5, 120)), 28, 300 - Math.abs(vaiven(1.5, 120)), C.coral, 14) + c(0, 180, 75, C.coral)) + p(1, 150, -90, moneda(90)) + p(2, 250, 110, moneda(66)) + p(3, 90, 180, moneda(46)),
    ],
    "sofa-manta": [
      () => p(0, 0, 30, persona("#4FB3E8").replace("", "")) + p(1, 0, 90, d("M-190 -20 Q0 -70 190 -20 L230 190 H-230 Z", C.coral) + raya("M-150 60 H150 M-170 130 H170", C.amarillo, 16)) + p(2, -290, -150, copo(0, 0, 70)) + p(3, 290, -60, copo(0, 0, 50)) + p(4, 250, 140, r(-55, -60, 110, 120, "#fff") + raya("M55 -30 q50 30 0 60", C.tinta, 10) + raya(`M-20 -90 q-20 -30 0 -55`, "#fff", 10)),
      () => p(0, -80, 20, r(-270, -240, 500, 480, "#35586E") + r(-200, -170, 190, 200, "#1B3560") + copo(-105, -70, 46) + persona(C.amarillo)) + p(1, 260, 100, r(-60, -120, 120, 240, "#fff", 26) + llama(0, 0, 0.45)),
      () => p(0, 0, 120, r(-190, -110, 380, 190, C.tinta) + llama(-60, 0, 0.7) + llama(60, 10, 0.55) + r(-230, -150, 460, 50, MAD) + r(-230, 70, 460, 40, G)) + p(1, -300, 60, persona(C.coral)) + p(2, 0, -210, bocadillo(260, "¡qué frío!")),
    ],
    "placas": [
      () => p(0, 260, -200, sol(0, 0)) + fila([0, 1, 2], (k) => p(k + 1, -270 + k * 220, 60, `<g transform="skewX(-14)">${panel(190, 230)}</g>` + raya("M0 115 V190", GRIS, 18))) + p(4, -250, -180, bocadillo(230, "gratis ☀")),
      () => p(0, -60, 100, d("M-330 90 L0 -200 L330 90 Z", C.coral)) + fila([[-130, 30], [0, -80], [130, 30]], ([x, y], k) => p(k + 1, x, y, panel(150, 90))) + p(4, 260, -200, sol(0, 0, 0.8)) + p(5, -320, 180, moneda(56)),
      () => p(0, -250, -40, panel(260, 300)) + p(1, 260, 80, casa(230)) + fila([0, 1, 2, 3], (k) => { const f = (t * 0.6 + k / 4) % 1; return `<path transform="translate(${-90 + f * 220} ${-20 + f * 60})" d="M8 -30 L-18 6 H0 L-8 30 L18 -6 H0 Z" fill="${C.amarillo}"/>`; }) + p(2, -240, -260, sol(0, 0, 0.55)),
    ],
    "bombilla": [
      () => p(0, 0, 0, fila([["A", "#2DB36F", 200], ["B", "#8CC63F", 260], ["C", C.amarillo, 320], ["D", "#F59E42", 380], ["E", C.coral, 440]], ([s, col, w], k) => d(`M-260 ${-250 + k * 100} h${w} l45 40 l-45 40 h${-w} Z`, col) + txt(s, -215, -188 + k * 100, 56, "#fff"))),
      () => p(0, -80, 20, casa(380)) + p(1, 250, -120, c(0, 0, 100, C.amarillo, `opacity="${0.7 + vaiven(4, 0.3)}"`) + txt("⚡", 0, 34, 100)) + p(2, 260, 160, arbol(0, -20)),
      () => p(0, 0, 0, fila([[-220, "kWh"], [0, "↓"], [220, "€"]], ([x, s], k) => `<g transform="translate(${x} ${vaiven(3 + k, 14)})">${c(0, 0, 100, ["#4FB3E8", "#43D17A", C.amarillo][k])}${txt(s, 0, 28, 76)}</g>`)) + p(1, 0, -220, bocadillo(300, "gasta menos")) + p(2, 0, 220, raya("M-300 0 H300", "#fff", 14)),
    ],
    "aerotermia": [
      () => p(0, -190, 40, r(-120, -230, 240, 440, "#fff", 40) + c(0, -100, 56, AZ2) + txt("45°", 0, -82, 46) + lineas(-60, 20, 120, 3, 40)) + p(1, 180, 90, casa(280)) + p(2, 30, -40, raya("M-90 60 H0 V-40 H80", C.coral, 22)) + p(3, 190, -190, llama(0, 0, 0.6)),
      () => p(0, -210, 30, r(-130, -200, 260, 400, "#7D8A91", 24) + llama(0, 40, 0.8) + txt("vieja", 0, -130, 44, "#fff")) + p(1, 0, 30, raya("M-40 0 H40 M14 -28 L44 0 L14 28", C.amarillo, 18)) + p(2, 220, 30, r(-170, -130, 340, 260, "#fff", 24) + c(-40, 0, 90, G) + `<g transform="translate(-40 0) rotate(${t * 220})">${fila([0, 120, 240], (g) => `<path d="M0 0 Q60 -24 40 -76 Q0 -66 0 0 Z" fill="${C.tinta}" transform="rotate(${g})"/>`)}</g>` + lineas(80, -70, 70, 4, 34)),
      () => p(0, -60, 90, casa(400)) + p(1, 260, 150, r(-110, -90, 220, 170, "#fff") + c(-20, -5, 58, G) + `<g transform="translate(-20 -5) rotate(${t * 240})">${raya("M-44 0 H44 M0 -44 V44", C.tinta, 14)}</g>`) + p(2, -290, -180, copo(0, 0, 50)) + p(3, 280, -190, sol(0, 0, 0.6)) + p(4, 0, -250, bocadillo(280, "frío y calor")),
    ],
    "radiador": [
      () => p(0, 0, 30, r(-210, -220, 420, 440, "#fff", 40) + c(0, -60, 90, C.tinta) + llama(0, -55, 0.55) + fila([-90, 0, 90], (x) => c(x, 110, 30, G)) + raya("M-120 220 V290 M0 220 V290 M120 220 V290", GRIS, 26)),
      () => p(0, -120, 70, fila([0, 1, 2, 3, 4], (k) => r(-240 + k * 90, -120, 72, 260, C.crema, 34)) + r(-260, -80, 480, 28, G) + r(-260, 80, 480, 28, G)) + p(1, 260, -40, persona(C.coral) + mano(C.coral)) + p(2, -120, -190, bocadillo(260, "a tope")),
      () => p(0, 0, 80, r(-300, -30, 600, 110, C.coral, 40) + fila([0, 1, 2, 3, 4], (k) => raya(`M${-240 + k * 120} -10 V60`, C.amarillo, 14))) + fila([0, 1, 2, 3, 4], (k) => { const f = (t * 0.55 + k / 5) % 1; return `<g opacity="${1 - f}">${raya(`M${-240 + k * 120} ${-60 - f * 200} q-22 -22 0 -44 t0 -44`, C.amarillo, 14)}</g>`; }) + p(1, 0, 210, txt("suelo radiante", 0, 0, 60, "#fff")),
    ],
    "ducha": [
      () => p(0, 0, 100, d("M-320 -40 H320 Q310 150 200 160 H-200 Q-310 150 -320 -40 Z", "#fff") + r(-340, -70, 680, 40, G) + raya("M-200 160 L-230 210 M200 160 L230 210", GRIS, 30)) + p(1, -250, -110, raya("M0 80 V-80 H60", GRIS, 26)) + fila([0, 1, 2, 3, 4, 5], (k) => c(-180 + k * 72, -80 + vaiven(3 + k, 10), 34, "#fff", `fill-opacity=".8"`)),
      () => p(0, -180, 30, r(-150, -250, 300, 500, AZ2) + raya("M80 230 V-180 H-30", GRIS, 20) + d("M-90 -172 H30 L14 -132 H-70 Z", G)) + gotas(-280, -100, 3) + p(1, 190, 90, r(-190, -40, 380, 80, "#fff") + txt("plato", 0, 16, 46)) + p(2, 190, -120, check),
      () => p(0, 0, 0, r(-130, -250, 260, 120, G, 30) + raya("M0 -130 V-40", GRIS, 40) + d("M-200 -40 H200 L240 60 H-240 Z", G)) + fila([0, 1, 2, 3, 4, 5, 6], (k) => gotas(-190 + k * 62, 80, 1)) + p(1, 290, -210, raya("M-70 0 H70 M0 -70 V70", "#fff", 18)),
    ],
    "rampa": [
      () => p(0, 0, 160, d("M-400 90 L200 -40 H400 V90 Z", G)) + p(1, -200 + ((t * 70) % 300), 60 - ((t * 70) % 300) * 0.21, c(0, 0, 66, "none") + c(0, 0, 14, C.tinta) + raya("M0 -10 L-20 -110 M-10 -55 H55 L75 -5", C.tinta, 18) + c(-24, -148, 34, PIEL)) + p(2, 270, -140, r(-90, -120, 180, 240, MAD)),
      () => p(0, -120, 40, persona(C.amarillo) + raya("M80 20 L110 150 M80 20 Q100 -10 130 10", MAD, 18)) + p(1, 130, 70, r(-200, -20, 400, 40, G) + raya("M-160 -20 V-150 M160 -20 V-150 M-200 -150 H200", C.amarillo, 20)) + p(2, 0, -210, bocadillo(330, "sin barreras")),
      () => p(0, 0, 0, r(-240, -240, 480, 480, "#2B5A9A", 60) + c(30, -140, 40, "#fff") + raya("M10 -80 V30 H100 L140 120 M10 -30 H100", "#fff", 34) + `<path d="M-30 -10 A95 95 0 1 0 90 100" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round"/>`),
    ],
    "ascensor": [
      () => p(0, 0, 20, r(-260, -270, 520, 520, "#D9D2C5") + r(-200, -200, 400, 450, C.tinta) + r(-200, -200, 200 - Math.abs(vaiven(1.4, 120)), 450, G, 0) + r(Math.abs(vaiven(1.4, 120)), -200, 200 - Math.abs(vaiven(1.4, 120)), 450, G, 0) + r(-60, -255, 120, 46, C.tinta) + txt("▲3", 0, -220, 38, C.amarillo)),
      () => { const f = (t * 0.25) % 1; return p(0, 0, 60, d("M-340 220 V150 H-200 V60 H-60 V-30 H80 V-120 H220 V-210 H340 V220 Z", "#E9DCC3") + raya("M-330 110 L330 -260", MAD, 20)) + p(1, -270 + f * 480, 40 - f * 270, r(-60, -10, 120, 30, C.amarillo) + `<g transform="translate(0 -60) scale(.6)">${persona("#4FB3E8", "#ddd")}</g>`); },
      () => p(0, -100, 30, r(-190, -260, 380, 520, "#E07A4F") + fila([0, 1, 2, 3], (k) => r(-150, -230 + k * 125, 90, 80, AZ2, 6)) + r(20, -240, 130, 480, "#D9D2C5") + r(30, -40 + vaiven(1.2, 170), 110, 120, C.amarillo)) + p(1, 270, 100, persona(VE)) + p(2, 270, -170, check),
    ],
    "casa-pueblo": [
      () => p(0, 0, 200, d("M-430 40 Q0 -90 430 40 V90 H-430 Z", "#2F8F5B")) + p(1, -200, 70, casa(220, "#E9DCC3", "#A5482E")) + p(2, 60, 40, r(-60, -190, 120, 280, "#E9DCC3") + d("M-80 -190 L0 -300 L80 -190 Z", "#A5482E") + c(0, -130, 30, "#fff") + d("M-25 90 V10 a25 25 0 0 1 50 0 V90", MAD)) + p(3, 270, 80, casa(200, C.crema, "#A5482E")) + p(4, 290, -200, sol(0, 0, 0.6)),
      () => p(0, -40, 50, casa(420, "#C9C3B4", "#8A6A5A") + raya("M-150 30 L-70 110 M-70 30 L-150 110 M80 30 L160 110 M160 30 L80 110", MAD, 14)) + p(1, 260, 160, persona("#4FB3E8") + casco(0, -100)) + p(2, -320, 150, raya("M0 60 q-30 -80 -10 -140 M0 60 q30 -60 20 -110 M0 60 V-60", "#43D17A", 14)),
      () => p(0, 0, 20, r(-200, -260, 400, 520, "#8A5A33") + d("M-150 260 V-100 Q0 -260 150 -100 V260", MAD) + raya("M0 -170 V260", "#8A5A33", 10) + c(-30, 60, 16, C.tinta) + c(30, 60, 16, C.tinta)) + p(1, 270, 80, llave()) + p(2, -300, 140, arbol(0, 0)),
    ],
    "llaves": [
      () => p(0, -150, 60, persona(C.coral)) + p(1, 150, 60, persona("#4FB3E8")) + p(2, 0, -100 + vaiven(2.5, 18), llave(), -35) + p(3, 0, -240, bocadillo(260, "alquiler")),
      () => p(0, 0, 40, casa(400)) + p(1, 0, -240, r(-230, -55, 460, 110, C.coral) + txt("SE ALQUILA", 0, 20, 58, "#fff")) + p(2, 300, 80 + vaiven(3), `<g transform="scale(.8)">${llave()}</g>`, 18),
      () => p(0, -100, 0, hoja(400, 540, "CONTRATO", 5) + raya("M-130 180 q40 -50 70 0 t80 0 t80 -20", "#2B5A9A", 9)) + p(1, 230, -40, llave()) + p(2, 240, 210, check),
    ],
    "plano": [
      () => p(0, -80, 40, hoja(440, 520, "PROYECTO", 0) + raya("M-150 130 V-20 L-20 -120 L110 -20 V130 Z M-60 130 V50 H20 V130", "#2B5A9A", 10) + lineas(-150, 170, 300, 2, 36)) + p(1, 230, 70, persona(VE) + casco(0, -100)) + p(2, 220, -180, check),
      () => p(0, 0, 0, r(-360, -240, 720, 470, MAD) + r(-310, -190, 620, 370, "#fff") + raya("M-260 -140 H60 V30 H-260 Z M60 -140 H260 V130 H-100 V30 M-100 30 V130", C.tinta, 12)) + p(1, 0 + vaiven(1.6, 150), 190, r(-190, -26, 380, 52, C.amarillo, 8) + fila([0, 1, 2, 3, 4, 5, 6], (k) => raya(`M${-160 + k * 54} -26 V0`, C.tinta, 7))),
      () => p(0, -170, 30, r(-60, -230, 120, 450, "#2B5A9A", 30) + r(-60, -230, 120, 90, AZ2, 30) + txt("planos", 0, 10, 38, "#fff")) + p(1, 100, 60, casa(300)) + p(2, 100, 60, `<path d="M-200 -40 L0 -200 L200 -40 V180 H-200 Z" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="26 22" stroke-dashoffset="${-t * 40}"/>`),
    ],
    "cartel-obra": [
      () => fila([-300, -100, 100, 300], (x, k) => p(k, x, 180, cono(0, 0))) + p(4, 0, -90, r(-360, -70, 720, 140, C.amarillo, 10) + fila([0, 1, 2, 3, 4, 5], (k) => d(`M${-330 + k * 120} -70 h55 l-60 140 h-55 Z`, C.tinta)) + r(-150, -46, 300, 92, "#fff") + txt("OBRAS", 0, 24, 66)),
      () => p(0, -90, 20, hoja(420, 540, "LICENCIA", 5) + `<g transform="translate(90 170) rotate(-12)">${r(-100, -40, 200, 80, "#fff")}${txt("OK", 0, 26, 66, VE)}</g>`) + p(1, 260, 180, cono(0, 40)) + p(2, 270, -100, casco(0, 30)),
      () => p(0, 0, 60, casa(400, "#C9C3B4", "#8A6A5A")) + p(1, 0, 60, raya("M-260 -250 V180 M260 -250 V180 M-260 -120 H260 M-260 30 H260 M-260 -250 L260 -120", GRIS, 14)) + p(2, -250, -130, persona("#4FB3E8").replace("", "") + casco(0, -100)),
    ],
    "herramientas": [
      () => p(0, -180, 0, `<g transform="rotate(${-20 + vaiven(2, 10)})">${r(-28, -60, 56, 290, C.coral)}${d("M-90 -60 Q-110 -230 -20 -240 V-150 H20 V-240 Q110 -230 90 -60 Z", G)}</g>`) + p(1, 130, 0, `<g transform="rotate(30)">${r(-26, -20, 52, 250, C.amarillo)}${r(-14, -230, 28, 210, GRIS, 6)}</g>`) + p(2, 270, 160, casco(0, 20)),
      () => p(0, 0, 90, r(-280, -90, 560, 230, C.coral) + r(-280, -90, 560, 60, "#C94F38") + raya("M-90 -90 V-170 H90 V-90", GRIS, 34) + r(-50, -50, 100, 60, C.amarillo, 8)) + p(1, -190, -130, r(-18, -90, 36, 150, MAD) + r(-70, -140, 140, 60, GRIS), -20) + p(2, 170, -140, raya("M0 60 V-60", GRIS, 40) + c(0, -90, 50, "none"), 20),
      () => p(0, -240, 60, persona(C.amarillo) + casco(0, -100)) + p(1, 100, 30, r(-200, -220, 400, 440, "#E9DCC3") + fila([0, 1, 2, 3], (k) => r(-190, -200 + k * 100, 380 * Math.min(1, Math.max(0, t * 1.2 - k * 0.5)), 84, "#4FB3E8", 10))) + p(2, 100 + vaiven(3, 150), -230, r(-90, -36, 180, 72, C.coral) + raya("M0 36 V100", GRIS, 20)),
    ],
    "vecinos": [
      () => p(0, 0, 40, r(-260, -290, 520, 540, "#E07A4F") + fila([0, 1, 2, 3, 4, 5], (k) => `<g transform="translate(${k % 2 ? 110 : -110} ${-180 + Math.floor(k / 2) * 160})">${r(-70, -65, 140, 130, "#FFD98A")}<g transform="translate(0 22) scale(.55)">${persona(["#4FB3E8", C.coral, "#43D17A"][k % 3])}</g></g>`)),
      () => p(0, 0, 130, c(0, 0, 10, MAD) + r(-260, -40, 520, 80, MAD, 40) + raya("M-160 40 V150 M160 40 V150", MAD, 30)) + fila([[-300, -20, C.coral], [-110, -80, "#4FB3E8"], [110, -80, C.amarillo], [300, -20, "#43D17A"]], ([x, y, col], k) => p(k + 1, x, y, persona(col))) + p(5, 0, -250, bocadillo(230, "¿votamos?")),
      () => p(0, -110, 0, hoja(420, 560, "ACTA", 6) + fila([0, 1, 2], (k) => raya(`M${-140 + k * 100} 210 q20 -40 40 0 t40 -8`, "#2B5A9A", 8))) + p(1, 250, -90, persona(C.coral)) + p(2, 250, 160, persona("#4FB3E8")),
    ],
    "bloque": [
      () => fila([[-270, 340, "#E9DCC3"], [0, 520, "#E07A4F"], [270, 420, C.crema]], ([x, a, col], k) => p(k, x, 260, r(-115, -a, 230, a, col, 8) + fila(Array.from({ length: Math.floor(a / 100) * 2 }, (_, j) => j), (j) => r(-80 + (j % 2) * 100, -a + 40 + Math.floor(j / 2) * 95, 60, 62, AZ2, 6)))),
      () => p(0, -40, 20, r(-270, -280, 540, 540, "#C9C3B4") + r(-270 , -280, 270 * Math.min(2, t), 540, C.crema, 0) + fila([0, 1, 2, 3, 4, 5, 6, 7, 8], (k) => r(-210 + (k % 3) * 160, -230 + Math.floor(k / 3) * 160, 100, 100, AZ2, 6))) + p(1, 320, 60, persona("#4FB3E8") + casco(0, -100)),
      () => p(0, 0, 40, r(-220, -270, 440, 520, "#4A6B7A") + fila([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], (k) => r(-180 + (k % 3) * 130, -230 + Math.floor(k / 3) * 105, 90, 76, "#FFD98A", 6))) + p(1, -300, 80, bocadillo(150, "60 %")) + p(2, 300, -100, bocadillo(150, "B")) + p(3, 300, 200, arbol(0, -30)),
    ],
    "portatil-sede": [
      () => p(0, 0, 0, pantalla(r(-150, -140, 300, 220, "#EEF1F2") + r(-110, -90, 80, 60, C.amarillo, 10) + lineas(-10, -90, 130, 2, 30) + txt("certificado", 0, 40, 42) + r(-90, 100, 180, 36, VE, 10))) + p(1, 300, -210, check),
      () => p(0, -80, 0, movil(txt("Cl@ve", 0, -170, 70, "#2B5A9A") + fila([0, 1, 2, 3, 4, 5], (k) => r(-118 + k * 41, -80, 32, 56, k < Math.floor(t * 4) % 7 ? VE : "#EEF1F2", 8)) + r(-100, 40, 200, 60, "#2B5A9A", 14) + txt("Entrar", 0, 82, 38, "#fff"))) + p(1, 230, 60, persona(C.coral)),
      () => p(0, -100, 40, pantalla(txt("Enviando…", 0, -80, 56) + r(-200, -30, 400, 50, "#EEF1F2", 25) + r(-200, -30, 80 + 320 * ((t / 2.5) % 1), 50, VE, 25) + txt("solicitud", 0, 80, 40))) + p(1, 250, -240 + vaiven(2.5), sobre(170)),
    ],
    "telegram": [
      () => p(0, -100, 0, d("M-230 -10 L220 -180 L160 170 L30 80 L-30 150 L-40 40 Z", "#2E8BC9") + raya("M-40 40 L220 -180", "#fff", 10)) + p(1, 250, 160, bocadillo(260, "¡nueva!")) + fila([0, 1, 2], (k) => raya(`M${-400 + ((t * 80) % 60)} ${-60 + k * 70} h90`, "#fff", 12)),
      () => p(0, -170, 90, persona(VE)) + p(1, -170, -150 + vaiven(3), bocadillo(290, "ayuda nueva")) + p(2, 180, 0, movil(txt("✈", 0, -80, 130, "#2E8BC9") + lineas(-105, 0, 210, 4, 46))),
      () => fila([["Lunes", 0], ["Martes", 1], ["Miércoles", 2]], ([s, k]) => p(k, -40 + k * 40, -180 + k * 180, r(-320, -70, 640, 140, "#fff", 40) + c(-240, 0, 46, "#2E8BC9") + txt("✈", -240, 18, 52, "#fff") + txt(s, -60, -6, 46) + lineas(-160, 16, 330, 1))),
    ],
    "boletines": [
      () => p(0, 0, 0, r(-330, -250, 660, 500, "#fff", 16) + txt("BOLETÍN OFICIAL", 0, -170, 62) + raya("M-290 -135 H290", C.tinta, 8) + lineas(-290, -100, 270, 7, 46) + r(20, -100, 270, 150, AZ2) + lineas(20, 80, 270, 3, 46) + r(-296, -10, 282, 34, "rgba(255,197,61,.55)", 8)),
      () => p(0, 0, 0, fila([0, 1, 2], (k) => r(-340, -200 + k * 180, 680, 30, MAD)) + fila(Array.from({ length: 18 }, (_, k) => k), (k) => r(-320 + (k % 6) * 108, -330 + Math.floor(k / 6) * 180 + 10 + (k % 3) * 14, 76, 120 - (k % 3) * 14, ["#2B5A9A", C.coral, VE, C.amarillo][k % 4], 8))) + p(1, 100, 100, lupa(vaiven(1.6, 180), 0, 90)),
      () => p(0, 0, 0, pantalla(r(-240, -170, 480, 60, "#EEF1F2", 30) + txt("buscar ayudas…", -20, -128, 36, GRIS) + fila([0, 1, 2], (k) => r(-240, -90 + k * 70, 480, 54, k === Math.floor(t * 2) % 3 ? "#D7F2E1" : "#F6F7F8") + lineas(-210, -70 + k * 70, 340, 1)))) + p(1, 300, -220, lupa(0, 0, 60)),
    ],
    "lista-bases": [
      () => p(0, -90, 0, d("M-220 -260 H220 V250 Q190 290 150 260 H-220 Z", C.crema) + txt("BASES", 0, -180, 66) + lineas(-170, -130, 340, 8, 44)) + p(1, 120, 60, lupa(vaiven(1.5, 60), vaiven(2.2, 80), 100)),
      () => p(0, 0, 40, persona("#4FB3E8")) + p(1, 0, 180, hoja(300, 160, "", 3)) + p(2, -270, -110, bocadillo(230, "¿plazo?")) + p(3, 270, -110, bocadillo(230, "¿quién?")) + p(4, 0, -240, bocadillo(230, "¿qué obra?")),
      () => fila([0, 1, 2, 3], (k) => p(k, (k % 2 ? 180 : -180), k < 2 ? -140 : 140, r(-160, -120, 320, 240, "#fff") + `<g transform="translate(0 -30) scale(.8)">${k === 2 ? cruz : check}</g>` + txt(["edad", "vivienda", "ingresos", "obra"][k], 0, 85, 48))),
    ],
    "camara": [
      () => p(0, 0, 0, movil(r(-145, -250, 290, 400, "#35586E", 18) + casa(180) + c(0, 200, 36, C.coral))) + (t % 1.5 < 0.14 ? `<rect x="-145" y="-250" width="290" height="500" fill="#fff" opacity=".6"/>` : "") + p(1, 290, -140, bocadillo(220, "antes")),
      () => fila([[-220, -10, "antes", -8], [10, 30, "durante", 3], [230, -20, "después", 9]], ([x, y, s, g], k) => p(k, x, y, r(-125, -170, 250, 340, "#fff", 10) + r(-100, -145, 200, 220, ["#8A979C", "#C9C3B4", AZ2][k], 6) + casa(110, k ? C.crema : "#C9C3B4") + txt(s, 0, 140, 44), g)),
      () => p(0, -100, 30, casa(380, "#C9C3B4", "#8A6A5A")) + p(1, 220, 70, persona(C.coral) + r(-90, -30, 110, 80, C.tinta) + c(-35, 10, 24, AZ2)) + p(2, 220, -160, bocadillo(200, "¡foto!")),
    ],
    "humedad": [
      () => p(0, 0, 30, r(-320, -260, 640, 520, C.crema) + fila([[-260, -200, 80], [-180, -170, 55], [-250, -110, 45], [230, 190, 90], [150, 215, 55]], ([x, y, rad]) => `<circle cx="${x}" cy="${y}" r="${rad + vaiven(2, 6)}" fill="#6F8F5A" opacity=".75"/>`)) + p(1, 60, 20, persona("#4FB3E8")) + p(2, 250, -170, bocadillo(200, "moho")),
      () => p(0, -80, 0, ventana(400, 440, "#fff", "#7FA8B8")) + fila([0, 1, 2, 3, 4], (k) => gotas(-230 + k * 70, -80, 1, "#fff")) + p(1, 260, 100, r(-90, -130, 180, 260, "#fff", 40) + txt("85 %", 0, 0, 62, "#2E8BC9") + txt("humedad", 0, 70, 32)),
      () => p(0, 0, 90, r(-340, -60, 680, 180, "#B85B36") + raya("M-340 30 H340", "#8A3F22", 8) + r(-360, 120, 720, 70, "#7A5A40")) + fila([-220, -60, 100, 260], (x, k) => p(k + 1, x, -110 - Math.abs(vaiven(3 + k, 30)), d("M0 -50 Q40 20 0 40 Q-40 20 0 -50 Z", "#4FB3E8"))) + p(5, 0, -260, bocadillo(340, "sube del suelo")),
    ],
    "techo-gotera": [
      () => p(0, 0, 60, casa(420)) + fila([0, 1, 2, 3, 4, 5, 6, 7], (k) => { const f = (t * 1.1 + azar(k)) % 1; return raya(`M${-360 + k * 100} ${-320 + f * 200} l-14 44`, AZ2, 10); }) + p(1, 120, -130, lupa(vaiven(1.5, 30), 0, 80)),
      () => p(0, -40, 0, raya("M-340 -180 H-60 V60 H200 V200", "#7D8A91", 56) + c(-60, -180, 44, GRIS) + c(-60, 60, 44, GRIS)) + gotas(-80, 90, 3) + p(1, 230, -60, r(-20, -20, 40, 180, C.coral) + r(-80, -60, 160, 60, G), -40),
      () => p(0, 0, -180, d("M-330 60 L0 -110 L330 60 Z", C.coral) + raya("M60 -70 L30 -20 L80 0 L50 40", C.tinta, 10)) + gotas(40, -90, 2) + p(1, 50, 190, d("M-130 -30 H130 L100 90 H-100 Z", "#4FB3E8")) + p(2, -270, 100, persona(C.amarillo) + casco(0, -100)),
    ],
    "stop": [
      () => p(0, 0, 20, d("M0 -270 L300 230 H-300 Z", C.amarillo) + r(-30, -100, 60, 180, C.tinta) + c(0, 150, 36, C.tinta)) + fila([-1, 1], (s) => raya(`M${s * 320} -90 l${s * 60} -40 M${s * 330} 20 h${s * 70}`, "#fff", 16)),
      () => p(0, -170, 40, persona(C.coral) + mano(C.coral)) + p(1, 130, -30, c(0, 0, 190, C.rojo) + r(-130, -36, 260, 72, "#fff")),
      () => p(0, 0, 0, hoja(440, 560, "AVISO", 6)) + p(1, 0, 40, `<g transform="rotate(-20) scale(${1.1 + vaiven(5, 0.04)})">${r(-260, -74, 520, 148, C.rojo)}${txt("DENEGADA", 0, 30, 82, "#fff")}</g>`),
    ],
    "candado": [
      () => p(0, 0, 30, r(-230, -270, 460, 530, "#8A5A33") + r(-190, -230, 380, 490, MAD) + c(110, 30, 26, C.amarillo) + r(-150, -80, 300, 110, C.rojo) + txt("CERRADO", 0, -4, 62, "#fff")) + p(1, -310, 100, persona(C.coral)),
      () => p(0, 0, 40, saco(200)) + p(1, 0, -10, raya("M-240 -90 L240 140 M-240 140 L240 -90", G, 40) + r(-60, -30, 120, 100, C.amarillo) + c(0, 20, 16, C.tinta)) + p(2, 280, -210, cruz),
      () => p(0, -80, 0, hoja(400, 540, "AYUDA", 6)) + p(1, 0, 0, raya("M-330 -240 L170 260 M-330 260 L170 -240", C.rojo, 34), 0) + p(2, 250, 100, persona("#4FB3E8")),
    ],
    "duda": [
      () => p(0, 0, 0, c(0, 0, 250, C.amarillo) + txt("?", 0, 130, 370)) + fila([0, 1, 2, 3, 4, 5], (k) => `<g transform="rotate(${k * 60 + t * 25}) translate(0 -310)">${c(0, 0, 18, "#fff")}</g>`),
      () => p(0, -170, 70, persona(C.coral)) + p(1, 170, 70, persona("#4FB3E8")) + p(2, -150, -150 + vaiven(2), bocadillo(220, "¿Sí?")) + p(3, 190, -200 + vaiven(2.7), bocadillo(220, "¿No?")),
      () => p(0, 0, 40, r(-30, -200, 60, 470, MAD)) + fila([[-150, -190, "¿ayuda?", -5], [160, -60, "¿cuál?", 5], [-130, 80, "¿cómo?", -3]], ([x, y, s, g], k) => p(k + 1, x, y, r(-190, -52, 380, 104, C.crema) + txt(s, 0, 20, 58), g)),
    ],
    "semaforo": [
      () => p(0, 0, 30, fila([0, 1, 2], (k) => r(-320 + k * 40, 120 - k * 150, 560 - k * 40, 120, ["#43D17A", C.amarillo, C.coral][k]) + txt(["1. mira", "2. pide", "3. obra"][k], -40 + k * 20, 200 - k * 150, 62))),
      () => p(0, -100, 40, casa(360)) + p(1, 220, -30, raya("M0 270 V-200", G, 22) + d(`M10 -200 Q110 ${-230 + vaiven(5, 16)} 220 -190 V-70 Q110 ${-110 + vaiven(5, 16)} 10 -80 Z`, C.amarillo) + txt("OJO", 110, -120, 56)),
      () => p(0, 0, 0, c(0, 0, 250, "#4FB3E8") + txt("!", 0, 120, 340, "#fff")) + p(1, 0, 0, `<circle r="${265 + ((t * 90) % 90)}" fill="none" stroke="#fff" stroke-width="12" opacity="${1 - ((t * 90) % 90) / 90}"/>`),
    ],
    "calendario-obra": [
      () => fila([["2026", -200, C.coral], ["2027", 200, VE]], ([s, x, col], k) => p(k, x, vaiven(2 + k, 10), r(-160, -180, 320, 360, "#fff", 30) + r(-160, -180, 320, 90, col, 30) + txt(s, 0, 60, 110))) + p(2, 0, 250, raya("M-200 0 H200 M170 -26 L204 0 L170 26", C.amarillo, 16)),
      () => p(0, 0, 0, raya("M-370 40 H370", "#fff", 18) + fila([-300, -100, 100, 300], (x, k) => c(x, 40, 40, k < Math.floor(t * 2.5) % 5 ? C.amarillo : "#fff") + txt(["hoy", "mar", "jun", "dic"][k], x, 150, 58, "#fff"))) + p(1, 300, -120, raya("M0 120 V-60", MAD, 18) + d("M0 -60 L120 -20 L0 30 Z", C.coral)),
      () => p(0, -90, 20, r(-250, -240, 500, 470, "#fff", 30) + r(-250, -240, 500, 110, "#2B5A9A", 30) + txt("FIN DE PLAZO", 0, -164, 56, "#fff") + txt("31", 0, 90, 200) + txt("diciembre", 0, 180, 56)) + p(1, 270, 140, persona(C.coral)),
    ],
    "porcentaje": [
      () => p(0, 0, 0, c(0, 0, 260, "#fff") + `<circle r="190" fill="none" stroke="${G}" stroke-width="80"/><circle r="190" fill="none" stroke="${VE}" stroke-width="80" stroke-dasharray="${1194 * Math.min(0.6, t * 0.5)} 1194" transform="rotate(-90)"/>` + txt("%", 0, 55, 150)),
      () => p(0, -60, 0, `<g transform="rotate(-18)">${d("M-260 -130 H130 L270 0 L130 130 H-260 Z", C.amarillo)}${c(160, 0, 30, C.tinta)}${txt("−%", -70, 56, 160)}</g>`) + p(1, 250, 180, moneda(56)) + p(2, -280, -200, moneda(46)),
      () => p(0, -170, 60, r(-130, -200, 260, 340, G) + txt("antes", 0, -130, 44) + txt("€€€", 0, 20, 90)) + p(1, 170, 110, r(-130, -150, 260, 290, "#43D17A") + txt("ahora", 0, -80, 44) + txt("€", 0, 60, 100)) + p(2, 0, -220, bocadillo(200, "−%")),
    ],
    "apreton": [
      () => p(0, 0, 0, d("M0 200 C-330 0 -250 -260 -100 -220 Q-30 -200 0 -130 Q30 -200 100 -220 C250 -260 330 0 0 200 Z", C.coral) + txt("GRATIS", 0, -10, 90, "#fff")),
      () => p(0, -220, 50, persona(VE)) + p(1, 90, -30, movil(txt("Obrayuda", 0, -170, 46, VE) + casa(130) + r(-100, 110, 200, 66, VE, 14) + txt("Ver ayudas", 0, 154, 32, "#fff"))) + p(2, 320, -180, check),
      () => p(0, 0, 50, persona("#4FB3E8")) + p(1, -250, -100 + vaiven(2.6), sobre(220)) + p(2, 250, -100 + vaiven(3.1), bocadillo(230, "enlace")) + p(3, 0, -240, moneda(66)),
    ],
  };
}
