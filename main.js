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

const screens = [
  ...demos,
  ['gaete', 'Farmacia Gaete', base + 'farmacia-gaete/'],
  ['barcelona', 'Panadería Barcelona', base + 'panaderia-barcelona/?v=letrero-2'],
  ['tolwaka', 'Veterinaria Tolwaka', base + 'veterinaria-tolwaka/?v=20261218-3'],
  ['delicias', 'Detalles y Delicias', base + 'detalles-y-delicias/?v=20261218-1'],
  ['almendra', 'Almendra', base + 'almendra-san-javier/?v=20261220-7'],
  ['freire', 'Panadería Freire', base + 'panaderia-freire/?v=20261218-4'],
];

async function computer() {
  const canvas = $('.machine canvas');
  const controls = $('.controls');
  const playback = $('.playback');
  const preview = $('#preview');
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' }))
    throw new Error('WebGL no disponible');

  const { mount } = await import('./assets/monitor.js?v=2');
  const show = mount(canvas, () => change(1));
  const delay = 6000;
  const progress = $('.dial circle').animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], {
    duration: delay,
    fill: 'forwards',
  });
  const cache = new Map();
  const wrap = (i) => (i + screens.length) % screens.length;
  let index = -1,
    requested = -1,
    requestId = 0,
    timer;
  let paused = motion.matches,
    visible = false,
    holding = false;

  function picture(i) {
    const [id] = screens[i];
    if (!cache.has(id)) {
      const image = new Image();
      image.src = './assets/' + id + '-screen.webp';
      cache.set(
        id,
        image
          .decode()
          .then(() => image)
          .catch(() => {
            cache.delete(id);
            return null;
          }),
      );
    }
    return cache.get(id);
  }

  function stop() {
    clearTimeout(timer);
    progress.cancel();
  }
  function canAdvance() {
    return (
      !paused &&
      visible &&
      !holding &&
      !document.hidden &&
      !controls.hidden &&
      !preview.contains(document.activeElement)
    );
  }
  function schedule() {
    stop();
    if (!canAdvance()) return;
    if (!motion.matches) progress.play();
    timer = setTimeout(() => change(1, true), delay);
  }
  function setPaused(value) {
    paused = value;
    playback.title = paused ? 'Reanudar demos' : 'Pausar demos';
    playback.setAttribute('aria-label', playback.title);
    playback.querySelector('path').setAttribute('d', paused ? 'M6 4l10 6-10 6Z' : 'M7 4v12M13 4v12');
    preview.setAttribute('aria-live', paused ? 'polite' : 'off');
    schedule();
  }

  async function change(direction, automatic = false) {
    stop();
    const id = ++requestId;
    // El saludo solo se muestra al entrar. Las flechas y el reloj recorren las diez demos.
    let next = requested === -1 && direction < 0 ? screens.length - 1 : wrap(requested + direction);
    for (let tries = 0; tries < screens.length; tries++) {
      requested = next;
      const image = await picture(next);
      if (id !== requestId) return;
      if (automatic && !canAdvance()) {
        requested = index;
        return;
      }
      if (image) {
        index = next;
        const [, name, href] = screens[index];
        const link = document.createElement('a');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = name;
        link.insertAdjacentHTML('beforeend', out);
        preview.replaceChildren(link);
        show(image, direction, !automatic);
        if (!motion.matches)
          preview.animate(
            [
              { opacity: 0, transform: 'translateY(5px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 320, delay: 135, fill: 'backwards', easing: 'ease-out' },
          );
        picture(wrap(index + 1));
        break;
      }
      next = wrap(next + direction);
    }
    requested = index;
    schedule();
  }

  function interact() {
    // Una descarga tardía tampoco debe cambiar la demo bajo el dedo.
    requestId++;
    requested = index;
    schedule();
  }

  $('.next').onclick = () => change(1);
  $('.prev').onclick = () => change(-1);
  $('#start').onclick = () => change(1);
  playback.onclick = () => setPaused(!paused);
  controls.hidden = false;
  setPaused(paused);
  picture(0);

  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    holding = true;
    interact();
  });
  function release(e) {
    if (!holding || !e.isPrimary) return;
    holding = false;
    schedule();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, release);
  canvas.addEventListener('pointermove', (e) => {
    if (!holding && e.pointerType === 'mouse') interact();
  });
  canvas.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) interact();
  });
  preview.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') interact();
  });
  preview.addEventListener('focusin', stop);
  preview.addEventListener('focusout', () => queueMicrotask(schedule));
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.25;
      schedule();
    },
    { threshold: 0.25 },
  ).observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pageshow', schedule);
  motion.addEventListener('change', () => {
    if (motion.matches) setPaused(true);
  });
  canvas.addEventListener('webglcontextlost', () => {
    controls.hidden = true;
    holding = false;
    stop();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    controls.hidden = false;
    schedule();
  });
}
computer().catch(() => {
  $('.studio canvas').hidden = true;
  $('.controls').hidden = false;
  $('.controls').innerHTML = `<a href="${base}" target="_blank" rel="noopener">Ver demos ${out}</a>`;
});
