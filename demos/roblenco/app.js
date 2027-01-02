import { mueble } from '../visor.js?v=2';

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
    ['Puertas', puertas, ch - 5, cw - 5],
    ['Frentes de cajón', cajones, cw - 5, Math.round(ch > 300 ? ch / 2 : ch) - 5],
    ['Trasera', 1, W - 10, H - 10],
  ].filter((p) => p[1] > 0);
}
/* Reparte las piezas en tableros por franjas, de la más alta a la más baja.
   La trasera va en lámina delgada, así que no ocupa tablero. */
const TABLERO = [2500, 1830],
  SIERRA = 4;
const frontal = (n) => /Puertas|Frentes/.test(n);
function repartir(piezas) {
  const grupos = new Map();
  piezas.forEach(([n, q, a, b], i) => {
    if (n === 'Trasera') return;
    const mat = frontal(n) ? estado.frente : estado.acabado;
    if (!grupos.has(mat)) grupos.set(mat, []);
    for (let k = 0; k < q; k++) grupos.get(mat).push({ i, w: Math.max(a, b), h: Math.min(a, b) });
  });
  const tableros = [];
  for (const [mat, lista] of grupos) {
    lista.sort((a, b) => b.h - a.h || b.w - a.w);
    const propios = [];
    for (const p of lista) {
      let puesto;
      for (const t of propios) {
        const f = t.franjas.find((f) => p.h <= f.h && f.x + p.w <= TABLERO[0]);
        if (f) puesto = [t, f];
        else if (t.y + p.h <= TABLERO[1]) {
          const nueva = { y: t.y, h: p.h, x: 0 };
          t.franjas.push(nueva);
          t.y += p.h + SIERRA;
          puesto = [t, nueva];
        }
        if (puesto) break;
      }
      if (!puesto) {
        const f = { y: 0, h: p.h, x: 0 },
          t = { mat, franjas: [f], y: p.h + SIERRA, piezas: [] };
        propios.push(t);
        puesto = [t, f];
      }
      const [t, f] = puesto;
      t.piezas.push({ ...p, x: f.x, y: f.y });
      f.x += p.w + SIERRA;
    }
    tableros.push(...propios);
  }
  return tableros;
}
const letra = (i) => String.fromCharCode(65 + i);
function dibujarCorte(piezas) {
  const tableros = repartir(piezas);
  const cuenta = {};
  $('tableros').innerHTML = tableros
    .map((t, k) => {
      const a = acabados[t.mat];
      // Los tableros chicos llevan la letra más grande para que se lea.
      const letras = k ? 130 : 76;
      cuenta[t.mat] = (cuenta[t.mat] || 0) + 1;
      const cuerpos = t.piezas
        .map((p) => {
          return `<g data-i="${p.i}"><rect class="pieza" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${a.color}"/><text style="font-size:${Math.min(letras, p.h * 0.7, p.w * 0.7).toFixed()}px" x="${p.x + p.w / 2}" y="${p.y + p.h / 2}" fill="${a.oscuro ? '#fff' : '#1c2622'}">${letra(p.i)}</text></g>`;
        })
        .join('');
      return `<figure><figcaption>Tablero ${a.nombre.toLowerCase()}${cuenta[t.mat] > 1 ? ' ' + cuenta[t.mat] : ''}</figcaption><svg viewBox="-4 -4 2508 1838" role="img" aria-label="Tablero ${a.nombre.toLowerCase()} con ${t.piezas.length} piezas ubicadas"><rect class="base" width="2500" height="1830"/>${cuerpos}</svg></figure>`;
    })
    .join('');
  const n = tableros.length;
  const m2 = tableros.reduce((t, b) => t + b.piezas.reduce((s, p) => s + p.w * p.h, 0), 0) / 1e6;
  $('resumen').innerHTML = `<b>${n} ${n === 1 ? 'tablero' : 'tableros'}</b> para ${m2.toLocaleString('es-CL', { maximumFractionDigits: 1 })} m² de piezas. El sobrante sirve para otro encargo.`;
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
  $('piezas').innerHTML = piezas
    .map(([n, q, a, b], i) => `<tr data-i="${i}" tabindex="0" class="${n === 'Trasera' ? 'aparte' : ''}"><td><i aria-hidden="true">${letra(i)}</i>${n}${n === 'Trasera' ? ' (lámina de 6 mm)' : ''}</td><td>${q}</td><td>${a.toLocaleString('es-CL')}</td><td>${b.toLocaleString('es-CL')}</td></tr>`)
    .join('');
  dibujarCorte(piezas);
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
// Al pasar por una fila se ubica la pieza en el tablero.
function ubicar(e) {
  const fila = /leave|out/.test(e.type) ? null : e.target.closest('tr');
  const i = fila && !fila.classList.contains('aparte') ? fila.dataset.i : null;
  $('tableros').classList.toggle('elige', i !== null);
  $('tableros').querySelectorAll('g').forEach((g) => g.classList.toggle('activa', g.dataset.i === i));
}
for (const n of ['pointerover', 'pointerleave', 'focusin', 'focusout']) $('piezas').addEventListener(n, ubicar);

const vista = { abrir: false, desarmar: false, persona: false };
const textos = { abrir: ['Abrir', 'Cerrar'], desarmar: ['Desarmar', 'Armar'], persona: ['Comparar tamaño', 'Quitar persona'] };
function alternar(id, si = !vista[id]) {
  vista[id] = si;
  $(id).setAttribute('aria-pressed', si);
  $(id).textContent = textos[id][Number(si)];
  visor?.[id](si);
  $('pista').textContent = vista.desarmar ? 'Así llegan las piezas del taller' : vista.persona ? 'La figura mide 170 cm' : 'Toca un módulo para cambiarlo';
}
for (const id in vista)
  $(id).onclick = () => {
    // Desarmado no se abren puertas ni cabe la figura.
    if (id === 'desarmar') {
      alternar('abrir', false);
      alternar('persona', false);
    } else if (vista.desarmar) alternar('desarmar', false);
    alternar(id);
  };
$('taller').onsubmit = (e) => {
  e.preventDefault();
  const n = (t) => estado.celdas.filter((x) => x === t).length;
  finish({
    title: 'Tu mueble está medido',
    note: 'El taller recibiría estas medidas y el plano de corte.',
    image: visor?.foto(),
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
    // Sin 3D, esos botones no harían nada.
    document.querySelector('.mandos').hidden = true;
    document.querySelector('#visor canvas').hidden = true;
  }
});
