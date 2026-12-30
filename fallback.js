// Usar la misma perspectiva que la ilustración de 700 × 590 si la GPU
// no admite WebGL 2. El canvas transparente conserva los gestos y el foco.
export function flatMonitor(canvas, next, motion, cue) {
  const machine = canvas.parentElement;
  const studio = machine.closest('.studio');
  const shell = document.createElement('div');
  const screen = document.createElement('div');
  shell.className = 'replica';
  screen.className = 'glass';
  shell.setAttribute('aria-hidden', 'true');
  shell.append(machine.querySelector('.still').cloneNode(), screen, cue);
  machine.insertBefore(shell, canvas);
  studio.classList.add('ready', 'flat');
  studio.querySelector('.hint').firstChild.textContent = '¡Muéveme!';
  canvas.setAttribute(
    'aria-label',
    'Monitor. Toca la pantalla o pulsa Enter para abrir la demo. Arrastra o usa las flechas para inclinar. Espacio para avanzar.',
  );

  let drag, timer, box;
  function tilt(x, y) {
    clearTimeout(timer);
    const limit = (n) => Math.max(-1, Math.min(1, n));
    shell.style.transform =
      'perspective(950px) rotateY(' + limit(x) * 20 + 'deg) rotateX(' + limit(y) * -11 + 'deg)';
  }
  function home() {
    clearTimeout(timer);
    shell.style.transform = '';
    drag = null;
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
    clearTimeout(timer);
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary || box) return;
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      tilt(dx / 120, dy / 100);
    } else if (!motion.matches && e.pointerType === 'mouse') {
      const r = canvas.getBoundingClientRect();
      tilt((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    }
  };
  canvas.onpointerleave = () => {
    if (!drag && !box) home();
  };
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      () => {
        if (!drag) return;
        drag = null;
        timer = setTimeout(home, 850);
      };
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') next(e.key);
    else if (e.key === 'Home') home();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') tilt(e.key === 'ArrowLeft' ? -1 : 1, 0);
    else return;
    e.preventDefault();
  };
  canvas.onblur = () => {
    if (!box) home();
  };
  return {
    illuminate(on) {
      screen.classList.toggle('illuminated', on);
    },
    onGlass(x, y) {
      // El navegador ya conoce la perspectiva y las esquinas del cristal.
      return !box && document.elementsFromPoint(x, y).includes(screen);
    },
    show(image, direction, manual, instant) {
      const incoming = image.cloneNode();
      const previous = screen.lastElementChild;
      if (previous) screen.replaceChildren(previous);
      screen.append(incoming);
      if (instant) previous?.remove();
      else incoming.className = direction > 0 ? 'incoming' : 'incoming reverse';
      if (manual) home();
    },
    begin() {
      home();
      box = machine.getBoundingClientRect();
      shell.style.width = box.width + 'px';
      shell.style.height = box.height + 'px';
    },
    pose(t) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const cx = (box.width * 312) / 700,
        cy = (box.height * 270) / 590;
      const end = 1.09 * Math.max(w / ((box.width * 308) / 700), h / ((box.height * 235) / 590));
      const scale = Math.pow(end, t);
      const dx = box.left + (w / 2 - cx - box.left) * t;
      const dy = box.top + (h / 2 - cy - box.top) * t;
      shell.style.transform =
        'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + scale + ') skewY(' + -5.9 * t + 'deg)';
      return scale / end;
    },
    finish() {
      shell.removeAttribute('style');
      box = null;
    },
  };
}
