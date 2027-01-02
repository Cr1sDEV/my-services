import { pan } from '../visor.js?v=2';

const $ = (id) => document.getElementById(id);
const { finish, pesos } = window.Demo;
const panes = [
  { id: 'marraqueta', hora: 6.5, nombre: 'Marraqueta', plural: 'marraquetas', precio: 350, foto: 'marraqueta-pan', texto: 'Crujiente por fuera. La primera tanda del día.', modelo: 'marraqueta' },
  { id: 'amasado', hora: 8, nombre: 'Pan amasado', plural: 'panes amasados', precio: 450, foto: 'pan-amasado', texto: 'Miga firme, listo para la mantequilla.', modelo: 'amasado', corto: 'Amasado' },
  { id: 'hallulla', hora: 9, nombre: 'Hallulla', plural: 'hallullas', precio: 320, foto: 'hallulla-pan', texto: 'Suave, pareja y pinchada a mano.', modelo: 'hallulla' },
  { id: 'pino', hora: 11.5, nombre: 'Empanada de pino', plural: 'empanadas de pino', precio: 2600, foto: 'empanada-pino', texto: 'Con huevo, aceituna y pasas.', modelo: 'empanada', corto: 'De pino' },
  { id: 'queso', hora: 12.5, nombre: 'Empanada de queso', plural: 'empanadas de queso', precio: 2200, foto: 'empanada-queso', texto: 'Masa de horno y queso fundido.', modelo: 'queso', corto: 'De queso' },
  { id: 'hojas', hora: 15, nombre: 'Torta de hojas', plural: 'tortas de hojas', precio: 18900, frio: true, foto: 'torta-pasteleria', texto: 'Hojarasca, manjar y nuez. Para doce.', modelo: 'torta', corto: 'Torta' },
  { id: 'kuchen', hora: 16, nombre: 'Kuchen de frambuesa', plural: 'kuchenes de frambuesa', precio: 9900, foto: 'kuchen-frambuesa', texto: 'Fruta entera bajo una capa de migas.', modelo: 'kuchen', corto: 'Kuchen' },
  { id: 'tarde', hora: 17.5, nombre: 'Marraqueta de la tarde', plural: 'marraquetas', precio: 350, foto: 'marraqueta-pan', texto: 'La segunda tanda, a tiempo para la once.', modelo: 'marraqueta', corto: 'Marraqueta' },
];
// Cada tramo fija el cielo y si el texto va claro. Entre tramos claros se mezcla.
const cielos = [
  [6, '#141a44', '#473a72', '#c9646a', 1],
  [6.75, '#2a3470', '#7a4b80', '#b9564f', 1],
  [7, '#f7b25f', '#fbcb86', '#feebc8'],
  [8, '#cfe0e6', '#f3dfbd', '#fff0cf'],
  [9, '#9fd3ef', '#cfe8ee', '#fff0cf'],
  [13, '#79c4f0', '#b9e2f4', '#eff8f4'],
  [15, '#a8d2e6', '#dbe6e0', '#fdf0d8'],
  [16.5, '#f2c6a4', '#f9dab9', '#fff0d8'],
  [18.75, '#f09a55', '#f7b877', '#fddcab'],
  [19, '#5a2d5e', '#94415a', '#b04f3c', 1],
  [20.5, '#0f1433', '#2b2a5c', '#5d3a68', 1],
];
const hh = (h) => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
// «el pan amasado», «la hallulla»: el artículo acompaña al nombre en las frases.
const masculino = (p) => /^(amasado|kuchen)$/.test(p.id);
const con = (p) => (masculino(p) ? 'el ' : 'la ') + p.nombre.toLowerCase();
const lapso = (h) => {
  const m = Math.round(h * 60);
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
};
const bolsa = new Map();
let hora = 7,
  cantidad = 4,
  actual,
  visor;

