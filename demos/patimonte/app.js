const $ = (id) => document.getElementById(id);
const { finish } = window.Demo;
const pelajes = {
  miel: ['Miel', '#d98b3f', '#a95f22', '#fbe6c4', '#8fd0d6'],
  nieve: ['Nieve', '#f7f1e6', '#d8cbb8', '#ffffff', '#f08a4b'],
  carbon: ['Carbón', '#3d4047', '#23252b', '#c9ccd2', '#ffc24f'],
  cacao: ['Cacao', '#7b4a31', '#54301e', '#e3c3a2', '#a9d6a2'],
  humo: ['Humo', '#9aa6ad', '#6f7c85', '#eef2f3', '#f3b7a3'],
};
const opciones = {
  especie: { perro: 'Perro', gato: 'Gato', conejo: 'Conejo' },
  marca: { lisa: 'Liso', mancha: 'Con mancha', antifaz: 'Antifaz' },
  caracter: { tranquila: 'Tranquilidad total', curiosa: 'Pura curiosidad', valiente: 'Valentía' },
};
const servicios = { control: ['Control general', 30], vacuna: ['Vacunas', 15], bano: ['Baño y corte', 60] };
const estado = { nombre: 'Pelusa', edad: 3, especie: 'perro', pelaje: 'miel', marca: 'mancha', caracter: 'curiosa', servicio: 'control', dia: 0, hora: '' };

const radio = (name, v, dentro, etiqueta) =>
  `<label><input type="radio" name="${name}" value="${v}" ${etiqueta ? `aria-label="${etiqueta}"` : ''} ${String(estado[name]) === String(v) ? 'checked' : ''}>${dentro}</label>`;
for (const [id, lista] of Object.entries(opciones))
  $(id).innerHTML = Object.entries(lista).map(([v, n]) => radio(id, v, `<span>${n}</span>`)).join('');
$('pelaje').innerHTML = Object.entries(pelajes).map(([v, p]) => radio('pelaje', v, `<i style="background:${p[1]}"></i>`, p[0])).join('');
$('servicios').innerHTML = Object.entries(servicios).map(([v, [n, m]]) => radio('servicio', v, `<span>${n}<small>${m} min</small></span>`)).join('');

