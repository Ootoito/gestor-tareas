// ======================
// Estado principal
// ======================
let numeroActual = "0";
let numeroAnterior = "";
let operacionActual = "";

// ANS (último resultado)
let ans = null;

// Historial (últimas 5)
let historial = [];

// ======================
// LocalStorage helpers
// ======================
const LS_KEYS = {
  HIST: "calc_historial_v1",
  THEME: "calc_theme_v1",
  SCI: "calc_sci_v1",
};

function cargarStorage() {
  try {
    const histRaw = localStorage.getItem(LS_KEYS.HIST);
    if (histRaw) historial = JSON.parse(histRaw);

    const theme = localStorage.getItem(LS_KEYS.THEME);
    if (theme === "dark") document.documentElement.classList.add("dark");
    if (theme === "light") document.documentElement.classList.remove("dark");

    const sci = localStorage.getItem(LS_KEYS.SCI);
    if (sci === "1") activarCientifica(true);
  } catch (_) {}
}

function guardarHistorial() {
  try {
    localStorage.setItem(LS_KEYS.HIST, JSON.stringify(historial));
  } catch (_) {}
}

function guardarTema() {
  try {
    localStorage.setItem(
      LS_KEYS.THEME,
      document.documentElement.classList.contains("dark") ? "dark" : "light"
    );
  } catch (_) {}
}

function guardarSci(activado) {
  try {
    localStorage.setItem(LS_KEYS.SCI, activado ? "1" : "0");
  } catch (_) {}
}

// ======================
// UI
// ======================
function actualizarPantalla() {
  document.getElementById("pantalla").textContent = numeroActual;
}

function actualizarHistorial() {
  const cont = document.getElementById("historial");
  cont.innerHTML = "";

  historial.slice().reverse().forEach((linea) => {
    const div = document.createElement("div");
    div.className = "historial-item";
    div.textContent = linea;
    cont.appendChild(div);
  });
}

function pushHistorial(linea) {
  historial.push(linea);
  if (historial.length > 5) historial.shift();
  guardarHistorial();
  actualizarHistorial();
}

// ======================
// Utilidades numéricas
// ======================

// Nivel 1: Limitar decimales a 2 en resultados
function format2(n) {
  // Evita cosas como 0.30000000000004
  const rounded = Math.round((n + Number.EPSILON) * 100) / 100;

  // Si es entero, sin .00
  if (Number.isInteger(rounded)) return rounded.toString();

  // Máximo 2 decimales sin ceros innecesarios
  return rounded.toFixed(2).replace(/\.?0+$/, "");
}

function esError() {
  return numeroActual === "Error";
}

// ======================
// Entrada de números
// ======================
function agregarNumero(num) {
  if (esError()) return;

  // Evitar múltiples puntos
  if (num === "." && numeroActual.includes(".")) return;

  if (numeroActual === "0" && num !== ".") {
    numeroActual = num;
  } else if (numeroActual === "0" && num === ".") {
    numeroActual = "0.";
  } else {
    numeroActual += num;
  }

  actualizarPantalla();
}

// Nivel 1: backspace
function borrar() {
  if (esError()) { limpiar(); return; }

  if (numeroActual.length <= 1 || (numeroActual.length === 2 && numeroActual.startsWith("-"))) {
    numeroActual = "0";
  } else {
    numeroActual = numeroActual.slice(0, -1);
  }
  actualizarPantalla();
}

// ======================
// Operaciones binarias
// ======================
function operacion(op) {
  if (esError()) return;

  // Si ya hay anterior+operación, encadenar
  if (numeroAnterior !== "" && operacionActual !== "") {
    calcular();
  }

  operacionActual = op;
  numeroAnterior = numeroActual;
  numeroActual = "0";
  actualizarPantalla();
}

function calcular() {
  if (esError()) return;

  const anterior = parseFloat(numeroAnterior);
  const actual = parseFloat(numeroActual);

  if (isNaN(anterior) || isNaN(actual) || operacionActual === "") return;

  let resultado;

  switch (operacionActual) {
    case "+": resultado = anterior + actual; break;
    case "-": resultado = anterior - actual; break;
    case "*": resultado = anterior * actual; break;
    case "/":
      if (actual === 0) { numeroActual = "Error"; actualizarPantalla(); return; }
      resultado = anterior / actual; break;
    default: return;
  }

  const simbolo = operacionActual === "*" ? "×" : (operacionActual === "/" ? "÷" : operacionActual);

  const out = format2(resultado);
  pushHistorial(`${numeroAnterior} ${simbolo} ${numeroActual} = ${out}`);

  numeroActual = out;
  operacionActual = "";
  numeroAnterior = "";

  // Nivel 2: Guardar último resultado (ANS)
  ans = resultado;

  actualizarPantalla();
}

