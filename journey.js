// Las demos comparten origen con la web de servicios. El navegador puede
// fundir el último fotograma del monitor con el primer dibujo de la demo.
export function connectDemos({ canvas, monitor, motion, select, lock, isPaused }) {
  const root = document.documentElement;
  let trip = null,
    frame,
    timeout,
    prefetch;
  const smooth = (t) => t * t * (3 - 2 * t);
  const clamp = (t) => Math.min(1, Math.max(0, t));

  function cover(id) {
    root.style.setProperty('--demo-image', 'url("./assets/' + id + '-screen.webp")');
  }
  function moveTo(y) {
    window.scrollTo({ top: y, behavior: 'instant' });
  }
  function finish() {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    prefetch?.remove();
    const last = trip;
    trip = null;
    root.classList.remove('in-monitor', 'demo-cover', 'in-transit');
    for (const prop of ['--demo-image', '--veil', '--glass', '--magnification'])
      root.style.removeProperty(prop);
    if (!last) return;
    if (last.started) monitor.finish();
    moveTo(last.y);
    if (last.returning && last.keyboard) {
      const target = last.card ? document.querySelector('#gallery [data-demo="' + last.id + '"]') : canvas;
      target?.focus({ preventScroll: true });
    }
    if (last.returning && document.activeElement?.closest('#preview')) document.activeElement.blur();
    lock(false);
  }

  function tween(ms, draw, done) {
    let start;
    function tick(now) {
      start ??= now;
      const t = motion.matches ? 1 : clamp((now - start) / ms);
      draw(smooth(t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else done();
    }
    frame = requestAnimationFrame(tick);
  }

  function travel(state) {
    const { y, returning, at } = state;
    const scroll = (reverse, done) => {
      if (Math.abs(y - at) < 2) return done();
      tween(470, (t) => moveTo(y + (at - y) * (reverse ? 1 - t : t)), done);
    };
    function zoom() {
      root.classList.add('in-monitor');
      monitor.begin();
      state.started = true;
      function render(t) {
        const magnification = monitor.pose(t);
        root.style.setProperty('--magnification', magnification);
        root.style.setProperty('--veil', smooth(clamp(t / 0.54)));
        root.style.setProperty('--glass', smooth(clamp((t - 0.86) / 0.14)));
      }
      render(returning ? 1 : 0);
      root.classList.remove('demo-cover');
      tween(
        1120,
        (t) => render(returning ? 1 - t : t),
        () => {
          if (returning) {
            root.classList.remove('in-monitor');
            monitor.finish();
            state.started = false;
            scroll(true, finish);
          } else {
            history.replaceState(
              {
                ...history.state,
                monitorDemo: {
                  id: state.id,
                  y,
                  at,
                  card: state.card,
                  paused: state.paused,
                  keyboard: state.keyboard,
                  path: new URL(state.href).pathname,
                },
              },
              '',
            );
            try {
              sessionStorage.setItem(
                'cr1s-entry',
                JSON.stringify({
                  path: new URL(state.href).pathname,
                  time: Date.now(),
                  monitor: true,
                  image: new URL('./assets/' + state.id + '-screen.webp', location.href).href,
                }),
              );
            } catch {
              /* El viaje funciona también con el almacenamiento desactivado. */
            }
            location.assign(state.href);
          }
        },
      );
    }
    if (returning) {
      moveTo(at);
      zoom();
    } else scroll(false, zoom);
  }

  async function start(state) {
    trip = state;
    lock(true, state.paused);
    root.classList.remove('welcome');
    root.classList.add('in-transit');
    cover(state.id);
    timeout = setTimeout(finish, 9000);
    if (!state.returning) {
      prefetch = document.createElement('link');
      prefetch.rel = 'prefetch';
      prefetch.as = 'document';
      prefetch.href = state.href;
      document.head.append(prefetch);
    }
    const selected = await select(state.id);
    if (trip !== state) return;
    if (!selected || motion.matches) {
      finish();
      if (!state.returning) location.assign(state.href);
      return;
    }
    travel(state);
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-demo]');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    if (motion.matches || !canvas.closest('.ready')) return;
    event.preventDefault();
    if (trip) return;
    const box = canvas.parentElement.getBoundingClientRect();
    const card = link.classList.contains('card');
    const at = card ? Math.max(0, scrollY + box.top + box.height / 2 - (innerHeight + 60) / 2) : scrollY;
    start({
      id: link.dataset.demo,
      keyboard: event.detail === 0,
      href: link.href,
      paused: isPaused(),
      y: scrollY,
      at,
      card,
    });
  });

  // Atrás puede reconstruir la página o recuperar el mismo canvas de la caché.
  function restore() {
    const saved = history.state?.monitorDemo;
    if (!saved || motion.matches) {
      finish();
      return;
    }
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    prefetch?.remove();
    root.classList.add('demo-cover');
    if (trip?.started) {
      root.classList.remove('in-monitor');
      monitor.finish();
    }
    start({ ...saved, returning: true });
  }
  if (root.classList.contains('demo-cover')) restore();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && trip) restore();
  });
  window.addEventListener(
    'keydown',
    (event) => {
      if (!trip) return;
      if (event.key === 'Escape') finish();
      event.stopPropagation();
      if (!event.ctrlKey && !event.metaKey && !event.altKey) event.preventDefault();
    },
    true,
  );
  canvas.addEventListener('webglcontextlost', finish);
}