function cielo() {
  let i = cielos.findLastIndex((c) => c[0] <= hora);
  const a = cielos[i],
    b = cielos[i + 1] || a;
  const t = a[4] === b[4] && b !== a ? (hora - a[0]) / (b[0] - a[0]) : 0;
  const s = document.querySelector('.horno');
  ['--alto', '--medio', '--bajo'].forEach((n, k) =>
    s.style.setProperty(n, t ? `color-mix(in oklab, ${a[k + 1]}, ${b[k + 1]} ${Math.round(t * 100)}%)` : a[k + 1]),
  );
  s.classList.toggle('noche', !!a[4]);
  // El astro cruza detrás del pan: sol de 06:45 a 19:00 y luna el resto.
  const paso = a[4] ? (hora < 12 ? 0.9 : 0.16 + ((hora - 19) / 1.5) * 0.3) : (hora - 6.6) / 12.4;
  s.style.setProperty('--sol-x', (6 + paso * 88).toFixed(1) + '%');
  s.style.setProperty('--sol-y', (74 - Math.sin(paso * Math.PI) * 62).toFixed(1) + '%');
}
function mover(h) {
  hora = Number(h);
  const i = panes.findLastIndex((p) => p.hora <= hora);
  const pan = panes[Math.max(0, i)];
  const sigue = panes[i + 1];
  const edad = hora - pan.hora;
  if (pan !== actual) {
    actual = pan;
    cantidad = pan.precio > 9000 ? 1 : pan.precio > 1000 ? 2 : 4;
  }
  $('hora').value = hora;
  $('hora').setAttribute('aria-valuetext', hh(hora));
  $('reloj').textContent = hh(hora);
  const estado = document.createElement('b');
  estado.textContent = pan.nombre;
  const cuando =
    edad < 0
      ? ` está en el horno. Sale a las ${hh(pan.hora)}.`
      : edad === 0
        ? pan.frio
          ? ' acaba de llegar al mesón.'
          : ' sale justo ahora, todavía con vapor.'
        : ` salió hace ${lapso(edad)}${edad <= 0.75 && !pan.frio ? ` y sigue ${masculino(pan) ? 'tibio' : 'tibia'}` : ''}.`;
  $('estado').replaceChildren(
    estado,
    cuando + (sigue && edad >= 0 ? ` Después viene ${con(sigue)} a las ${hh(sigue.hora)}.` : ''),
  );
  document.querySelectorAll('#marcas button').forEach((b) => b.toggleAttribute('aria-current', Number(b.dataset.h) === pan.hora));
  document.querySelectorAll('#lista li').forEach((li) => li.classList.toggle('ahora-sale', li.dataset.id === pan.id));
  cielo();
  contar();
  retiro();
  visor?.luz(hora);
  visor?.mostrar(pan.modelo, !pan.frio && edad >= 0 && edad <= 0.75).catch(() => $('visor').classList.remove('listo'));
}
// Nadie puede retirar algo que todavía está en el horno.
const ultimo = () => [...bolsa.keys()].map((id) => panes.find((p) => p.id === id)).sort((a, b) => b.hora - a.hora)[0];
const pasada = () => Math.max(hora, ultimo()?.hora || 0);
function retiro() {
  const p = ultimo();
  $('retiro').textContent = hh(pasada());
  $('espera').textContent = p && p.hora > hora ? `Te esperamos a las ${hh(p.hora)}, cuando sale ${con(p)}.` : '';
}
function contar() {
  $('cantidad').value = cantidad;
  $('guardar').textContent = `Guardar ${cantidad} por ${pesos(cantidad * actual.precio)}`;
  $('menos').disabled = cantidad === 1;
}
function agregar(pan, n) {
  const id = pan.id === 'tarde' ? 'marraqueta' : pan.id;
  bolsa.set(id, (bolsa.get(id) || 0) + n);
  pintarBolsa();
}
function pintarBolsa() {
  let total = 0,
    n = 0;
  $('bolsa').replaceChildren(
    ...[...bolsa].map(([id, q]) => {
      const p = panes.find((x) => x.id === id);
      total += p.precio * q;
      n += q;
      const li = document.createElement('li');
      li.innerHTML = `<span><b class="num">${q}</b> ${q === 1 ? p.nombre.toLowerCase() : p.plural}</span><b class="num">${pesos(p.precio * q)}</b><button aria-label="Quitar ${p.nombre}">×</button>`;
      li.querySelector('button').onclick = () => {
        bolsa.delete(id);
        pintarBolsa();
        $('t-encargo').focus();
      };
      return li;
    }),
  );
  $('vacia').hidden = n > 0;
  $('cuenta').textContent = n;
  $('total').textContent = pesos(total);
  $('terminar').disabled = !n;
  retiro();
}
$('t-encargo').tabIndex = -1;

const pct = (h) => ((h - 6) / 14.5) * 100 + '%';
$('marcas').innerHTML = panes
  .map((p) => `<button data-h="${p.hora}" style="left:${pct(p.hora)}" aria-label="${p.nombre}, ${hh(p.hora)}">${p.corto || p.nombre}</button>`)
  .join('');
$('marcas').onclick = (e) => e.target.dataset.h && mover(e.target.dataset.h);
$('lista').innerHTML = panes
  .map(
    (p) => `<li data-id="${p.id}"><button class="a-las num" data-h="${p.hora}" aria-label="Ver el horno a las ${hh(p.hora)}">${hh(p.hora)}</button><img src="fotos/${p.foto}.webp" width="96" height="76" alt="" loading="lazy">
  <div><h3>${p.nombre}</h3><p>${p.texto} <span class="num">${pesos(p.precio)}</span></p></div><button data-id="${p.id}" aria-label="Agregar ${p.nombre}">Agregar</button></li>`,
  )
  .join('');
$('lista').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.h) {
    mover(b.dataset.h);
    return document.querySelector('.horno').scrollIntoView();
  }
  agregar(panes.find((p) => p.id === b.dataset.id), 1);
  b.textContent = 'Agregado';
  clearTimeout(b.reloj);
  b.reloj = setTimeout(() => (b.textContent = 'Agregar'), 1200);
};
$('hora').oninput = (e) => mover(e.target.value);
$('menos').onclick = () => (cantidad--, contar());
$('mas').onclick = () => (cantidad++, contar());
$('guardar').onclick = () => {
  agregar(actual, cantidad);
  $('guardar').textContent = 'Listo, está en tu bolsa';
  setTimeout(contar, 1400);
};
$('terminar').onclick = () =>
  finish({
    title: 'Tu bolsa quedó armada',
    note: `La panadería la tendría lista a las ${hh(pasada())}.`,
    rows: [...[...bolsa].map(([id, q]) => [panes.find((p) => p.id === id).nombre, q + ' un.']), ['Total', $('total').textContent]],
  });
pintarBolsa();
mover(7);
try {
  visor = pan(document.querySelector('#visor canvas'), 'modelos/');
  mover(7);
} catch {
  document.querySelector('#visor canvas').hidden = true;
}