// ======================
// Operaciones unarias
// ======================
function cambiarSigno() {
  if (esError()) return;
  if (numeroActual === "0") return;

  numeroActual = numeroActual.startsWith("-")
    ? numeroActual.slice(1)
    : "-" + numeroActual;

  actualizarPantalla();
}

// Nivel 2: Porcentaje tipo calculadora:
// - Si hay "anterior op actual", convierte actual en porcentaje de anterior (en + y -)
//   Ej: 50 + 10% => 50 + 5
// - Si no hay anterior, 10% => 0.1
function porcentaje() {
  if (esError()) return;

  const actual = parseFloat(numeroActual);
  if (isNaN(actual)) return;

  let resultado;

  if (numeroAnterior !== "" && operacionActual !== "") {
    const anterior = parseFloat(numeroAnterior);
    if (isNaN(anterior)) return;

    // Para + y -, % es "porcentaje del anterior"
    if (operacionActual === "+" || operacionActual === "-") {
      resultado = anterior * (actual / 100);
    } else {
      // Para * y / lo dejamos como simple: actual/100
      resultado = actual / 100;
    }
  } else {
    resultado = actual / 100;
  }

  const out = format2(resultado);
  pushHistorial(`${actual}% = ${out}`);
  numeroActual = out;
  actualizarPantalla();
}

// Modo científico: operaciones extra
function operacionUnaria(tipo) {
  if (esError()) return;

  const x = parseFloat(numeroActual);
  if (isNaN(x)) return;

  let r;

  switch (tipo) {
    case "sqrt":
      if (x < 0) { numeroActual = "Error"; actualizarPantalla(); return; }
      r = Math.sqrt(x);
      pushHistorial(`√(${x}) = ${format2(r)}`);
      break;

    case "sq":
      r = x * x;
      pushHistorial(`${x}² = ${format2(r)}`);
      break;

    case "inv":
      if (x === 0) { numeroActual = "Error"; actualizarPantalla(); return; }
      r = 1 / x;
      pushHistorial(`1/(${x}) = ${format2(r)}`);
      break;

    case "sin":
      r = Math.sin(x);
      pushHistorial(`sin(${x}) = ${format2(r)}`);
      break;

    case "cos":
      r = Math.cos(x);
      pushHistorial(`cos(${x}) = ${format2(r)}`);
      break;

    case "tan":
      r = Math.tan(x);
      pushHistorial(`tan(${x}) = ${format2(r)}`);
      break;

    case "ln":
      if (x <= 0) { numeroActual = "Error"; actualizarPantalla(); return; }
      r = Math.log(x);
      pushHistorial(`ln(${x}) = ${format2(r)}`);
      break;

    case "log":
      if (x <= 0) { numeroActual = "Error"; actualizarPantalla(); return; }
      r = Math.log10(x);
      pushHistorial(`log(${x}) = ${format2(r)}`);
      break;

    default:
      return;
  }

  numeroActual = format2(r);
  numeroAnterior = "";
  operacionActual = "";
  ans = r;

  actualizarPantalla();
}

// Nivel 2: reutilizar ANS
function usarAns() {
  if (ans === null) return;
  numeroActual = format2(ans);
  actualizarPantalla();
}

// ======================
// Limpiar
// ======================
function limpiar() {
  numeroActual = "0";
  numeroAnterior = "";
  operacionActual = "";
  actualizarPantalla();
}

// ======================
// Tema claro/oscuro con botón (Nivel 3)
// ======================
function toggleTema() {
  document.documentElement.classList.toggle("dark");
  guardarTema();
}

// ======================
// Modo científico (Nivel 3)
// ======================
function activarCientifica(forzado) {
  const panel = document.getElementById("panelCientifica");

  const activar = typeof forzado === "boolean"
    ? forzado
    : panel.hasAttribute("hidden"); // si está oculto, activamos

  if (activar) panel.removeAttribute("hidden");
  else panel.setAttribute("hidden", "");

  guardarSci(activar);
}

// ======================
// Teclado (Nivel 2)
// ======================
document.addEventListener("keydown", (e) => {
  const k = e.key;

  if (k >= "0" && k <= "9") return agregarNumero(k);
  if (k === ".") return agregarNumero(".");
  if (k === "+" || k === "-" || k === "*" || k === "/") return operacion(k);
  if (k === "Enter" || k === "=") return calcular();
  if (k === "Backspace") return borrar();
  if (k === "Escape") return limpiar();
  if (k === "%") return porcentaje();
});

// ======================
// Botones topbar
// ======================
document.getElementById("btnTema").addEventListener("click", toggleTema);
const btnSci = document.getElementById("btnCientifica");
if (btnSci) {
  btnSci.addEventListener("click", () => {
    console.log("CLICK en SCI");
    activarCientifica();
  });
} else {
  console.log("No encuentro #btnCientifica");
}

// Init
cargarStorage();
actualizarHistorial();
actualizarPantalla();