import { torta } from '../visor.js?v=2';

const $ = (id) => document.getElementById(id);
const { finish, pesos } = window.Demo;
const paleta = {
  sabor: {
    vainilla: { nombre: 'Vainilla y frambuesa', miga: '#f0d08c', poro: '#c99647', relleno: '#c52f55', muestra: '#f0d08c' },
    chocolate: { nombre: 'Chocolate y manjar', miga: '#5b3122', poro: '#2c1510', relleno: '#cf8a45', muestra: '#5b3122' },
    zanahoria: { nombre: 'Zanahoria y queso crema', miga: '#c9813d', poro: '#87471b', relleno: '#fff3da', muestra: '#c9813d' },
    terciopelo: { nombre: 'Terciopelo rojo', miga: '#a02535', poro: '#5f111d', relleno: '#fff2e4', muestra: '#a02535' },
  },
  cobertura: {
    crema: { nombre: 'Crema', color: '#fff0d6' },
    mora: { nombre: 'Mora', color: '#a86b9f' },
    rosa: { nombre: 'Rosa', color: '#f3a9b9' },
    cacao: { nombre: 'Cacao', color: '#6e432f' },
  },
  chorreo: {
    sin: { nombre: 'Sin chorreo' },
    chocolate: { nombre: 'Chocolate', color: '#3b1c13' },
    frambuesa: { nombre: 'Frambuesa', color: '#b3123c' },
    manjar: { nombre: 'Manjar', color: '#b9692a' },
  },
};
const grupos = [
  ['pisos', 'Pisos', { 1: { nombre: 'Uno' }, 2: { nombre: 'Dos' }, 3: { nombre: 'Tres' } }],
  ['sabor', 'Por dentro', paleta.sabor],
  ['cobertura', 'Cobertura', paleta.cobertura],
  ['acabado', 'Terminación', { liso: { nombre: 'Lisa' }, espatula: { nombre: 'A espátula' }, perlas: { nombre: 'Con perlas' } }],
  ['chorreo', 'Chorreo', paleta.chorreo],
  ['adorno', 'Encima', { frutos: { nombre: 'Frutos rojos' }, flores: { nombre: 'Flores' }, merengues: { nombre: 'Merengues' }, chocolate: { nombre: 'Bombones' } }],
];
const recetas = {
  'Bosque bajo': { foto: 'bosque', texto: 'Dos pisos de chocolate con moras y frambuesas.', o: { pisos: 2, sabor: 'chocolate', cobertura: 'crema', acabado: 'espatula', chorreo: 'chocolate', adorno: 'frutos' } },
  'Siesta de abril': { foto: 'siesta', texto: 'Tres pisos de vainilla cubiertos de flores.', o: { pisos: 3, sabor: 'vainilla', cobertura: 'rosa', acabado: 'perlas', chorreo: 'sin', adorno: 'flores' } },
  'Nube morada': { foto: 'nube', texto: 'Zanahoria, crema de mora y merengues.', o: { pisos: 2, sabor: 'zanahoria', cobertura: 'mora', acabado: 'liso', chorreo: 'manjar', adorno: 'merengues' } },
};
const form = $('receta');
const estado = { ...recetas['Bosque bajo'].o, mensaje: '¡Feliz día!', abierta: false };
const base = { 1: [22900, 15], 2: [42900, 30], 3: [68900, 55] };
let visor;

$('opciones').innerHTML = grupos
  .map(
    ([id, titulo, lista]) => `<fieldset><legend>${titulo}</legend><div class="fila">${Object.entries(lista)
      .map(([v, x]) => {
        const c = x.muestra || x.color;
        return `<label><input type="radio" name="${id}" value="${v}"><span class="ficha ${c ? '' : 'sola'}">${c ? `<i style="background:${c}"></i>` : ''}${x.nombre}</span></label>`;
      })
      .join('')}</div></fieldset>`,
  )
  .join('');

