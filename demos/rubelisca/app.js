import { labial } from '../visor.js?v=1';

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
    rows: [
      ['Tono', tonos[estado.tono][0]],
      ['Acabado', acabados[estado.acabado]],
      ['Envase', envases[estado.envase]],
      ['Grabado', $('nombre').value.trim() || 'Sin grabado'],
      ['Precio', pesos(precio())],
    ],
  });
};

/* Lienzo de prueba: cada pasada deja estrías como una barra real. */
const lienzo = $('lienzo'),
  g = lienzo.getContext('2d');
const cerdas = Array.from({ length: 64 }, (_, i) => {
  const y = (i / 63 - 0.5) * 2;
  const n = Math.abs(Math.sin(i * 12.9898) * 43.7) % 1;
  return { y, n, falta: Math.abs(y) > 0.8 && n > 0.55 };
});
const mezcla = (c, otro, t) => {
  const v = (h, k) => parseInt(h.slice(k, k + 2), 16);
  return `rgb(${[1, 3, 5].map((k) => Math.round(v(c, k) + (v(otro, k) - v(c, k)) * t)).join()})`;
};
let previo;
function pasar(x, y) {
  if (!previo) return (previo = { x, y, w: 44 });
  const dx = x - previo.x,
    dy = y - previo.y,
    d = Math.hypot(dx, dy);
  if (d < 3) return;
  const ancho = Math.min(66, previo.w + d * 0.3);
  const nx = -dy / d,
    ny = dx / d;
  const ax = previo.nx ?? nx,
    ay = previo.ny ?? ny;
  const c = tonos[estado.tono][1];
  g.lineCap = 'round';
  // Color opaco por estría: las pasadas no se oscurecen al superponerse.
  for (const s of cerdas) {
    if (s.falta) continue;
    const luz = estado.acabado === 'mate' ? 0 : Math.exp(-(((s.y + 0.38) / 0.13) ** 2)) * (estado.acabado === 'brillo' ? 0.6 : 0.2);
    g.strokeStyle = luz > 0.05 ? mezcla(c, '#ffffff', luz) : mezcla(c, s.n > 0.5 ? '#ffffff' : '#000000', s.n > 0.5 ? (s.n - 0.5) * 0.14 : s.n * 0.24);
    g.lineWidth = Math.abs(s.y) > 0.8 ? 2 : 4;
    g.beginPath();
    g.moveTo(previo.x + ax * s.y * previo.w, previo.y + ay * s.y * previo.w);
    g.lineTo(x + nx * s.y * ancho, y + ny * s.y * ancho);
    g.stroke();
  }
  previo = { x, y, w: ancho, nx, ny };
}
const punto = (e) => {
  const r = lienzo.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * 1400, ((e.clientY - r.top) / r.height) * 900];
};
lienzo.onpointerdown = (e) => {
  lienzo.setPointerCapture(e.pointerId);
  previo = null;
  pasar(...punto(e));
};
lienzo.onpointermove = (e) => {
  if (!lienzo.hasPointerCapture(e.pointerId)) return;
  for (const p of e.getCoalescedEvents?.() || [e]) pasar(...punto(p));
};
let fila = 0;
function muestra() {
  previo = null;
  const y = 190 + (fila++ % 3) * 255;
  for (let i = 0; i <= 90; i++) pasar(170 + i * 11.6, y + Math.sin(i / 17 + fila) * 34);
}
$('trazo').onclick = muestra;
$('limpiar').onclick = () => {
  g.clearRect(0, 0, 1400, 900);
  fila = 0;
};
$('pieles').onchange = (e) => (lienzo.style.backgroundColor = pieles[e.target.value]);
actualizar(true);
const inicial = estado.tono;
for (const t of [0, 2, 3]) {
  estado.tono = t;
  muestra();
}
estado.tono = inicial;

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
