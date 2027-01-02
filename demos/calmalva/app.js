const $ = (id) => document.getElementById(id);
const { finish, pesos } = window.Demo;
const sonidos = { silencio: 'Silencio', lluvia: 'Lluvia', olas: 'Olas', cuencos: 'Cuencos' };
const aromas = { lavanda: ['Lavanda', '#b28bdb'], eucalipto: ['Eucalipto', '#8dbd9f'], naranjo: ['Naranjo', '#fff1dc'] };
const pasos = [
  ['Baño de pies', 'Agua tibia, sales y pétalos', 15, '#e2a27c', 9000],
  ['Masaje de espalda', 'Presión media con aceite tibio', 30, '#8a559e', 24000],
  ['Piedras tibias', 'Calor suave sobre los hombros', 20, '#4f7f8c', 17000],
  ['Mascarilla de arcilla', 'Arcilla blanca y toalla húmeda', 20, '#d06f6b', 15000],
  ['Masaje de manos', 'Crema de almendras', 10, '#b99a3c', 8000],
  ['Infusión y pausa', 'Sin apuro antes de salir', 10, '#6f9a5a', 4000],
];
const estado = { luz: 80, sonido: 'silencio', aroma: 'lavanda', duracion: 90, elegidos: [1, 2, 5] };
const radio = (name, v, n) => `<label><input type="radio" name="${name}" value="${v}" ${String(estado[name]) === String(v) ? 'checked' : ''}><span>${n}</span></label>`;
$('sonido').innerHTML = Object.entries(sonidos).map(([v, n]) => radio('sonido', v, n)).join('');
$('aroma').innerHTML = Object.entries(aromas).map(([v, [n]]) => radio('aroma', v, n)).join('');
$('duracion').innerHTML = [60, 90, 120].map((n) => radio('duracion', n, n + ' min')).join('');
$('aire').innerHTML = Array.from({ length: 13 }, (_, i) => `<i style="left:${(i * 37 + 9) % 100}%;--t:${13 + ((i * 5) % 9)}s;--d:${-((i * 7) % 17)}s;--x:${((i * 53) % 160) - 80}px;scale:${0.6 + ((i * 3) % 7) / 8}"></i>`).join('');

function ambiente() {
  const l = estado.luz / 100;
  const noche = Math.max(0, Math.min(1, (l - 0.5) / 0.38));
  const sala = $('sala');
  sala.style.setProperty('--ocaso', Math.max(0, 1 - Math.abs(l - 0.5) / 0.42).toFixed(3));
  sala.style.setProperty('--noche', noche.toFixed(3));
  sala.classList.toggle('oscura', noche > 0.3);
  sala.style.setProperty('--esencia', aromas[estado.aroma][1]);
  sala.dataset.aroma = estado.aroma;
  const momento = l < 0.3 ? 'Luz de mañana' : l < 0.63 ? 'Luz de atardecer' : 'Luz de velas';
  $('luz').setAttribute('aria-valuetext', momento);
  const s = { silencio: 'en silencio', lluvia: 'con lluvia suave', olas: 'con olas de fondo', cuencos: 'con cuencos a lo lejos' }[estado.sonido];
  $('frase').textContent = `${momento}, ${s} y aroma a ${aromas[estado.aroma][0].toLowerCase()}.`;
}

