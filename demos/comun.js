// Piezas compartidas por las demos ficticias: entrada desde el monitor,
// regreso al computador 3D y cierre de cada recorrido de prueba.
(() => {
  const demo = document.currentScript.dataset.demo;
  const root = document.documentElement;
  const home = new URL('../../', location.href);
  let previous;
  try {
    previous = JSON.parse(sessionStorage.getItem('cr1s-entry'));
    sessionStorage.removeItem('cr1s-entry');
  } catch {
    // La demo también funciona si se bloquea sessionStorage.
  }
  const fresh =
    previous?.monitor && previous.path === location.pathname && Date.now() - previous.time < 30000;
  const initialLength = history.length;
  const service = new URL(home);
  service.searchParams.set('volver', demo);

  // Las anclas de la demo añaden pasos al historial. Solo retroceder si la
  // entrada anterior corresponde al computador.
  function stepsBack() {
    const nav = window.navigation;
    if (nav?.currentEntry && nav.currentEntry.index >= 0) {
      const entries = nav.entries();
      const here = nav.currentEntry.index;
      for (let i = here - 1; i >= 0; i--) {
        if (!entries[i].url) return 0;
        const entry = new URL(entries[i].url);
        if (entry.origin !== home.origin) return 0;
        if (entry.pathname === location.pathname) continue;
        return entry.pathname === home.pathname ? here - i : 0;
      }
      return 0;
    }
    return fresh && history.length === initialLength && initialLength > 1 ? 1 : 0;
  }
  function addReturn() {
    const link = document.createElement('a');
    link.className = 'volver';
    link.href = service.href;
    link.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg><span>Volver<i> al computador 3D</i></span>';
    let pending = false;
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (pending) return event.preventDefault();
      const steps = stepsBack();
      if (!steps) return;
      event.preventDefault();
      pending = true;
      history.go(-steps);
    });
    window.addEventListener('pageshow', () => (pending = false));
    document.querySelector('.aviso').prepend(link);
  }

  // Resumen final. Ningún dato sale del navegador.
  let dialog;
  function finish({ title, rows, note, image }) {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'cierre';
      dialog.setAttribute('aria-labelledby', 'cierre-titulo');
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
      });
      document.body.append(dialog);
    }
    dialog.innerHTML = `<img class="cierre-foto" alt="" hidden><div class="cierre-caja">
      <h2 id="cierre-titulo" tabindex="-1"></h2>
      <p class="cierre-nota"></p>
      <dl></dl>
      <p class="cierre-demo">Es una prueba: no se envió ni se guardó nada. En tu web, este resumen te llegaría por WhatsApp o correo.</p>
      <div class="cierre-acciones">
        <a href="${home.pathname}#cotizar">Quiero una web así</a>
        <button type="button">Seguir probando</button>
      </div></div>`;
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('.cierre-nota').textContent = note || '';
    if (image) Object.assign(dialog.querySelector('img'), { src: image, hidden: false });
    const list = dialog.querySelector('dl');
    for (const [term, value] of rows) {
      const dt = document.createElement('dt'),
        dd = document.createElement('dd');
      dt.textContent = term;
      dd.textContent = value;
      list.append(dt, dd);
    }
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.showModal();
    dialog.querySelector('h2').focus({ preventScroll: true });
  }
  const pesos = (n) => '$' + Math.round(n).toLocaleString('es-CL');
  window.Demo = { finish, pesos };

  document.addEventListener('DOMContentLoaded', addReturn, { once: true });

  // Conservar el último encuadre del monitor si el navegador no funde documentos.
  if (!fresh || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const image = new URL(previous.image, location.href);
  if (image.origin !== location.origin || !/\.webp$/i.test(image.pathname)) return;
  root.style.setProperty('--entry-image', 'url("' + image.href + '")');
  root.classList.add('entrando');
  const clear = () => {
    root.classList.remove('entrando');
    root.style.removeProperty('--entry-image');
  };
  window.addEventListener('pagereveal', (e) => e.viewTransition && clear(), { once: true });
  window.addEventListener('pagehide', clear, { once: true });
  setTimeout(clear, 2200);
})();
