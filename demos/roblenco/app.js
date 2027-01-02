import { mueble } from '../visor.js?v=1';

const $ = (id) => document.getElementById(id);
const { finish, pesos } = window.Demo;
const acabados = {
  roble: { nombre: 'Roble', color: '#cda273', veta: '#7c4f27', m2: 42000 },
  nogal: { nombre: 'Nogal', color: '#77503a', veta: '#2f1a10', m2: 54000, oscuro: 1 },
  pino: { nombre: 'Pino', color: '#e6c793', veta: '#b67f3e', m2: 27000 },
  lino: { nombre: 'Lino', color: '#ebe6da', m2: 31000 },
  musgo: { nombre: 'Musgo', color: '#4f6650', m2: 33000, oscuro: 1 },
  arcilla: { nombre: 'Arcilla', color: '#b5573c', m2: 33000, oscuro: 1 },
};
const A = 'abierto',
  P = 'puerta',
  C = 'cajon';
const nombres = { abierto: 'Abierto', puerta: 'Puerta', cajon: 'Cajón' };
const modelos = {
  Estante: { ancho: 120, alto: 165, fondo: 32, columnas: 3, filas: 4, acabado: 'roble', frente: 'musgo', celdas: [A, A, A, A, P, A, A, A, C, P, C, P] },
  Rack: { ancho: 200, alto: 60, fondo: 40, columnas: 4, filas: 1, acabado: 'nogal', frente: 'nogal', celdas: [P, A, A, C] },
  Velador: { ancho: 60, alto: 55, fondo: 35, columnas: 1, filas: 2, acabado: 'pino', frente: 'arcilla', celdas: [C, A] },
};
const medidas = { ancho: ['Ancho', 50, 240, 5], alto: ['Alto', 45, 220, 5], fondo: ['Fondo', 25, 50, 1] };
const pasos = { columnas: ['Columnas', 1, 5], filas: ['Filas', 1, 5] };
const estado = structuredClone(modelos.Estante);
let modelo = 'Estante',
  visor,
  pendiente;

$('modelos').innerHTML = Object.keys(modelos).map((n) => `<button type="button" data-m="${n}">${n}</button>`).join('');
$('medidas').innerHTML = Object.entries(medidas)
  .map(([id, [n, a, b, s]]) => `<label for="${id}"><span>${n}</span><span><output id="o-${id}"></output> <small>cm</small></span><input id="${id}" type="range" min="${a}" max="${b}" step="${s}"></label>`)
  .join('');
$('pasos').innerHTML = Object.entries(pasos)
  .map(([id, [n]]) => `<div class="paso" role="group" aria-label="${n}"><span>${n}</span><div><button type="button" data-p="${id}" data-d="-1" aria-label="Menos ${n.toLowerCase()}">−</button><output id="o-${id}"></output><button type="button" data-p="${id}" data-d="1" aria-label="Más ${n.toLowerCase()}">+</button></div></div>`)
  .join('');
for (const grupo of ['acabado', 'frente'])
  $(grupo).innerHTML = Object.entries(acabados)
    .map(([v, a]) => {
      const veta = a.veta ? `repeating-linear-gradient(178deg, ${a.veta}40 0 1px, transparent 1px 7px), ` : '';
      return `<label><input type="radio" name="${grupo}" value="${v}"><span style="background:${veta}${a.color};color:${a.oscuro ? '#fff' : '#1c2622'}">${a.nombre}</span></label>`;
    })
    .join('');