const nombre = (grupo, v) => grupos.find((g) => g[0] === grupo)[2][v].nombre;
function precio() {
  const [valor] = base[estado.pisos];
  return valor + (estado.chorreo === 'sin' ? 0 : 1900 * estado.pisos) + (estado.acabado === 'perlas' ? 2500 * estado.pisos : 0) + (estado.adorno === 'flores' ? 4900 : 2900);
}
function actualizar(suave) {
  for (const [id] of grupos) form.elements[id].value = estado[id];
  $('precio').textContent = pesos(precio());
  $('porciones').textContent = `Para ${base[estado.pisos][1]} personas`;
  $('abrir').setAttribute('aria-pressed', estado.abierta);
  $('abrir').textContent = estado.abierta ? 'Devolver el trozo' : 'Sacar un trozo';
  visor?.armar({ ...estado, pisos: Number(estado.pisos) }, suave);
}
form.addEventListener('change', (e) => {
  if (e.target.type !== 'radio') return;
  estado[e.target.name] = e.target.value;
  // Al cambiar el sabor, la torta se abre para mostrarlo.
  if (e.target.name === 'sabor') estado.abierta = true;
  actualizar();
});
const eco = (texto) => ($('eco').textContent = texto);
// Tocar una parte de la torta pasa a su siguiente opción.
function tocar(parte) {
  if (parte === 'velas') return soplar();
  if (parte === 'mensaje') return $('mensaje').focus();
  const [, titulo, lista] = grupos.find((g) => g[0] === parte);
  const claves = Object.keys(lista);
  estado[parte] = claves[(claves.indexOf(String(estado[parte])) + 1) % claves.length];
  actualizar();
  eco(`${titulo}: ${lista[estado[parte]].nombre}`);
}
let prendidas = false;
function prender(si) {
  prendidas = si;
  document.querySelector('.vitrina').classList.toggle('penumbra', si);
  $('velas').textContent = si ? 'Soplar las velas' : 'Encender velas';
}
function soplar() {
  if (!prendidas) return;
  prender(false);
  eco('Deseo pedido');
  visor?.soplar(() => eco('Toca la torta para cambiarla'));
}
$('velas').onclick = () => {
  if (prendidas) return soplar();
  prender(true);
  visor?.encender();
  visor?.centrar();
  actualizar(true);
  eco('Pide un deseo');
};
let espera;
$('mensaje').oninput = (e) => {
  estado.mensaje = e.target.value.trim();
  clearTimeout(espera);
  espera = setTimeout(() => actualizar(true), 120);
};
$('abrir').onclick = () => {
  estado.abierta = !estado.abierta;
  if (estado.abierta) visor?.centrar();
  actualizar();
};
$('sorpresa').onclick = () => {
  for (const [id, , lista] of grupos) {
    const claves = Object.keys(lista).filter((v) => v !== String(estado[id]));
    estado[id] = claves[Math.floor(Math.random() * claves.length)];
  }
  actualizar();
};
$('recetas').innerHTML = Object.entries(recetas)
  .map(
    ([n, { texto, foto }]) =>
      `<button data-receta="${n}"><img src="recetas/${foto}.webp" width="560" height="520" alt="" loading="lazy"><h3>${n}</h3><p>${texto}</p><span>Usar esta receta</span></button>`,
  )
  .join('');
$('recetas').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  Object.assign(estado, recetas[b.dataset.receta].o);
  actualizar();
  scrollTo({ top: 0 });
  $('visor').querySelector('canvas').focus({ preventScroll: true });
};
form.onsubmit = (e) => {
  e.preventDefault();
  document.documentElement.style.setProperty('--cierre-fondo', prendidas ? '#2b1229' : '#c9dca4');
  finish({
    title: 'Tu torta está diseñada',
    note: 'La pastelería recibiría la receta exacta.',
    image: visor?.foto(),
    rows: [
      ['Tamaño', `${estado.pisos} ${estado.pisos == 1 ? 'piso' : 'pisos'}, ${base[estado.pisos][1]} personas`],
      ['Por dentro', nombre('sabor', estado.sabor)],
      ['Cobertura', `${nombre('cobertura', estado.cobertura)}, ${nombre('acabado', estado.acabado).toLowerCase()}`],
      ['Chorreo', nombre('chorreo', estado.chorreo)],
      ['Encima', nombre('adorno', estado.adorno)],
      ['Letrero', estado.mensaje || 'Sin letrero'],
      ['Precio', pesos(precio())],
    ],
  });
};
actualizar();
document.fonts.load('60px Caprasimo').finally(() => {
  try {
    visor = torta(document.querySelector('#visor canvas'), paleta, tocar);
    actualizar(true);
  } catch {
    $('velas').hidden = $('eco').hidden = true;
    document.querySelector('#visor canvas').hidden = true;
  }
});
