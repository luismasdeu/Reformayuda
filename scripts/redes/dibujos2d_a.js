// Variantes 2, 3 y 4 de cada concepto (primera tanda). Mismo lienzo que dibujos2d.js.
import { utiles } from "./dibujos2d_u.js";

export function variantesA(h) {
  const { p, t, r, c, d, raya, lineas, casa, persona, check, cruz, euro, C, txt, azar, G, AZ2, MAD, PIEL, GRIS, VE,
    vaiven, hoja, pantalla, movil, sol, gotas, fila, moneda, arbol, lupa, billete, saco, escalera, casco, cono, bocadillo, llave, sobre, reloj, llama, copo, mano } = utiles(h);
  return {
    "tecnico": [
      () => p(0, -180, 80, persona("#4FB3E8") + casco(0, -100)) + p(1, 120, 0, r(-150, -210, 300, 420, MAD) + r(-120, -170, 240, 350, "#fff") + r(-60, -235, 120, 60, G) + fila([0, 1, 2], (k) => `<g transform="translate(-70 ${-90 + k * 100}) scale(.6)">${check}</g>` + lineas(-20, -110 + k * 100, 130, 2, 30))),
      () => p(0, 40, 40, casa(400)) + p(1, -290, 90, persona(VE) + r(40, 0, 130, 90, C.tinta) + c(105, 45, 26, AZ2)) + fila([0, 1, 2], (k) => `<path d="M-130 ${60 - k * 30} q60 -40 120 -70" fill="none" stroke="${C.coral}" stroke-width="10" stroke-dasharray="20 18" stroke-dashoffset="${-t * 60}"/>`),
      () => p(0, 0, -20, hoja(440, 560, "CERTIFICADO", 0) + fila([0, 1, 2, 3, 4], (k) => r(-170, -140 + k * 66, 130 + k * 45, 46, ["#2DB36F", "#8CC63F", C.amarillo, "#F59E42", C.coral][k], 8))) + p(1, 190, 180, c(0, 0, 80, C.amarillo) + txt("✓", 0, 30, 90)),
    ],
    "antes-despues": [
      () => p(0, -210, 0, r(-190, -250, 380, 480, "#7D8A91") + raya("M-120 -150 L-40 -60 L-100 20 M60 60 L120 140", C.tinta, 9) + txt("ANTES", 0, 190, 54, "#fff")) + p(1, 210, 0, r(-190, -250, 380, 480, C.crema) + r(-90, -150, 180, 170, AZ2) + raya("M0 -150 V20 M-90 -65 H90", "#fff", 12) + txt("DESPUÉS", 0, 190, 54, VE)),
      () => p(0, -230, 60, c(0, 0, 130, "#fff") + txt("☹", 0, 50, 150, C.coral)) + p(1, 0, 60, raya("M-50 0 H50 M20 -34 L54 0 L20 34", C.amarillo, 22)) + p(2, 230, 60, c(0, 0, 130, "#fff") + txt("☺", 0, 50, 150, VE)) + p(3, -230, -180, copo(0, 0, 60)) + p(4, 230, -180, sol(0, 0, 0.6)),
      () => p(0, -200, 100, r(-110, -170, 220, 240, C.coral) + txt("€€€", 0, -20, 90, "#fff")) + p(1, 200, 160, r(-110, -50, 220, 70, "#2DB36F") + txt("€", 0, 4, 58, "#fff")) + p(2, 0, -190, casa(200)) + p(3, 0, 80, raya("M-60 -50 L60 50 M60 -10 V50 H0", C.amarillo, 20)),
    ],
    "lupa-casa": [
      () => p(0, 0, 0, r(-330, -250, 660, 480, "#D7F2E1") + raya("M-330 -40 H330 M-60 -250 V230 M160 -40 V230", "#fff", 30)) + fila([[-200, -150], [50, -160], [-190, 90], [240, 100], [60, 90]], ([x, y], k) => p(k + 1, x, y, casa(90, C.crema, k === 3 ? C.amarillo : C.coral))) + lupa(240 + vaiven(1.8, 40), 100, 90),
      () => p(0, 0, 50, casa(430)) + p(1, -290, -180, bocadillo(260, "¿1975?")) + p(2, 300, -150, r(-70, -80, 140, 160, "#fff") + r(-70, -80, 140, 40, C.coral) + txt("AÑO", 0, -52, 28, "#fff") + txt("?", 0, 50, 80)),
      () => p(0, -100, 0, hoja(400, 540, "CATASTRO", 0) + raya("M-140 -110 H30 V30 H-140 Z M30 -40 H140 V120 H-60 V30", VE, 10) + lineas(-140, 170, 270, 2, 34)) + p(1, 190, 40, lupa(vaiven(1.5, 30), vaiven(2.1, 40), 120)),
    ],
    "monedas": [
      () => p(0, 0, 80, saco(230)) + fila([0, 1, 2, 3], (k) => p(k + 1, -300 + k * 200, -220 + (k % 2) * 60 + vaiven(2 + k, 14), euro(52))),
      () => fila([0, 1, 2, 3, 4], (k) => p(k, -320 + k * 160, 220, r(-55, -70 - k * 85, 110, 70 + k * 85, k === 4 ? C.amarillo : "#43D17A", 12) + txt("€", 0, -20 - k * 85, 50))) + p(5, 0, -190, raya("M-300 130 L-100 20 L40 60 L300 -110", "#fff", 18) + raya("M210 -110 H300 V-20", "#fff", 18)),
      () => p(0, 0, 30, c(0, 0, 210, C.amarillo) + c(0, 0, 160, "#FFDB6B") + txt("€", 0, 80, 240) ) + fila([0, 1, 2, 3, 4, 5], (k) => `<g transform="rotate(${k * 60 + t * 30}) translate(0 -285)">${raya("M0 -24 V24 M-24 0 H24", "#fff", 10)}</g>`),
    ],
    "cartera": [
      () => p(0, 0, 40, d("M-200 -150 Q0 -230 200 -150 Q290 70 190 210 H-190 Q-290 70 -200 -150 Z", "#8B5A3C") + r(-70, -210, 140, 60, "#6E452D") + txt("€", 0, 70, 180, C.amarillo)) + p(1, 300, 100 + vaiven(3), moneda(56)),
      () => p(0, 0, 60, d("M-260 -40 Q-260 210 0 210 Q260 210 260 -40 Z", C.coral) + r(-270, -80, 540, 60, "#C94F38") + c(150, 70, 14, C.tinta) + raya("M-150 210 V260 M150 210 V260", C.coral, 40)) + fila([0, 1, 2], (k) => { const f = (t * 0.6 + k / 3) % 1; return `<g transform="translate(${-60 + k * 60} ${-300 + f * 230})">${moneda(40)}</g>`; }),
      () => p(0, -40, -30 + vaiven(2), billete(520, 260), -8) + p(1, 210, 110, raya("M-90 -90 L90 90 M-90 90 L90 -90", G, 26) + c(-110, 105, 42, "none") + c(110, 105, 42, "none")),
    ],
    "calculadora": [
      () => p(0, 0, 0, hoja(500, 580, "CUENTAS", 0) + fila(["Obra", "Ayuda", "Tú"], (s, k) => txt(s, -130, -100 + k * 120, 58) + txt(k === 1 ? "− €" : "€", 140, -100 + k * 120, 58, k === 1 ? VE : C.coral)) + raya("M-200 68 H200", C.tinta, 8)) + p(1, 290, 190, moneda(60)),
      () => p(0, -160, 30, r(-160, -220, 320, 440, C.tinta, 30) + r(-125, -185, 250, 100, AZ2) + txt("%", 0, -108, 80) + fila([0, 1, 2, 3, 4, 5], (k) => r(-125 + (k % 2) * 135, -50 + Math.floor(k / 2) * 85, 115, 66, k === 5 ? C.amarillo : "#fff", 14))) + p(1, 190, 40, persona(C.coral)) + p(2, 220, -200, bocadillo(230, "= €")),
      () => fila([["€", -270, "#43D17A"], ["×", -90, "#fff"], ["%", 90, C.amarillo], ["=", 270, "#fff"]], ([s, x, col], k) => p(k, x, vaiven(3 + k, 16), r(-78, -90, 156, 180, col, 26) + txt(s, 0, 36, 110))) + p(4, 0, 190, bocadillo(300, "¿cuánto?")),
    ],
    "casa-monedas": [
      () => p(0, -120, 60, casa(360)) + p(1, 240, 60, persona(C.amarillo)) + fila([0, 1, 2], (k) => { const f = (t * 0.55 + k / 3) % 1; return `<g transform="translate(${230 - f * 300} ${-60 - Math.sin(f * 3.14) * 200})">${moneda(36)}</g>`; }),
      () => p(0, 0, 90, r(-200, -130, 400, 260, C.coral) + r(-230, -190, 460, 80, "#C94F38") + r(-30, -190, 60, 320, C.amarillo, 0) + d("M0 -190 Q-120 -300 -90 -200 Z M0 -190 Q120 -300 90 -200 Z", C.amarillo)) + p(1, 0, -30, c(0, 0, 70, "#fff") + txt("€", 0, 34, 96)) + p(2, -320, -100, casa(120)) + p(3, 320, -100, casa(120)),
      () => p(0, 0, 100, casa(340)) + p(1, 0, -210 + vaiven(2.5, 16), d("M-110 -40 H110 L0 90 Z", "#43D17A") + r(-55, -130, 110, 100, "#43D17A", 8) + txt("€", 0, -45, 90)),
    ],
    "balanza": [
      () => p(0, 0, 20, r(-30, -230, 60, 500, MAD)) + p(1, -190, -130, r(-190, -60, 320, 120, VE) + d("M130 -60 L200 0 L130 60 Z", VE) + txt("SÍ", -30, 26, 74, "#fff")) + p(2, 190, 30, r(-130, -60, 320, 120, C.coral) + d("M-130 -60 L-200 0 L-130 60 Z", C.coral) + txt("NO", 30, 26, 74, "#fff")) + p(3, -230, 140, persona("#4FB3E8")),
      () => p(0, -210, 0, hoja(330, 450, "A", 6), -7) + p(1, 210, 0, hoja(330, 450, "B", 6), 7) + p(2, 0, 30 + vaiven(5), c(0, 0, 80, C.amarillo) + txt("vs", 0, 26, 76)),
      () => fila([[-90, "#4FB3E8"], [90, C.coral]], ([x, col], k) => p(k, x + vaiven(1.7, 16) * (k ? 1 : -1), 0, c(0, 0, 190, col, `fill-opacity=".85"`))) + p(2, 0, 0, txt("?", 0, 50, 150, "#fff")) + p(3, -270, -220, moneda(50)) + p(4, 270, -220, moneda(50)),
    ],
    "renta-pc": [
      () => p(0, -80, 0, hoja(400, 560, "DECLARACIÓN", 6)) + p(1, 200, 60 + vaiven(2.4), c(0, 0, 115, C.amarillo) + txt("−€", 0, 36, 100)) + p(2, 240, -180, check),
      () => p(0, 0, 0, movil(txt("MI RENTA", 0, -190, 40, VE) + r(-105, -140, 210, 170, "#D7F2E1") + txt("A devolver", 0, -90, 32) + txt("€", 0, 0, 90, VE) + lineas(-105, 70, 210, 3, 40))) + fila([0, 1, 2], (k) => p(k + 1, k % 2 ? 270 : -270, -160 + k * 150 + vaiven(3 + k), moneda(48))),
      () => p(0, -200, 60, persona(VE) + r(-120, 100, 240, 40, MAD)) + p(2, 110, -40, `<g transform="scale(.7)">${pantalla(txt("−60 %", 0, 10, 130, VE))}</g>`),
    ],
    "organismo": [
      () => p(0, 0, 60, r(-280, -170, 560, 370, "#E9DCC3", 10) + fila([0, 1, 2, 3, 4, 5, 6, 7], (k) => r(-240 + (k % 4) * 140, -130 + Math.floor(k / 4) * 110, 70, 70, AZ2, 8)) + r(-70, 90, 140, 110, MAD) + r(-200, -250, 400, 80, VE) + txt("OFICINA", 0, -192, 56, "#fff")),
      () => p(0, -120, 0, r(-250, -250, 500, 440, "#fff", 24) + r(-250, -250, 500, 70, G, 24) + fila([C.coral, C.amarillo, "#43D17A"], (col, k) => c(-210 + k * 44, -215, 14, col)) + txt("sede.gob.es", 40, -200, 34) + d("M-90 -90 L0 -140 L90 -90 Z", C.amarillo) + fila([-60, 0, 60], (x) => r(x - 16, -80, 32, 110, G, 4)) + r(-150, 70, 300, 60, VE, 14) + txt("Trámites", 0, 114, 40, "#fff")) + p(1, 230, 140, d("M0 -80 L60 60 L14 44 L-20 100 Z", "#fff")),
      () => p(0, 0, -30, c(0, 0, 230, C.amarillo) + c(0, 0, 180, "#fff") + d("M-90 -10 L0 -90 L90 -10 Z", VE) + fila([-55, 0, 55], (x) => r(x - 14, 0, 28, 70, VE, 4)) + r(-95, 76, 190, 24, VE)) + p(1, 0, 210, r(-210, -44, 420, 88, C.tinta) + txt("OFICIAL", 0, 20, 58, "#fff")) + p(2, 250, -180, check),
    ],
    "ayuntamiento": [
      () => p(0, 0, 60, r(-330, -40, 660, 240, "#E9DCC3", 8) + fila([0, 1, 2, 3, 4], (k) => d(`M${-290 + k * 140} 200 V40 a45 45 0 0 1 90 0 V200`, "#6E452D")) + r(-90, -240, 180, 200, "#E9DCC3", 8) + c(0, -160, 50, "#fff") + raya(`M0 -160 V-194 M0 -160 H${24 + vaiven(2, 6)}`, C.tinta, 9) + d("M-120 -240 L0 -320 L120 -240 Z", "#A5482E")),
      () => p(0, -150, 0, hoja(380, 540, "ORDENANZA", 7)) + p(1, 210, 80, persona(C.coral)) + p(2, 230, -170, c(0, 0, 90, VE) + txt("ICIO", 0, 20, 56, "#fff")),
      () => fila([[-290, 150, "#E9DCC3"], [-90, 110, C.crema], [120, 130, "#F4D7B5"], [310, 150, C.crema]], ([x, w, col], k) => p(k, x, 110, casa(w, col, k % 2 ? "#A5482E" : C.coral))) + p(4, 0, -170, r(-260, -60, 520, 120, VE) + txt("AYUNTAMIENTO", 0, 18, 50, "#fff")) + p(5, 0, 230, raya("M-420 0 H420", G, 16)),
    ],
    "ventanilla": [
      () => p(0, 0, -20, r(-120, -250, 240, 440, "#fff", 30) + r(-85, -200, 170, 80, C.coral) + txt("TURNO", 0, -143, 46, "#fff") + txt(`A${10 + Math.floor(t * 1.5) % 9}`, 0, 40, 130) + r(-60, 100, 120, 36, C.tinta)) + p(1, -290, 100, persona("#4FB3E8")) + p(2, 290, 100, persona(C.coral)),
      () => p(0, -110, 0, r(-230, -260, 460, 500, "#fff", 30) + r(-230, -260, 460, 100, C.coral, 30) + txt("CITA PREVIA", 0, -192, 52, "#fff") + fila([0, 1, 2, 3, 4, 5, 6, 7, 8], (k) => r(-180 + (k % 3) * 130, -100 + Math.floor(k / 3) * 100, 100, 70, k === 4 ? VE : "#EEF1F2", 12))) + p(1, 260, 80, persona(VE)),
      () => p(0, -180, 40, persona(C.coral)) + p(1, 90, 90, r(-200, -30, 400, 60, MAD) + raya("M-160 30 V150 M160 30 V150", MAD, 30)) + p(2, 190, -20, persona("#4FB3E8")) + p(3, 40, 30, hoja(120, 150, "", 2), -8) + p(4, 0, -220, bocadillo(300, "Solicitar")),
    ],
    "reloj-arena": [
      () => p(0, 0, 20, c(0, 0, 250, "#fff") + d(`M0 0 L0 -210 A210 210 0 ${((t / 4) % 1) > 0.5 ? 1 : 0} 1 ${Math.sin(((t / 4) % 1) * 6.283) * 210} ${-Math.cos(((t / 4) % 1) * 6.283) * 210} Z`, C.coral) + c(0, 0, 26, C.tinta) + r(-40, -310, 80, 60, C.tinta)),
      () => fila([0, 1, 2], (k) => p(k, -250 + k * 250, vaiven(4 + k, 10), r(-100, -150, 200, 300, C.tinta, 20) + txt(String([12, 8, 59 - Math.floor(t * 3) % 60][k]), 0, 34, 110, "#fff") + txt(["días", "h", "min"][k], 0, 115, 40, C.amarillo))) + p(3, 0, -240, r(-200, -45, 400, 90, C.coral) + txt("QUEDAN", 0, 20, 58, "#fff")),
      () => p(0, 0, 80, r(-380, -40, 760, 80, "#fff", 40) + r(-364, -24, Math.max(60, 728 * (1 - ((t / 3) % 1))), 48, C.coral, 24)) + p(1, 0, -150, reloj(120)) + p(2, 0, 220, bocadillo(360, "se agota")),
    ],
    "despertador": [
      () => p(0, 0, 0, `<g transform="rotate(${vaiven(9, 12)} 0 -200)">${d("M-200 100 Q-200 -200 0 -210 Q200 -200 200 100 L250 160 H-250 Z", C.amarillo)}${c(0, 210, 44, C.amarillo)}${c(0, -240, 34, C.amarillo)}</g>`) + fila([-1, 1], (s) => raya(`M${s * 280} -80 q${s * 50} 60 0 140 M${s * 350} -130 q${s * 80} 100 0 240`, "#fff", 14)),
      () => p(0, -100, 30, r(-260, -240, 520, 480, "#fff", 30) + r(-260, -240, 520, 120, C.rojo, 30) + txt("ÚLTIMO DÍA", 0, -156, 60, "#fff") + txt("31", 0, 140, 220)) + p(1, 260, 150, reloj(100)),
      () => p(0, 0, 80, d("M-60 -240 H60 L40 60 H-40 Z", C.coral) + c(0, 160, 56, C.coral)) + fila([-260, 260], (x, k) => p(k + 1, x, vaiven(6, 14), reloj(95))),
    ],
    "meta": [
      () => p(0, 0, 80, fila([0, 1, 2, 3, 4], (k) => `<g transform="translate(${-320 + k * 160} ${Math.abs(vaiven(5, 10 + k))}) scale(.85)">${persona(["#4FB3E8", C.coral, C.amarillo, "#43D17A", "#B58CE0"][k])}</g>`)) + p(1, 0, -200, bocadillo(320, "¡yo primero!")),
      () => p(0, 0, 160, r(-330, -60, 210, 140, G, 8) + r(-105, -160, 210, 240, C.amarillo, 8) + r(120, -20, 210, 100, "#C98A4B", 8) + txt("2", -225, 40, 80) + txt("1", 0, -30, 100) + txt("3", 225, 60, 80)) + p(1, 0, -110 - Math.abs(vaiven(5, 18)), persona(VE)),
      () => p(0, 30, 40, r(-190, -250, 380, 500, "#fff", 20) + d("M-60 -270 H60 V-220 H-60 Z", GRIS) + fila([0, 1, 2, 3], (k) => c(-110, -140 + k * 110, 40, k < 2 ? VE : G) + txt(String(k + 1), -110, -126 + k * 110, 40, "#fff") + lineas(-40, -155 + k * 110, 190, 2, 30))) + p(1, -290, 60, persona(C.coral)),
    ],
    "carpeta": [
      () => p(0, 0, 20, r(-250, -240, 500, 480, "#2B5A9A", 24) + r(-250, -240, 80, 480, "#1F4478", 24) + r(-100, -140, 280, 110, "#fff") + txt("PAPELES", 40, -68, 54) + fila([-120, 60, 180], (y) => c(-210, y, 14, G))),
      () => p(0, 0, 60, r(-320, -120, 640, 320, MAD) + r(-340, -160, 680, 60, "#A86F3A") + fila([0, 1, 2, 3, 4], (k) => r(-280 + k * 118, -250 + (k % 2) * 30, 90, 130, ["#fff", C.amarillo, AZ2, "#fff", C.crema][k], 8)) + r(-120, -10, 240, 90, "#fff") + txt("OBRA", 0, 52, 56)),
      () => fila([0, 1, 2, 3], (k) => p(k, -260 + k * 170, -20 + (k % 2) * 50 + vaiven(2 + k, 12), hoja(150, 200, "", 3) + txt(["DNI", "IBAN", "IAE", "✓"][k], 0, 130, 46, "#fff"), -9 + k * 6)) + p(4, 0, 200, d("M-200 -30 H200 L170 90 H-170 Z", C.amarillo)),
    ],
    "dni": [
      () => p(0, -190, 0, r(-160, -250, 320, 500, "#fff", 30) + r(-160, -250, 320, 90, C.coral, 30) + txt("CATASTRO", 0, -188, 46, "#fff") + casa(200) + lineas(-110, 120, 220, 2, 40)) + p(1, 210, 40, persona(VE)) + p(2, 210, -190, bocadillo(230, "a tu nombre")),
      () => p(0, 0, 0, hoja(460, 580, "FACTURA", 0) + txt("Nombre:", -100, -120, 46) + r(-190, -90, 380, 74, "#D7F2E1") + txt("TÚ", 0, -38, 56, VE) + lineas(-190, 40, 380, 3, 50) + txt("€", 150, 230, 60)) + p(1, 260, -60, check),
      () => fila([[-200, C.coral], [200, "#4FB3E8"]], ([x, col], k) => p(k, x, 40, persona(col))) + p(2, 0, -170, r(-220, -90, 440, 180, "#fff") + lineas(-180, -55, 250, 3, 40) + c(150, 0, 46, C.amarillo)) + p(3, -200, 220, check) + p(4, 200, 220, cruz),
    ],
    "sello": [
      () => p(0, 0, 0, hoja(500, 600, "RESOLUCIÓN", 6)) + p(1, 0, 60, `<g transform="rotate(-18) scale(${1 + Math.max(0, 0.6 - t * 2)})">${r(-230, -80, 460, 160, "rgba(255,255,255,.85)")}${txt("CONCEDIDA", 0, 26, 72, VE)}</g>`),
      () => p(0, 0, -20, fila([0, 1], (k) => d(`M${k ? 30 : -30} 60 L${k ? 130 : -130} 270 L${k ? 40 : -40} 230 L${k ? 10 : -10} 290 Z`, C.coral)) + c(0, -40, 180, C.amarillo) + c(0, -40, 130, "#FFDB6B") + `<g transform="translate(0 -40) scale(1.7)">${check}</g>`),
      () => p(0, -180, 30, persona("#4FB3E8")) + p(1, 130, 0, hoja(330, 440, "REQUISITOS", 0) + fila([0, 1, 2], (k) => `<g transform="translate(-100 ${-80 + k * 100}) scale(.55)">${check}</g>` + lineas(-50, -100 + k * 100, 180, 2, 30))) + p(2, -180, -200, bocadillo(230, "¡Cumplo!")),
    ],
    "montana-papeles": [
      () => fila([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], (k) => { const f = (t * 0.35 + azar(k)) % 1; return `<g transform="translate(${-380 + azar(k + 5) * 760} ${-320 + f * 560}) rotate(${f * 200 + k * 30})">${hoja(90, 120, "", 2)}</g>`; }) + p(0, 0, 130, persona(C.coral)),
      () => fila([-280, 0, 280], (x, i) => p(i, x, 220, fila(Array.from({ length: 4 + i * 2 }, (_, k) => k), (k) => r(-110 + (k % 2) * 14, -50 - k * 48, 220, 46, k % 3 ? "#fff" : C.crema, 6)))) + p(3, 0, -200, bocadillo(260, "¿todo?")),
      () => p(0, 0, 0, fila([0, 1, 2], (k) => r(-260, -250 + k * 170, 520, 160, "#7D8A91", 10) + r(-70, -200 + k * 170, 140, 30, G) + r(-200, -270 + k * 170 + (k === 1 ? vaiven(2, 20) : 0), 140, 40, "#fff"))) + p(1, 320, 100, persona("#4FB3E8")),
    ],
  };
}
