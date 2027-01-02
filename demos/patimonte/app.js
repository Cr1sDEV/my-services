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
  caracter: { tranquila: 'Calma', curiosa: 'Curiosidad', valiente: 'Valentía' },
};
const animos = { tranquila: 'Mucha calma', curiosa: 'Pura curiosidad', valiente: 'Gran valentía' };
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
      orejas: `<path class="oreja" fill="${sombra}" d="M56 52C30 40 12 62 14 96c1 26 10 42 22 42 14 0 18-22 20-44Z"/><path class="oreja" fill="${sombra}" d="M144 52c26-12 44 10 42 44-1 26-10 42-22 42-14 0-18-22-20-44Z"/>`,
      lengua: 'M90 143c-1 20 4 29 10 29s11-9 10-29c-6 5-14 5-20 0Z',
      hocico: `<path fill="${claro}" d="M100 104c24 0 36 16 34 36-2 18-16 28-34 28s-32-10-34-28c-2-20 10-36 34-36Z"/><path fill="#27201f" d="M100 128c-10 0-17-8-16-14 1-5 8-7 16-7s15 2 16 7c1 6-6 14-16 14Z"/><path class="linea" d="M100 128v11m0 0c-4 8-14 9-20 4m20-4c4 8 14 9 20 4"/>`,
    },
    gato: {
      atras: `<g class="oreja alta"><path fill="${pelo}" d="M44 92 42 30c0-6 6-8 10-4l40 34Z"/><path fill="#f0a8a0" d="m54 74-2-32 24 21Z"/></g><g class="oreja alta"><path fill="${pelo}" d="m156 92 2-62c0-6-6-8-10-4l-40 34Z"/><path fill="#f0a8a0" d="m146 74 2-32-24 21Z"/></g>`,
      lengua: 'M95 147c0 9 2 13 5 13s5-4 5-13c-3 2-7 2-10 0Z',
      cabeza: 'M100 50c42 0 66 24 66 60 0 38-28 60-66 60s-66-22-66-60c0-36 24-60 66-60Z',
      orejas: '',
      hocico: `<path fill="${claro}" d="M100 122c8-6 32-4 32 16 0 16-14 26-32 26s-32-10-32-26c0-20 24-22 32-16Z"/><path fill="#d8655f" d="M90 122h20c3 0 3 3 1 5l-8 8c-2 2-4 2-6 0l-8-8c-2-2-2-5 1-5Z"/><path class="linea" d="M100 136v6m0 0c-3 7-12 8-17 3m17-3c3 7 12 8 17 3"/><path class="linea fina" d="m58 128-36-7m36 16-35 5m119-14 36-7m-36 16 35 5"/>`,
    },
    conejo: {
      atras: `<g class="oreja alta"><path fill="${pelo}" d="M80 74C56 40 50-8 66-16c18-8 30 40 30 84Z"/><path fill="#f0a8a0" d="M82 56C68 30 64 0 70-4c8-3 16 28 18 60Z"/></g><g class="oreja alta"><path fill="${pelo}" d="M120 74c24-34 30-82 14-90-18-8-30 40-30 84Z"/><path fill="#f0a8a0" d="M118 56c14-26 18-56 12-60-8-3-16 28-18 60Z"/></g>`,
      lengua: '',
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
    const contento = `<path class="contento linea gruesa" d="M${x - 11} ${ojos.y + 5}c4-13 18-13 22 0" stroke="${claroOjo && (lado > 0 || estado.marca === 'antifaz' || estado.pelaje === 'carbon') ? '#fff' : '#27201f'}"/>`;
    if (estado.caracter === 'tranquila')
      return contento + `<path class="linea ${claroOjo && (lado > 0 || estado.marca === 'antifaz' || estado.pelaje === 'carbon') ? 'clara' : ''}" d="M${x - 10} ${ojos.y}c5 7 15 7 20 0"/>`.replace('class="linea', 'class="reposo linea');
    const r = estado.caracter === 'curiosa' ? 12 : 9.5;
    const ceja = estado.caracter === 'valiente' ? `<path class="linea gruesa" stroke="${sombra}" d="M${x - 12 * lado * -1} ${ojos.y - 21}L${x - 11 * lado} ${ojos.y - 14}"/>` : '';
    return `${contento}<g class="ojo"><circle cx="${x}" cy="${ojos.y}" r="${r + 4.5}" fill="#fff"/><g class="pupila"><circle cx="${x}" cy="${ojos.y}" r="${r}" fill="#241d1c"/><circle cx="${x + 4}" cy="${ojos.y - 4}" r="${r / 3}" fill="#fff"/></g></g>${ceja}`;
  };
  const gira = { tranquila: 0, curiosa: 8, valiente: -3 }[estado.caracter];
  $('retrato').style.background = pelajes[estado.pelaje][4];
  let svg = $('retrato').firstElementChild;
  if (!svg) {
    $('retrato').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -24 200 236" aria-hidden="true"><style>.linea{fill:none;stroke:#27201f;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}.fina{stroke-width:2;opacity:.6}.gruesa{stroke-width:6}.clara{stroke:#fff}</style><g id="cuerpo"></g><g class="cabeza"></g></svg>`;
    svg = $('retrato').firstElementChild;
  }
  svg.querySelector('#cuerpo').innerHTML = `<path fill="${pelo}" d="M34 226c0-46 28-72 66-72s66 26 66 72Z"/><path fill="${claro}" d="M74 226c0-30 8-50 26-50s26 20 26 50Z"/><path fill="none" stroke="#c9460f" stroke-width="11" stroke-linecap="round" d="M58 172c22 17 62 17 84 0"/><circle cx="100" cy="191" r="10" fill="#ffd25e" stroke="#9b6a12" stroke-width="2"/>`;
  const g = svg.querySelector('.cabeza');
  g.style.transform = `rotate(${gira}deg)`;
  g.innerHTML = `${formas.atras}<clipPath id="corte"><path d="${formas.cabeza}"/></clipPath><path fill="${pelo}" d="${formas.cabeza}"/><g clip-path="url(#corte)">${marcas}</g>${formas.orejas}${formas.hocico}<path class="lengua" fill="#e8707a" d="${formas.lengua}"/>${ojo(100 - ojos.x, -1)}${ojo(100 + ojos.x, 1)}`;
}