function corte() {
  const mm = (cm) => cm * 10;
  const W = mm(estado.ancho),
    H = mm(estado.alto) - 110,
    D = mm(estado.fondo),
    { columnas: c, filas: f, celdas } = estado;
  const cw = Math.round((W - 20 * (c + 1)) / c),
    ch = Math.round((H - 20 * (f + 1)) / f);
  const puertas = celdas.filter((x) => x === P).length,
    cajones = celdas.filter((x) => x === C).length * (ch > 300 ? 2 : 1);
  return [
    ['Cubierta y base', 2, W, D],
    ['Costados', 2, H - 40, D],
    ['Divisiones', c - 1, H - 40, D - 12],
    ['Repisas', c * (f - 1), cw, D - 14],
    ['Trasera', 1, W - 10, H - 10],
    ['Puertas', puertas, ch - 5, cw - 5],
    ['Frentes de cajón', cajones, cw - 5, Math.round(ch > 300 ? ch / 2 : ch) - 5],
  ].filter((p) => p[1] > 0);
}
function precio(piezas) {
  let total = 38000;
  for (const [n, q, a, b] of piezas) {
    const mat = acabados[/Puertas|Frentes/.test(n) ? estado.frente : estado.acabado];
    total += ((q * a * b) / 1e6) * mat.m2;
    if (n === 'Puertas') total += q * 9000;
    if (n === 'Frentes de cajón') total += q * 16000;
  }
  return Math.round(total / 1000) * 1000;
}
function actualizar() {
  for (const id in medidas) {
    $(id).value = $('o-' + id).value = estado[id];
    $(id).setAttribute('aria-valuetext', estado[id] + ' centímetros');
  }
  for (const id in pasos) {
    $('o-' + id).value = estado[id];
    const [, a, b] = pasos[id];
    document.querySelector(`[data-p=${id}][data-d='-1']`).disabled = estado[id] === a;
    document.querySelector(`[data-p=${id}][data-d='1']`).disabled = estado[id] === b;
  }
  for (const grupo of ['acabado', 'frente']) $('taller').elements[grupo].value = estado[grupo];
  document.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === modelo));
  const plano = $('plano');
  plano.style.gridTemplateColumns = `repeat(${estado.columnas}, minmax(0, 1fr))`;
  const foco = document.activeElement?.dataset?.c;
  plano.innerHTML = estado.celdas
    .map((t, i) => `<button type="button" data-c="${i}" data-t="${t}" aria-label="Fila ${Math.floor(i / estado.columnas) + 1}, columna ${(i % estado.columnas) + 1}: ${nombres[t]}"><span>${estado.columnas > 3 ? nombres[t][0] : nombres[t]}</span></button>`)
    .join('');
  if (foco) plano.querySelector(`[data-c='${foco}']`)?.focus();
  const piezas = corte();
  $('piezas').innerHTML = piezas.map(([n, q, a, b]) => `<tr><td>${n}</td><td>${q}</td><td>${a.toLocaleString('es-CL')}</td><td>${b.toLocaleString('es-CL')}</td></tr>`).join('');
  const m2 = piezas.reduce((t, [, q, a, b]) => t + (q * a * b) / 1e6, 0);
  $('superficie').textContent = m2.toLocaleString('es-CL', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' m²';
  $('precio').textContent = pesos(precio(piezas));
  $('detalle').textContent = `${estado.ancho} × ${estado.alto} × ${estado.fondo} cm`;
  // Un solo armado por cuadro mientras se arrastra una medida.
  pendiente ||= requestAnimationFrame(() => {
    pendiente = 0;
    visor?.armar(estado);
  });
}
function dividir(id, d) {
  const antes = structuredClone(estado);
  estado[id] += d;
  estado.celdas = Array.from({ length: estado.filas * estado.columnas }, (_, i) => {
    const f = Math.floor(i / estado.columnas),
      c = i % estado.columnas;
    return f < antes.filas && c < antes.columnas ? antes.celdas[f * antes.columnas + c] : A;
  });
  modelo = '';
  actualizar();
}
function cambiar(i) {
  const orden = [A, P, C];
  estado.celdas[i] = orden[(orden.indexOf(estado.celdas[i]) + 1) % 3];
  modelo = '';
  actualizar();
}
$('taller').addEventListener('input', (e) => {
  const { id, name, value } = e.target;
  if (id in medidas) {
    estado[id] = Number(value);
    modelo = '';
  } else if (name) estado[name] = value;
  actualizar();
});
$('taller').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.m) {
    modelo = b.dataset.m;
    Object.assign(estado, structuredClone(modelos[modelo]));
    actualizar();
  } else if (b.dataset.p) dividir(b.dataset.p, Number(b.dataset.d));
  else if (b.dataset.c) cambiar(Number(b.dataset.c));
});
let abierto = false;
$('abrir').onclick = () => {
  abierto = !abierto;
  $('abrir').setAttribute('aria-pressed', abierto);
  $('abrir').textContent = abierto ? 'Cerrar puertas y cajones' : 'Abrir puertas y cajones';
  visor?.abrir(abierto);
};
$('taller').onsubmit = (e) => {
  e.preventDefault();
  const n = (t) => estado.celdas.filter((x) => x === t).length;
  finish({
    title: 'Tu mueble está medido',
    note: 'El taller recibiría estas medidas y la lista de corte.',
    rows: [
      ['Medidas', `${estado.ancho} × ${estado.alto} × ${estado.fondo} cm`],
      ['Módulos', `${n(A)} abiertos, ${n(P)} con puerta, ${n(C)} con cajón`],
      ['Estructura', acabados[estado.acabado].nombre],
      ['Frentes', acabados[estado.frente].nombre],
      ['Precio', $('precio').textContent],
    ],
  });
};
actualizar();
document.fonts.load('650 58px Archivo').finally(() => {
  try {
    visor = mueble(document.querySelector('#visor canvas'), acabados, cambiar);
    visor.armar(estado);
  } catch {
    document.querySelector('#visor canvas').hidden = true;
  }
});