/* Los sonidos se sintetizan en el navegador y solo parten con un toque. */
let audio, actual;
function ruido(marron) {
  const b = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const d = b.getChannelData(0);
  let u = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    u = (u + 0.02 * w) / 1.02;
    d[i] = marron ? u * 3.2 : w;
  }
  const n = audio.createBufferSource();
  n.buffer = b;
  n.loop = true;
  return n;
}
function sonar(tipo) {
  if (actual) {
    const viejo = actual;
    viejo.gain.gain.setTargetAtTime(0, audio.currentTime, 0.25);
    clearInterval(viejo.reloj);
    setTimeout(() => viejo.nodos.forEach((n) => n.stop()), 1400);
    actual = null;
  }
  if (tipo === 'silencio') return;
  audio ??= new AudioContext();
  audio.resume();
  const gain = audio.createGain();
  gain.gain.value = 0;
  gain.connect(audio.destination);
  const filtro = (type, f) => {
    const n = audio.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    return n;
  };
  const nodos = [];
  actual = { gain, nodos };
  if (tipo === 'lluvia') {
    const a = ruido(),
      b = ruido(true);
    a.connect(filtro('highpass', 1400)).connect(filtro('lowpass', 6800)).connect(gain);
    b.connect(gain);
    nodos.push(a, b);
    gain.gain.setTargetAtTime(0.09, audio.currentTime, 0.7);
  } else if (tipo === 'olas') {
    const a = ruido(true),
      vaiven = audio.createGain(),
      lfo = audio.createOscillator(),
      hondo = audio.createGain();
    vaiven.gain.value = 0.55;
    lfo.frequency.value = 0.11;
    hondo.gain.value = 0.42;
    lfo.connect(hondo).connect(vaiven.gain);
    a.connect(filtro('lowpass', 900)).connect(vaiven).connect(gain);
    nodos.push(a, lfo);
    gain.gain.setTargetAtTime(0.5, audio.currentTime, 0.7);
  } else {
    gain.gain.value = 0.16;
    const golpe = () => {
      const f = [174, 196, 261][Math.floor(Math.random() * 3)];
      for (const [m, v, t] of [[1, 0.6, 7], [2.71, 0.22, 4.5], [5.2, 0.08, 2.4]]) {
        const o = audio.createOscillator(),
          g = audio.createGain();
        o.frequency.value = f * m;
        g.gain.setValueAtTime(0, audio.currentTime);
        g.gain.linearRampToValueAtTime(v, audio.currentTime + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0004, audio.currentTime + t);
        o.connect(g).connect(gain);
        o.start();
        o.stop(audio.currentTime + t + 0.1);
      }
    };
    golpe();
    actual.reloj = setInterval(golpe, 5200);
  }
  nodos.forEach((n) => n.start());
}
document.addEventListener('visibilitychange', () => audio && (document.hidden ? audio.suspend() : audio.resume()));
window.addEventListener('pagehide', () => audio?.suspend());
window.addEventListener('pageshow', (e) => e.persisted && audio?.resume());

$('ambiente').addEventListener('input', (e) => {
  const { id, name, value } = e.target;
  if (id === 'luz') estado.luz = Number(value);
  else estado[name] = value;
  if (name === 'sonido') sonar(value);
  ambiente();
});
$('ambiente').onsubmit = (e) => e.preventDefault();

/* Un minuto de respiración: cuatro segundos de entrada, dos de pausa y seis de salida. */
const fases = [['Inhala', 4, 1], ['Sostén', 2, 1], ['Exhala', 6, 0]];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
let pausa;
function respirar() {
  const sala = $('sala'),
    luz = estado.luz,
    aro = document.querySelector('.aro');
  estado.luz = Math.max(luz, 92);
  ambiente();
  sala.classList.add('respirando');
  $('pausa').hidden = false;
  $('terminar').textContent = 'Terminar';
  $('terminar').focus({ preventScroll: true });
  const inicio = performance.now() + 1400;
  let dicho;
  const decir = (texto) => texto !== dicho && ($('guia').textContent = dicho = texto);
  decir('Ponte cómodo');
  $('cuenta').textContent = '';
  pausa = { luz };
  const cuadro = (ahora) => {
    if (!pausa) return;
    const t = (ahora - inicio) / 1000;
    if (t >= 60) {
      decir('Buen minuto');
      $('cuenta').textContent = '';
      $('terminar').textContent = 'Volver a la sala';
      aro.style.setProperty('--r', 0.5);
      return;
    }
    if (t >= 0) {
      let r = t % 12,
        i = 0;
      while (r >= fases[i][1]) r -= fases[i++][1];
      const [nombre, dura, llega] = fases[i];
      const k = (1 - Math.cos((Math.PI * r) / dura)) / 2;
      const aire = nombre === 'Sostén' ? 1 : llega ? k : 1 - k;
      decir(nombre);
      $('cuenta').textContent = Math.ceil(dura - r);
      aro.style.setProperty('--r', quieto.matches ? 0.6 : aire.toFixed(3));
      sala.style.setProperty('--aire', quieto.matches ? 0 : aire.toFixed(3));
      $('pausa').style.setProperty('--p', (t / 60).toFixed(4));
    }
    pausa.cuadro = requestAnimationFrame(cuadro);
  };
  pausa.cuadro = requestAnimationFrame(cuadro);
}
function volver() {
  if (!pausa) return;
  cancelAnimationFrame(pausa.cuadro);
  estado.luz = pausa.luz;
  pausa = null;
  $('pausa').hidden = true;
  $('pausa').style.removeProperty('--p');
  $('sala').classList.remove('respirando');
  $('sala').style.removeProperty('--aire');
  ambiente();
  // El botón vuelve a ser visible en el cuadro siguiente.
  setTimeout(() => $('respirar').focus({ preventScroll: true }), 80);
}
$('respirar').onclick = () => {
  scrollTo({ top: 0 });
  respirar();
};
$('terminar').onclick = volver;
document.addEventListener('keydown', (e) => e.key === 'Escape' && volver());

