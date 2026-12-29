import { setUpQuote } from './quote.js';

const $ = (s) => document.querySelector(s);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const out = '<svg aria-hidden="true"><use href="#out"/></svg>';
const header = $('header');
const menu = $('.hamburger');
function toggleMenu(open) {
  header.classList.toggle('expanded', open);
  menu.setAttribute('aria-expanded', open);
  menu.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
  if (open) $('nav a').focus({ preventScroll: true });
}
menu.onclick = () => toggleMenu(!header.classList.contains('expanded'));
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header.classList.contains('expanded')) {
    toggleMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !header.contains(e.relatedTarget)) toggleMenu(false);
});
matchMedia('(max-width:850px)').addEventListener('change', () => toggleMenu(false));
for (const entry of document.querySelectorAll('.services details')) {
  entry.addEventListener('toggle', () => {
    if (entry.open)
      document.querySelectorAll('.services details').forEach((d) => {
        if (d !== entry) d.open = false;
      });
  });
}

const base = 'https://cr1sdev.github.io/Demos-Web/';
const demos = [
  [
    'venecia',
    'Panadería Venecia',
    base + 'panaderia-venecia/',
    'Gira el pan en 3D, recorre la vitrina y prepara un pedido desde el celular.',
  ],
  [
    'alma',
    'Espacio Alma',
    base + 'espacio-alma-curico/',
    'Explora los tratamientos, elige una zona de depilación y consulta la agenda.',
  ],
  [
    'surco',
    'SURCO',
    base + 'surco-valdivia/',
    'Revisa los materiales de una parka en 3D y compara tallas antes de elegir.',
  ],
  ['rosa', 'Fuego Rosa', base + 'fuego-rosa/', 'Prueba tonos y elige tus favoritos.'],
];
const apps = [
  [
    'mostrador',
    'Mostrador',
    'https://whatsapp-agent-olive-gamma.vercel.app/',
    'Agente de WhatsApp que consulta precios, tallas y existencias en el catálogo de una tienda.',
  ],
  [
    'lumi',
    'PlanifIA',
    'https://planifia.cl/',
    'Aplicación para convertir metas en tareas diarias y sincronizar el progreso entre dispositivos.',
  ],
  [
    'eco',
    'EcoRed',
    'https://github.com/Cr1sDEV/ecored',
    'Sistema de monitoreo ambiental con sensores, transmisión por radio y un panel web. Ver código en GitHub.',
  ],
];
function gallery(group) {
  const grid = $('#gallery');
  grid.classList.toggle('apps', group === 'apps');
  grid.innerHTML = (group === 'sites' ? demos.slice(0, 3) : apps)
    .map(
      ([id, title, link, summary]) =>
        `<a href="${link}" target="_blank" class="card" rel="noopener">
 <div class="cover"><img src="./assets/${id}.webp" width="760" height="515" alt="" loading="lazy"></div>
 <div class="card-title"><h3>${title}</h3>${out}</div><p>${summary}</p></a>`,
    )
    .join('');
  document
    .querySelectorAll('[data-group]')
    .forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.group === group));
  if (!motion.matches)
    grid.animate(
      [
        { opacity: 0.25, transform: 'translateY(9px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 335, easing: 'ease-out' },
    );
}
gallery('sites');
document.querySelectorAll('[data-group]').forEach((btn) => (btn.onclick = () => gallery(btn.dataset.group)));
setUpQuote();

async function computer() {
  const canvas = $('.machine canvas'),
    controls = $('.controls');
  const preview = $('#preview');
  let index = 0;
  const screens = [null, ...demos];
  const cache = {};
  const update = async (direction) => {
    index = (index + direction + screens.length) % screens.length;
    const slide = screens[index];
    let pic;
    if (slide) {
      const [id, name, href] = slide;
      pic = cache[id] ??= new Image();
      if (!pic.src) pic.src = './assets/' + id + '-screen.webp';
      try {
        await pic.decode();
      } catch {
        if (slide !== screens[index]) return;
        pic = null;
      }
      if (slide !== screens[index]) return;
      preview.innerHTML = `<a rel="noopener" target="_blank" href="${href}">${name}${out}</a>`;
    } else {
      preview.innerHTML = '<button id="start">Ver demos</button>';
    }
    show(pic);
    if (!motion.matches) {
      canvas.animate([{ filter: 'brightness(1.16)' }, { filter: 'brightness(1)' }], { duration: 260 });
    }
    if (!motion.matches)
      preview.animate(
        [
          { opacity: 0.2, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 250 },
      );
  };
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' }))
    throw new Error('WebGL no disponible');
  const { mount } = await import('./assets/monitor.js');
  const show = mount(canvas, () => update(1));
  $('.next').onclick = () => update(1);
  $('.prev').onclick = () => update(-1);
  preview.onclick = (e) => {
    if (e.target.closest('button')) update(1);
  };
  controls.hidden = false;
  canvas.addEventListener('webglcontextlost', () => {
    controls.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    controls.hidden = false;
  });
}
computer().catch(() => {
  $('.studio canvas').hidden = true;
  $('.controls').hidden = false;
  $('.controls').innerHTML = `<a href="${base}" target="_blank" rel="noopener">Ver demos ${out}</a>`;
});
