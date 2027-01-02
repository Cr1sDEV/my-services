import { labial } from '../visor.js?v=2';

const $ = (id) => document.getElementById(id);
const { finish, pesos } = window.Demo;
const tonos = [
  ['Copihue', '#b3122b'],
  ['Guinda', '#760f2a'],
  ['Frambuesa', '#c01d58'],
  ['Coral', '#dc4a35'],
  ['Ladrillo', '#a23b28'],
  ['Arcilla', '#a9604b'],
  ['Rosa seco', '#b4586a'],
  ['Ciruela', '#5b1836'],
];
const acabados = { mate: 'Mate', satin: 'Satín', brillo: 'Brillo' };
const envases = { dorado: 'Dorado', noche: 'Noche', perla: 'Perla' };
const pieles = ['#f6d9c5', '#e5b797', '#c98f68', '#94603f', '#583624'];
const estado = { tono: 0, acabado: 'satin', envase: 'dorado', piel: 1 };
let visor;

const radio = (name, v, dentro, etiqueta, marcado) =>
  `<label><input type="radio" name="${name}" value="${v}" ${etiqueta ? `aria-label="${etiqueta}"` : ''} ${marcado ? 'checked' : ''}>${dentro}</label>`;
// Cada muestra es un trazo de barra, con bordes ligeramente distintos.
$('tonos').innerHTML = tonos
  .map(([n, c], i) => {
    const a = (i * 7) % 5,
      b = (i * 3) % 4;
    return radio('tono', i, `<svg viewBox="0 0 58 74" aria-hidden="true"><path fill="${c}" d="M${12 + a} ${9 - b}C${22 + b} 2 ${40 - a} 4 ${46 + b} ${9 + a}c3 15-2 32 ${1 - b} 50-${8 + a} 8-${24 + b} ${7 + a}-${34 - a} ${3 - b}C${9 + b} 45 ${14 - a} 26 ${12 + a} ${9 - b}Z"/></svg>`, n, !i);
  })
  .join('');
const lista = (id, name, datos) =>
  ($(id).innerHTML = Object.entries(datos).map(([v, n]) => radio(name, v, `<span>${n}</span>`, '', estado[name] === v)).join(''));
lista('acabados', 'acabado', acabados);
lista('envases', 'envase', envases);
$('pieles').innerHTML = pieles.map((c, i) => radio('piel', i, `<i style="background:${c}"></i>`, 'Piel ' + (i + 1) + ' de 5', i === estado.piel)).join('');

const precio = () => 12990 + ($('nombre').value.trim() ? 2000 : 0);
function actualizar(ya) {
  const [n, c] = tonos[estado.tono];
  document.documentElement.style.setProperty('--tono', c);
  $('tono-nombre').textContent = n;
  $('precio').textContent = pesos(precio());
  visor?.tono(c, ya);
  visor?.acabado(estado.acabado);
}
$('pedido').addEventListener('change', (e) => {
  const { name, value } = e.target;
  if (!(name in estado)) return;
  estado[name] = name === 'tono' ? Number(value) : value;
  if (name === 'envase') visor?.envase(value);
  else {
    tapar(false);
    actualizar();
  }
});
$('nombre').oninput = () => {
  visor?.grabar($('nombre').value.trim());
  visor?.centrar();
  actualizar();
};
$('subir').oninput = (e) => {
  tapar(false);
  visor?.subir(Number(e.target.value));
};
let tapado = false;
function tapar(si) {
  if (tapado === si) return;
  tapado = si;
  $('tapar').setAttribute('aria-pressed', si);
  $('tapar').textContent = si ? 'Quitar la tapa' : 'Poner la tapa';
  visor?.tapar(si);
}
$('tapar').onclick = () => tapar(!tapado);
$('pedido').onsubmit = (e) => {
  e.preventDefault();
  finish({
    title: 'Tu labial está listo',
    image: visor?.foto(),
    rows: [
      ['Tono', tonos[estado.tono][0]],
      ['Acabado', acabados[estado.acabado]],
      ['Envase', envases[estado.envase]],
      ['Grabado', $('nombre').value.trim() || 'Sin grabado'],
      ['Precio', pesos(precio())],
    ],
  });
};

/* Piel de prueba: cada pasada deja estrías, parte y termina despareja. */
const lienzo = $('lienzo'),
  g = lienzo.getContext('2d');