/* El retrato se dibuja por piezas para que cada opción cambie solo lo suyo. */
function retrato() {
  const [, pelo, sombra, claro] = pelajes[estado.pelaje];
  const e = estado.especie;
  const ojos = { x: e === 'conejo' ? 27 : 30, y: e === 'perro' ? 98 : 104 };
  const formas = {
    perro: {
      atras: '',
      cabeza: 'M100 38c38 0 58 22 60 58 2 42-22 74-60 74s-62-32-60-74c2-36 22-58 60-58Z',
      orejas: `<path fill="${sombra}" d="M56 52C30 40 12 62 14 96c1 26 10 42 22 42 14 0 18-22 20-44Zm88 0c26-12 44 10 42 44-1 26-10 42-22 42-14 0-18-22-20-44Z"/>`,
      hocico: `<path fill="${claro}" d="M100 104c24 0 36 16 34 36-2 18-16 28-34 28s-32-10-34-28c-2-20 10-36 34-36Z"/><path fill="#27201f" d="M100 128c-10 0-17-8-16-14 1-5 8-7 16-7s15 2 16 7c1 6-6 14-16 14Z"/><path class="linea" d="M100 128v11m0 0c-4 8-14 9-20 4m20-4c4 8 14 9 20 4"/>`,
    },
    gato: {
      atras: `<path fill="${pelo}" d="M44 92 42 30c0-6 6-8 10-4l40 34Zm112 0 2-62c0-6-6-8-10-4l-40 34Z"/><path fill="#f0a8a0" d="m54 74-2-32 24 21Zm92 0 2-32-24 21Z"/>`,
      cabeza: 'M100 50c42 0 66 24 66 60 0 38-28 60-66 60s-66-22-66-60c0-36 24-60 66-60Z',
      orejas: '',
      hocico: `<path fill="${claro}" d="M100 122c8-6 32-4 32 16 0 16-14 26-32 26s-32-10-32-26c0-20 24-22 32-16Z"/><path fill="#d8655f" d="M90 122h20c3 0 3 3 1 5l-8 8c-2 2-4 2-6 0l-8-8c-2-2-2-5 1-5Z"/><path class="linea" d="M100 136v6m0 0c-3 7-12 8-17 3m17-3c3 7 12 8 17 3"/><path class="linea fina" d="m58 128-36-7m36 16-35 5m119-14 36-7m-36 16 35 5"/>`,
    },
    conejo: {
      atras: `<path fill="${pelo}" d="M80 74C56 40 50-8 66-16c18-8 30 40 30 84Zm40 0c24-34 30-82 14-90-18-8-30 40-30 84Z"/><path fill="#f0a8a0" d="M82 56C68 30 64 0 70-4c8-3 16 28 18 60Zm36 0c14-26 18-56 12-60-8-3-16 28-18 60Z"/>`,
      cabeza: 'M100 54c34 0 56 24 56 58 0 36-24 58-56 58s-56-22-56-58c0-34 22-58 56-58Z',
      orejas: '',
      hocico: `<path fill="${claro}" d="M100 126c8-6 28-3 28 14 0 14-12 23-28 23s-28-9-28-23c0-17 20-20 28-14Z"/><path fill="#fff" stroke="#27201f" stroke-width="2" d="M93 146h14v13c0 3-2 4-4 4h-6c-2 0-4-1-4-4Zm7 0v16"/><path fill="#d8655f" d="M91 124h18c3 0 3 3 1 5l-7 7c-2 2-4 2-6 0l-7-7c-2-2-2-5 1-5Z"/><path class="linea" d="M100 136v8m0 0c-3 5-10 6-15 2m15-2c3 5 10 6 15 2"/>`,
    },
  }[e];
  const marcas = {
    lisa: '',
    mancha: `<path fill="${sombra}" d="M${100 + ojos.x - 26} ${ojos.y - 20}c10-22 40-26 54-8 12 18 6 46-14 50-24 4-50-18-40-42Z"/>`,
    antifaz: `<path fill="${sombra}" d="M20 30h160v72c-16 20-54 24-68 4-4-14-8-38-12-46-4 8-8 32-12 46-14 20-52 16-68-4Z"/>`,
  }[estado.marca];
  const claroOjo = estado.pelaje === 'carbon' || (estado.marca !== 'lisa' && estado.pelaje !== 'nieve');
  const ojo = (x, lado) => {
    if (estado.caracter === 'tranquila')
      return `<path class="linea ${claroOjo && (lado > 0 || estado.marca === 'antifaz' || estado.pelaje === 'carbon') ? 'clara' : ''}" d="M${x - 10} ${ojos.y}c5 7 15 7 20 0"/>`;
    const r = estado.caracter === 'curiosa' ? 12 : 9.5;
    const ceja = estado.caracter === 'valiente' ? `<path class="linea gruesa" stroke="${sombra}" d="M${x - 12 * lado * -1} ${ojos.y - 21}L${x - 11 * lado} ${ojos.y - 14}"/>` : '';
    return `<circle cx="${x}" cy="${ojos.y}" r="${r + 3}" fill="#fff"/><circle cx="${x}" cy="${ojos.y}" r="${r}" fill="#241d1c"/><circle cx="${x + 4}" cy="${ojos.y - 4}" r="${r / 3}" fill="#fff"/>${ceja}`;
  };
  const gira = { tranquila: 0, curiosa: 8, valiente: -3 }[estado.caracter];
  $('retrato').style.background = pelajes[estado.pelaje][4];
  let svg = $('retrato').firstElementChild;
  if (!svg) {
    $('retrato').innerHTML = `<svg viewBox="0 -24 200 236" role="img"><style>.linea{fill:none;stroke:#27201f;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}.fina{stroke-width:2;opacity:.6}.gruesa{stroke-width:6}.clara{stroke:#fff}</style><g id="cuerpo"></g><g class="cabeza"></g></svg>`;
    svg = $('retrato').firstElementChild;
  }
  svg.setAttribute('aria-label', `${opciones.especie[e]} de pelaje ${pelajes[estado.pelaje][0].toLowerCase()}`);
  svg.querySelector('#cuerpo').innerHTML = `<path fill="${pelo}" d="M34 226c0-46 28-72 66-72s66 26 66 72Z"/><path fill="${claro}" d="M74 226c0-30 8-50 26-50s26 20 26 50Z"/><path fill="none" stroke="#c9460f" stroke-width="11" stroke-linecap="round" d="M58 172c22 17 62 17 84 0"/><circle cx="100" cy="191" r="10" fill="#ffd25e" stroke="#9b6a12" stroke-width="2"/>`;
  const g = svg.querySelector('.cabeza');
  g.style.transform = `rotate(${gira}deg)`;
  g.innerHTML = `${formas.atras}<clipPath id="corte"><path d="${formas.cabeza}"/></clipPath><path fill="${pelo}" d="${formas.cabeza}"/><g clip-path="url(#corte)">${marcas}</g>${formas.orejas}${formas.hocico}${ojo(100 - ojos.x, -1)}${ojo(100 + ojos.x, 1)}`;
}

