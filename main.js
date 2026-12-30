import { flatMonitor } from './fallback.js?v=3';
import { connectDemos } from './journey.js?v=3';
import { setUpQuote } from './quote.js?v=2';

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
const compact = matchMedia('(max-width:850px)');
compact.addEventListener?.('change', () => toggleMenu(false));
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
  grid.innerHTML = (group === 'sites' ? demos : apps)
    .map(
      ([id, title, link, summary]) =>
        `<a href="${link}" ${group === 'sites' ? `data-demo="${id}"` : 'target="_blank"'} class="card" rel="noopener">
 <div class="cover"><img src="./assets/${id}.webp" width="760" height="515" alt="" loading="lazy"></div>
 <div class="card-title"><h3>${title}</h3>${out}</div><p>${summary}</p></a>`,
    )
    .join('');
  document
    .querySelectorAll('[data-group]')
    .forEach((btn) => btn.setAttribute('aria-pressed', btn.dataset.group === group));
  if (!motion.matches)
    grid.animate?.(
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
  const cue = $('.screen-cue');
  const touchScreen = matchMedia('(hover: none), (pointer: coarse)');
  let touch = touchScreen.matches;
  // El enlace y la pantalla comparten la navegación, la cámara y el botón Atrás.
  const activate = () => preview.firstElementChild?.click();
  const next = (key) => (key === 'Enter' ? activate() : change(1));
  let monitor;
  try {
    if (canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })) {
      const { mount } = await import('./assets/monitor.js?v=6');
      monitor = mount(canvas, next, motion, cue);
    }
  } catch (error) {
    console.warn('Usando el monitor sin WebGL.', error);
  }
  monitor ??= flatMonitor(canvas, next, motion, cue);
  const delay = 6000;
  const progress = $('.dial circle').animate?.([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], {
    duration: delay,
    fill: 'forwards',
  });
  const cache = new Map();
  for (const name of ['pointerdown', 'keydown'])
    canvas.addEventListener(name, () => document.documentElement.classList.remove('welcome'), { once: true });
  const wrap = (i) => (i + screens.length) % screens.length;
  let index = -1,
    requested = -1,
    requestId = 0,
    timer;
  let travelling = false,
    paused = false,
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
    progress?.cancel();
  }
  function canAdvance() {
    return (
      !travelling &&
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
    progress?.play();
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

  function display(next, image, direction, automatic, instant = false) {
    document.documentElement.classList.remove('welcome');
    if (index === -1) cue.querySelector('span').textContent = 'Abrir demo';
    index = next;
    const [, name, href] = screens[index];
    const link = document.createElement('a');
    link.href = href;
    link.dataset.demo = screens[index][0];
    link.rel = 'noopener';
    link.textContent = name;
    link.insertAdjacentHTML('beforeend', out);
    preview.replaceChildren(link);
    monitor.show(image, direction, !automatic, instant);
    if (!instant)
      preview.animate?.(
        [
          { opacity: 0, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 320, delay: 135, fill: 'backwards', easing: 'ease-out' },
      );
    picture(wrap(index + 1));
  }
  async function change(direction, automatic = false) {
    if (travelling) return;
    stop();
    const id = ++requestId;
    // El saludo solo se muestra al entrar. Las flechas y el reloj recorren las nueve demos.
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
        display(next, image, direction, automatic);
        break;
      }
      next = wrap(next + direction);
    }
    requested = index;
    schedule();
  }

  function interact() {
    if (travelling) {
      stop();
      return;
    }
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
  let hoverFrame,
    keyboardFocus = false;
  connectDemos({
    canvas,
    monitor,
    isPaused: () => paused,
    lock(value, restorePause) {
      travelling = value;
      if (value) clearHover();
      holding = false;
      updateCue();
      interact();
      if (value) setPaused(restorePause);
    },
    async select(id) {
      const next = screens.findIndex((item) => item[0] === id);
      if (next < 0) return false;
      const token = ++requestId;
      const image = await picture(next);
      if (!image || token !== requestId) return false;
      requested = next;
      if (next !== index) display(next, image, 1, true, true);
      return true;
    },
  });

  // En una pantalla táctil el aviso ya está visible antes del primer toque.
  function updateCue() {
    const show =
      !travelling &&
      !holding &&
      !controls.hidden &&
      (touch ||
        canvas.classList.contains('over-glass') ||
        (document.activeElement === canvas && keyboardFocus));
    canvas.parentElement.classList.toggle('lit', show);
    monitor.illuminate(show);
  }
  touchScreen.addEventListener?.('change', () => {
    touch = touchScreen.matches;
    updateCue();
  });
  canvas.addEventListener('focus', () => {
    keyboardFocus =
      !holding &&
      !travelling &&
      (!CSS.supports('selector(:focus-visible)') || canvas.matches(':focus-visible'));
    updateCue();
  });
  canvas.addEventListener('blur', updateCue);
  updateCue();
  function clearHover() {
    cancelAnimationFrame(hoverFrame);
    canvas.classList.remove('over-glass');
    updateCue();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (holding) {
      holding.target = null;
      return;
    }
    if (travelling || !e.isPrimary || e.button !== 0) return;
    keyboardFocus = false;
    touch = e.pointerType === 'touch';
    holding = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: e.timeStamp,
      target: monitor.onGlass(e.clientX, e.clientY) ? preview.firstElementChild : null,
    };
    clearHover();
    interact();
  });
  // El arrastre se recuerda aunque el puntero termine donde empezó.
  function isDrag(e) {
    return Math.hypot(e.clientX - holding.x, e.clientY - holding.y) >= 6;
  }
  function release(e) {
    if (!holding || e.pointerId !== holding.id) return;
    const tap =
      e.type === 'pointerup' &&
      e.button === 0 &&
      holding.target &&
      holding.target === preview.firstElementChild &&
      e.timeStamp - holding.start < 550 &&
      !isDrag(e) &&
      monitor.onGlass(e.clientX, e.clientY);
    holding = false;
    schedule();
    if (tap) activate();
    updateCue();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, release);
  canvas.addEventListener('pointermove', (e) => {
    if (holding) {
      if (e.pointerId === holding.id && isDrag(e)) holding.target = null;
    } else if (!travelling && e.pointerType === 'mouse') {
      keyboardFocus = false;
      touch = false;
      interact();
      cancelAnimationFrame(hoverFrame);
      hoverFrame = requestAnimationFrame(() => {
        canvas.classList.toggle('over-glass', monitor.onGlass(e.clientX, e.clientY, true));
        updateCue();
      });
    }
  });
  canvas.addEventListener('pointerleave', clearHover);
  canvas.addEventListener('keydown', (e) => {
    keyboardFocus = true;
    updateCue();
    if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) interact();
  });
  preview.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') interact();
  });
  preview.addEventListener('focusin', stop);
  preview.addEventListener('focusout', () => queueMicrotask(schedule));
  if (window.IntersectionObserver)
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.25;
        schedule();
      },
      { threshold: 0.25 },
    ).observe(canvas);
  else {
    visible = true;
    schedule();
  }
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pageshow', schedule);
  canvas.addEventListener('webglcontextlost', () => {
    controls.hidden = true;
    holding = false;
    stop();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    controls.hidden = false;
    updateCue();
    schedule();
  });
}
computer().catch(() => {
  document.documentElement.classList.remove('demo-cover', 'in-transit', 'in-monitor');
  $('.studio canvas').hidden = true;
  $('.controls').hidden = false;
  $('.controls').innerHTML = `<a href="${base}" target="_blank" rel="noopener">Ver demos ${out}</a>`;
});