const ruido = (n) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};
// Ruido continuo a lo largo del trazo, para zonas secas y brillos irregulares.
const onda = (n) => {
  const i = Math.floor(n),
    f = n - i;
  return ruido(i) + (ruido(i + 1) - ruido(i)) * f * f * (3 - 2 * f);
};
const CERDAS = 84;
const cerdas = Array.from({ length: CERDAS }, (_, i) => {
  const y = (i / (CERDAS - 1) - 0.5) * 2;
  const borde = Math.max(0, Math.abs(y) - 0.72) / 0.28;
  return { y, i, n: ruido(i + 1), borde, parte: ruido(i * 3.7) * 26 + borde * 46, sigue: ruido(i * 5.1) * 30 * (1 - borde) + 4 };
});
const mezcla = (c, otro, t) => {
  const v = (h, k) => parseInt(h.slice(k, k + 2), 16);
  return `rgb(${[1, 3, 5].map((k) => Math.round(v(c, k) + (v(otro, k) - v(c, k)) * t)).join()})`;
};
const brillos = { mate: 0, satin: 0.26, brillo: 0.66 };
const usados = new Set();
function anotar() {
  const t = [...usados];
  $('usados').textContent = t.length ? `En tu piel: ${t.length > 1 ? t.slice(0, -1).join(', ') + ' y ' + t.at(-1) : t[0]}` : '';
}
let previo;
function pasar(x, y) {
  if (!previo) return (previo = { x, y, w: 46, d: 0 });
  const dx = x - previo.x,
    dy = y - previo.y,
    d = Math.hypot(dx, dy);
  if (d < 3) return;
  const ancho = Math.min(68, previo.w + d * 0.16);
  const nx = -dy / d,
    ny = dx / d;
  const ax = previo.nx ?? nx,
    ay = previo.ny ?? ny;
  const largo = previo.d + d;
  const c = tonos[estado.tono][1];
  const brillo = brillos[estado.acabado];
  g.lineCap = 'butt';
  // Color opaco por estría: las pasadas no se oscurecen al superponerse.
  for (const s of cerdas) {
    if (largo < s.parte) continue;
    const seco = onda(largo / 34 + s.i * 7.3);
    if (s.borde && seco < s.borde * 0.62) continue;
    const vaiven = onda(largo / 90 + s.i * 0.35) - 0.5;
    const luz = brillo * Math.exp(-(((s.y + 0.36 + vaiven * 0.12) / 0.15) ** 2)) * (0.62 + 0.38 * onda(largo / 46));
    const veta = (s.n - 0.5) * 0.2 + vaiven * 0.1 - s.borde * 0.05;
    g.strokeStyle = luz > 0.05 ? mezcla(c, '#ffffff', luz) : mezcla(c, veta > 0 ? '#ffffff' : '#000000', Math.abs(veta));
    g.lineWidth = (ancho / CERDAS) * 2.9;
    g.beginPath();
    // Retroceder un pelo evita rendijas entre tramos.
    g.moveTo(previo.x - (dx / d) * 1.2 + ax * s.y * previo.w, previo.y - (dy / d) * 1.2 + ay * s.y * previo.w);
    g.lineTo(x + nx * s.y * ancho, y + ny * s.y * ancho);
    g.stroke();
  }
  previo = { x, y, w: ancho, nx, ny, d: largo, ux: dx / d, uy: dy / d };
}
function levantar() {
  // La barra se despega por partes: unas estrías llegan más lejos que otras.
  if (previo?.d > 40) {
    const c = tonos[estado.tono][1];
    g.lineWidth = (previo.w / CERDAS) * 2.6;
    for (const s of cerdas) {
      if (s.borde > 0.4) continue;
      g.strokeStyle = mezcla(c, s.n > 0.5 ? '#ffffff' : '#000000', Math.abs(s.n - 0.5) * 0.2);
      const x = previo.x + previo.nx * s.y * previo.w,
        y = previo.y + previo.ny * s.y * previo.w;
      g.beginPath();
      g.moveTo(x - previo.ux * 2, y - previo.uy * 2);
      g.lineTo(x + previo.ux * s.sigue, y + previo.uy * s.sigue);
      g.stroke();
    }
    usados.add(tonos[estado.tono][0]);
    anotar();
  }
  previo = null;
}
/* Beso: dos labios a los que se les quitan los pliegues y las zonas sin presión. */
let besos = 0;
function besar(x, y, escala = 1) {
  const n = ++besos * 31;
  const t = document.createElement('canvas');
  t.width = 440;
  t.height = 280;
  const b = t.getContext('2d');
  b.translate(220, 130);
  const c = tonos[estado.tono][1];
  const tinta = b.createLinearGradient(0, -80, 0, 100);
  tinta.addColorStop(0, mezcla(c, '#000000', 0.08));
  tinta.addColorStop(0.5, c);
  tinta.addColorStop(1, mezcla(c, '#000000', 0.05));
  b.fillStyle = tinta;
  b.fill(new Path2D('M-182 4C-142-26-96-80-52-82C-30-82-14-66 0-63C14-66 30-82 52-82C96-80 142-26 182 4C122-4 62-15 30-11C14-7-14-7-30-11C-62-15-122-4-182 4Z'));
  b.fill(new Path2D('M-160 17C-112 7-60 5-28 11C-12 14 12 14 28 11C60 5 112 7 160 17C124 68 62 99 0 99C-62 99-124 68-160 17Z'));
  b.globalCompositeOperation = 'destination-out';
  b.lineCap = 'round';
  for (let i = -19; i <= 19; i++)
    for (const [desde, hasta, lado] of [[-4, -88, 1], [8, 104, 2]]) {
      const r = (k) => ruido(n + i * 9.1 + lado * 50 + k);
      const px = i * 9.4 + (r(1) - 0.5) * 7;
      b.globalAlpha = 0.25 + r(2) * 0.7;
      b.lineWidth = 0.7 + r(3) ** 2 * 3.6;
      const corte = 0.45 + r(4) * 0.55,
        inicio = r(5) * 0.3;
      const en = (v) => desde + (hasta - desde) * v;
      b.beginPath();
      b.moveTo(px * 0.94, en(inicio));
      b.quadraticCurveTo(px * 1.02 + (r(6) - 0.5) * 8, en((inicio + corte) / 2), px * 1.1, en(corte));
      b.stroke();
    }
  for (let i = 0; i < 420; i++) {
    const r = (k) => ruido(n * 3 + i * 4.7 + k);
    const a = r(1) * Math.PI * 2,
      // Más gastado hacia los bordes y en la línea donde se juntan los labios.
      d = 0.5 + r(2) * 0.6;
    b.globalAlpha = 0.2 + r(3) * 0.6;
    b.beginPath();
    b.ellipse(Math.cos(a) * 180 * d, 10 + Math.sin(a) * 94 * d, 0.6 + r(4) * 3.4, 0.6 + r(5) * 2, a, 0, 7);
    b.fill();
  }
  g.save();
  g.translate(x, y);
  g.rotate((ruido(n) - 0.5) * 0.5);
  g.scale(escala, escala);
  g.drawImage(t, -220, -130);
  g.restore();
  usados.add(tonos[estado.tono][0]);
  anotar();
}
const punto = (e) => {
  const r = lienzo.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * 1400, ((e.clientY - r.top) / r.height) * 900];
};
let toque;
lienzo.onpointerdown = (e) => {
  lienzo.setPointerCapture(e.pointerId);
  previo = null;
  toque = punto(e);
  pasar(...toque);
};
lienzo.onpointerup = (e) => {
  const [x, y] = punto(e);
  if (toque && Math.hypot(x - toque[0], y - toque[1]) < 14) besar(x, y);
  levantar();
  toque = null;
};
lienzo.onpointercancel = () => {
  levantar();
  toque = null;
};
lienzo.onpointermove = (e) => {
  if (!lienzo.hasPointerCapture(e.pointerId)) return;
  for (const p of e.getCoalescedEvents?.() || [e]) pasar(...punto(p));
};
let fila = 0;
function muestra() {
  previo = null;
  const y = 180 + (fila++ % 3) * 265;
  for (let i = 0; i <= 120; i++) pasar(120 + i * 6.1, y + Math.sin(i / 23 + fila) * 30 - i * 0.2);
  levantar();
}
let marca = 0;
$('trazo').onclick = muestra;
$('beso').onclick = () => {
  const [x, y] = [[1130, 250], [1150, 640], [700, 450], [330, 640], [380, 240]][marca++ % 5];
  besar(x, y);
};
$('limpiar').onclick = () => {
  g.clearRect(0, 0, 1400, 900);
  fila = marca = 0;
  usados.clear();
  anotar();
};
$('pieles').onchange = (e) => (lienzo.style.backgroundColor = pieles[e.target.value]);
actualizar(true);
const inicial = estado.tono;
for (const t of [0, 2, 3]) {
  estado.tono = t;
  muestra();
}
estado.tono = inicial;
besar(1130, 470, 1.12);
marca = 2;

document.fonts.load('60px Gloock').finally(() => {
  try {
    visor = labial(document.querySelector('#visor canvas'));
    visor.envase(estado.envase);
    visor.grabar($('nombre').value.trim());
    visor.subir(0.9);
    actualizar(true);
  } catch {
    document.querySelector('#visor canvas').hidden = true;
  }
});