const fechas = [];
for (let d = new Date(), i = 1; fechas.length < 6; i++) {
  const f = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
  if (f.getDay()) fechas.push(f);
}
const dia = (f, o) => f.toLocaleDateString('es-CL', o).replace('.', '');
$('dias').innerHTML = fechas.map((f, i) => radio('dia', i, `<span>${dia(f, { weekday: 'short' })}<b class="num">${f.getDate()}</b>${dia(f, { month: 'short' })}</span>`)).join('');
function horas() {
  const f = fechas[estado.dia];
  $('horas').innerHTML = ['09:30', '10:15', '11:00', '12:15', '15:00', '16:00', '17:15', '18:30']
    .map((h, i) => {
      const ocupada = (f.getDate() * 7 + i * 5) % 3 === 0 || (f.getDay() === 6 && i > 3);
      return `<label><input type="radio" name="hora" value="${h}" ${ocupada ? 'disabled' : ''} ${estado.hora === h && !ocupada ? 'checked' : ''}><span class="num">${h}</span></label>`;
    })
    .join('');
  if (!$('horas').querySelector(':checked')) estado.hora = '';
}
function actualizar() {
  const nombre = estado.nombre.trim() || 'Sin nombre';
  $('v-nombre').textContent = nombre;
  $('v-nombre').classList.toggle('largo', nombre.length > 8);
  $('para').textContent = estado.nombre.trim() || 'tu mascota';
  $('v-especie').textContent = opciones.especie[estado.especie];
  const edad = estado.edad === 0 ? 'Menos de 1 año' : estado.edad + (estado.edad === 1 ? ' año' : ' años');
  $('v-edad').textContent = $('o-edad').value = edad;
  $('edad').setAttribute('aria-valuetext', edad);
  $('v-caracter').textContent = opciones.caracter[estado.caracter];
  let n = 7;
  for (const c of nombre + estado.especie) n = (n * 31 + c.charCodeAt(0)) % 9000;
  $('numero').textContent = 'N.º ' + (n + 1000);
  const visita = estado.hora && `${dia(fechas[estado.dia], { weekday: 'short', day: 'numeric' })}, ${estado.hora}`;
  $('v-visita').textContent = visita || 'Sin hora';
  const b = $('agenda').querySelector('.principal');
  b.disabled = !visita;
  b.textContent = visita ? `Pedir hora: ${visita}` : 'Elige una hora';
}
function cambio(e) {
  const { name, value } = e.target;
  if (!(name in estado)) return;
  estado[name] = name === 'edad' || name === 'dia' ? Number(value) : value;
  if (name === 'dia') horas();
  if (['especie', 'pelaje', 'marca', 'caracter'].includes(name)) retrato();
  if (['dia', 'hora'].includes(name)) $('timbre').hidden = true;
  actualizar();
}
$('ajustes').addEventListener('input', cambio);
$('agenda').addEventListener('input', cambio);
$('ajustes').onsubmit = (e) => e.preventDefault();
$('agenda').onsubmit = (e) => {
  e.preventDefault();
  $('timbre').hidden = false;
  finish({
    title: `La hora de ${$('para').textContent} está lista`,
    note: 'También quedó anotada en su carnet.',
    rows: [
      ['Paciente', `${estado.nombre.trim() || 'Sin nombre'}, ${opciones.especie[estado.especie].toLowerCase()}`],
      ['Atención', servicios[estado.servicio][0]],
      ['Día', dia(fechas[estado.dia], { weekday: 'long', day: 'numeric', month: 'long' })],
      ['Hora', estado.hora],
      ['Duración', servicios[estado.servicio][1] + ' min'],
    ],
  });
};
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches)
  document.querySelector('.cumbre').addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5,
      y = e.clientY / innerHeight - 0.5;
    $('carnet').style.setProperty('--ry', x * 11 + 'deg');
    $('carnet').style.setProperty('--rx', y * -9 + 'deg');
    document.querySelectorAll('[data-capa]').forEach((c) => (c.style.translate = `${x * -14 * c.dataset.capa}px 0`));
  });
retrato();
horas();
actualizar();