$('lista').innerHTML = pasos
  .map(([n, t, m, c], i) => `<label style="--c:${c}"><input type="checkbox" value="${i}"><span><i></i><div><b>${n}</b><small>${t}</small></div><em class="num">${m} min</em></span></label>`)
  .join('');
const usados = () => estado.elegidos.reduce((t, i) => t + pasos[i][2], 0);
const valor = () => estado.elegidos.reduce((t, i) => t + pasos[i][4], 0);
function ritual() {
  const libre = estado.duracion - usados();
  $('lista').querySelectorAll('input').forEach((input, i) => {
    const turno = estado.elegidos.indexOf(i);
    input.checked = turno >= 0;
    input.nextElementSibling.querySelector('i').textContent = turno >= 0 ? turno + 1 : '';
    input.disabled = !input.checked && pasos[i][2] > libre;
  });
  $('minutos').textContent = usados();
  $('libres').textContent = libre ? `minutos. Quedan ${libre} libres` : 'minutos. Ritual completo';
  let a = 0;
  const xy = (t) => [200 + Math.sin(t * Math.PI * 2) * 174, 200 - Math.cos(t * Math.PI * 2) * 174].map((n) => n.toFixed(2)).join(' ');
  $('arcos').innerHTML = estado.elegidos
    .map((i) => {
      const d = pasos[i][2] / estado.duracion;
      const p = `<path data-i="${i}" stroke="${pasos[i][3]}" d="M${xy(a + 0.003)}A174 174 0 ${d > 0.5 ? 1 : 0} 1 ${xy(a + d - 0.003)}"/>`;
      a += d;
      return p;
    })
    .join('');
  const b = $('pasos').querySelector('.principal');
  b.disabled = !estado.elegidos.length;
  b.textContent = estado.elegidos.length ? `Pedir este ritual por ${pesos(valor())}` : 'Elige al menos un paso';
}
$('pasos').addEventListener('change', (e) => {
  const v = Number(e.target.value);
  if (e.target.name === 'duracion') {
    estado.duracion = v;
    while (usados() > v) estado.elegidos.pop();
  } else if (e.target.checked) estado.elegidos.push(v);
  else estado.elegidos = estado.elegidos.filter((i) => i !== v);
  ritual();
});
// Al pasar por un paso se destaca su tramo en el anillo.
const destacar = (e) => {
  const i = e.type === 'pointerleave' || e.type === 'focusout' ? '' : e.target.closest('label')?.querySelector('input').value;
  $('arcos').querySelectorAll('path').forEach((p) => p.classList.toggle('activo', p.dataset.i === i));
};
for (const n of ['pointerover', 'pointerleave', 'focusin', 'focusout']) $('lista').addEventListener(n, destacar);
$('pasos').onsubmit = (e) => {
  e.preventDefault();
  finish({
    title: 'Tu ritual está armado',
    image: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 10 380 380" width="380" height="380"><style>path,circle{fill:none;stroke-width:26}text{font:400 104px Georgia,serif;fill:#fff3e6;text-anchor:middle}.m{font:22px Arial,sans-serif}</style><circle cx="200" cy="200" r="174" stroke="#563a63"/>${$('arcos').innerHTML}<text x="200" y="222">${usados()}</text><text class="m" x="200" y="262">minutos</text></svg>`),
    note: $('frase').textContent,
    rows: [...estado.elegidos.map((i) => [pasos[i][0], pasos[i][2] + ' min']), ['Duración', usados() + ' min'], ['Precio', pesos(valor())]],
  });
};
ambiente();
ritual();