/* Caricias: ojos cerrados, orejas inquietas y tres corazones. */
let mimo;
$('retrato').onclick = () => {
  const r = $('retrato');
  clearTimeout(mimo);
  r.classList.remove('feliz');
  r.querySelectorAll('.corazon').forEach((c) => c.remove());
  void r.offsetWidth;
  r.classList.add('feliz');
  r.insertAdjacentHTML('beforeend', [[24, -26, 0], [48, 8, 0.14], [66, 30, 0.27]].map(([x, v, d]) => `<svg class="corazon" aria-hidden="true" viewBox="0 0 24 22" style="--x:${x}%;--v:${v}px;--d:${d}s"><path d="M12 21C3 14 0 10 0 6a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 4-3 8-12 15Z"/></svg>`).join(''));
  $('eco').textContent = `A ${$('para').textContent} le gustó`;
  mimo = setTimeout(() => {
    r.classList.remove('feliz');
    $('eco').textContent = 'Quiere más cariño';
  }, 1750);
};
document.addEventListener('pointermove', (e) => {
  const c = $('retrato').getBoundingClientRect();
  const x = e.clientX - c.left - c.width / 2,
    y = e.clientY - c.top - c.height * 0.55;
  const k = 4.6 / Math.max(90, Math.hypot(x, y));
  $('retrato').style.setProperty('--mx', (x * k).toFixed(2));
  $('retrato').style.setProperty('--my', (y * k).toFixed(2));
});

/* El carnet se dibuja en un lienzo para guardarlo como imagen. */
async function imagenCarnet() {
  const W = 1240,
    H = 765,
    lado = 520;
  const lienzo = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = lienzo.getContext('2d');
  const svg = $('retrato').querySelector('svg').cloneNode(true);
  svg.setAttribute('width', 1000);
  svg.setAttribute('height', 1180);
  svg.querySelectorAll('.contento, .lengua').forEach((n) => n.remove());
  const dibujo = new Image();
  dibujo.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await Promise.all([dibujo.decode(), document.fonts.load('750 90px Bricolage')]);
  g.beginPath();
  g.roundRect(0, 0, W, H, 48);
  g.clip();
  g.fillStyle = '#fffdf6';
  g.fillRect(0, 0, W, H);
  g.save();
  g.beginPath();
  g.rect(0, 0, lado, H);
  g.clip();
  g.fillStyle = pelajes[estado.pelaje][4];
  g.fillRect(0, 0, lado, H);
  g.drawImage(dibujo, -20, H - 636, 560, 661);
  g.restore();
  const x = lado + 62,
    ancho = W - x - 62;
  const texto = (t, px, py, tam, peso, color, tope = ancho) => {
    do g.font = `${peso} ${tam}px Bricolage, Arial, sans-serif`;
    while (g.measureText(t).width > tope && (tam -= 2) > 14);
    g.fillStyle = color;
    g.fillText(t, px, py);
  };
  texto('Carnet de paciente', x, 86, 27, 600, '#42645d');
  g.textAlign = 'right';
  texto($('numero').textContent, W - 62, 86, 27, 600, '#42645d');
  g.textAlign = 'left';
  texto($('v-nombre').textContent, x - 4, 412, 132, 750, '#12483f');
  g.fillRect(x, 452, ancho, 4);
  [['Especie', 'v-especie'], ['Edad', 'v-edad'], ['Carácter', 'v-caracter'], ['Próxima visita', 'v-visita']].forEach(([t, id], i) => {
    const px = x + (i % 2) * (ancho / 2 + 8),
      py = 506 + (i > 1) * 96;
    texto(t, px, py, 24, 500, '#42645d');
    texto($(id).textContent, px, py + 38, 33, 700, '#10332d', ancho / 2 - 12);
  });
  texto('Demo ficticia de Cr1sDEV. Patimonte no existe.', x, H - 34, 20, 500, '#42645d');
  return lienzo.toDataURL('image/png');
}
$('bajar').onclick = async () => {
  const a = document.createElement('a');
  a.href = await imagenCarnet();
  a.download = `carnet-${(estado.nombre.trim() || 'mascota').toLowerCase().replace(/[^a-z0-9ñáéíóú]+/g, '-')}.png`;
  a.click();
  $('eco').textContent = 'Carnet descargado';
};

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
  $('v-caracter').textContent = animos[estado.caracter];
  $('retrato').setAttribute('aria-label', `Hacerle cariño a ${nombre === 'Sin nombre' ? 'tu mascota' : nombre}`);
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
$('agenda').onsubmit = async (e) => {
  e.preventDefault();
  $('timbre').hidden = false;
  const image = await imagenCarnet().catch(() => '');
  finish({
    image,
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
$('eco').textContent = 'Tócale la cabeza';
