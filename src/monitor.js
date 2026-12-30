import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wallpaper } from './desktop.js';

const ink = '#171a28';
const blue = '#2447ff';
const enamel = '#f9f4e7';
function plastic(color, shine = 34) {
  return new T.MeshPhongMaterial({ color, shininess: shine, specular: shine > 40 ? 0x535960 : 0x151515 });
}
function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function machine() {
  const model = new T.Group();
  const white = plastic(enamel),
    accent = plastic(blue, 65),
    black = plastic(ink),
    shadow = plastic('#ada99d'),
    navy = plastic('#0b2171'),
    gray = plastic('#d6d2c7');
  const batches = new Map();
  function add(geo, mat, x, y, z, rx = 0, ry = 0) {
    geo.rotateX(rx);
    geo.rotateY(ry);
    geo.translate(x, y, z);
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push(geo.index ? geo.toNonIndexed() : geo);
  }
  const box = (mat, x, y, z, w, h, d, r = 0.025, rx = 0, segments = 2) =>
    add(new RoundedBoxGeometry(w, h, d, segments, r), mat, x, y, z, rx);
  function pipe(points, radius, mat) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, 52, radius, 9, false), mat, 0, 0, 0);
  }
  function label(x, y, z, w, h, draw, rx = 0) {
    const map = paint(512, Math.round((512 * h) / w), draw);
    const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    add(new T.PlaneGeometry(w, h), m, x, y, z, rx);
  }
  // Base, carcasa trasera y juntas.
  box(black, 0, 0.104, 0, 3.03, 0.16, 2.09, 0.074);
  box(gray, 0, 0.21, 0, 3.18, 0.23, 2.17, 0.1);
  box(navy, 0, 0.34, -0.02, 3.23, 0.17, 2.02, 0.066);
  box(accent, 0, 1.97, -0.38, 3.78, 3.43, 2.35, 0.31, 0, 6);
  box(accent, 0, 1.96, -1.53, 3.21, 2.88, 0.52, 0.225, 0, 5);
  box(navy, 0, 1.956, 0.725, 3.75, 3.398, 0.13, 0.06);
  box(white, 0, 1.96, 1.071, 3.85, 3.5, 0.77, 0.24, 0, 6);
  for (let i = 0; i < 14; i++) {
    const z = -1.056 + i * 0.107;
    for (const sign of [-1, 1]) {
      box(navy, 1.888 * sign, 2.82, z, 0.012, 0.87, 0.057, 0.006, 0, 1);
      box(navy, 1.245 * sign, 3.683, z, 0.62, 0.012, 0.058, 0.005, 0, 1);
      box(navy, 1.888 * sign, 0.78, z, 0.012, 0.37, 0.057, 0.006, 0, 1);
    }
  }
  for (let i = 0; i < 22; i++) box(navy, -1.22 + i * 0.115, 2.65, -1.792, 0.06, 0.82, 0.012, 0.01, 0, 1);
  box(navy, 0, 1.2, -1.795, 1.6, 0.44, 0.06, 0.03);
  for (let i = 0; i < 5; i++) box(black, -0.56 + i * 0.28, 1.2, -1.83, 0.18, 0.22, 0.05);
  // Marco continuo biselado alrededor del tubo.
  const ring = (w, h, r, z) => {
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        dx = Math.sign(Math.cos(a + 0.6)),
        dy = Math.sign(Math.sin(a + 0.6));
      for (let j = 0; j <= 14; j++) {
        const t = a + ((Math.PI / 2) * j) / 14;
        pts.push([dx * (w / 2 - r) + Math.cos(t) * r, 2.168 + dy * (h / 2 - r) + Math.sin(t) * r, z]);
      }
    }
    return pts;
  };
  const layers = [
    [3.47, 2.63, 0.255, 1.454, white],
    [3.42, 2.58, 0.25, 1.484, gray],
    [3.36, 2.52, 0.246, 1.49, shadow],
    [3.23, 2.39, 0.22, 1.47, shadow],
    [3.185, 2.35, 0.212, 1.479, black],
    [3.07, 2.24, 0.2, 1.49, black],
  ];
  let prev;
  for (const [w, h, r, z, mat] of layers) {
    const pts = ring(w, h, r, z);
    if (prev) {
      const data = [];
      pts.forEach((p, i) => {
        const k = (i + 1) % pts.length;
        data.push(...prev[i], ...prev[k], ...p, ...p, ...prev[k], ...pts[k]);
      });
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(data, 3));
      geo.computeVertexNormals();
      geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((data.length / 3) * 2), 2));
      add(geo, mat, 0, 0, 0);
    }
    prev = pts;
  }
  box(black, 0, 2.168, 1.469, 3.01, 2.19, 0.035, 0.016);
  // Unidad de disco, luz, botón y rejilla de altavoz.
  box(shadow, 0.83, 0.61, 1.454, 1.43, 0.146, 0.024, 0.012);
  box(black, 0.83, 0.61, 1.475, 1.38, 0.093, 0.024, 0.012);
  box(accent, 1.293, 0.61, 1.5, 0.29, 0.101, 0.074, 0.032);
  for (let i = 0; i < 8; i++) box(shadow, -0.635 + 0.074 * i, 0.608, 1.455, 0.039, 0.23, 0.022, 0.011, 0, 1);
  add(new T.CylinderGeometry(0.146, 0.146, 0.035, 36), shadow, -1.45, 0.61, 1.46, Math.PI / 2);
  add(new T.CylinderGeometry(0.117, 0.117, 0.09, 36), accent, -1.45, 0.61, 1.5, Math.PI / 2);
  box(new T.MeshBasicMaterial({ color: '#7fff70' }), -1.14, 0.6, 1.463, 0.122, 0.055, 0.03, 0.015);
  label(0.61, 0.765, 1.46, 0.95, 0.105, (g, w, h) => {
    g.font = 'bold 43px monospace';
    g.fillStyle = '#32323b';
    g.fillText('CR1SDEV   /   01', 1, h * 0.84);
  });
  label(-1.45, 0.61, 1.551, 0.14, 0.14, (g, w, h) => {
    g.strokeStyle = '#fff';
    g.lineWidth = 48;
    g.beginPath();
    g.arc(256, 274, 175, -1, Math.PI + 1);
    g.stroke();
    g.fillStyle = '#fff';
    g.fillRect(231, 18, 50, 230);
  });
  // Teclado con filas escalonadas y leyendas en una sola textura.
  box(shadow, -0.21, 0.103, 2.496, 3.73, 0.169, 1.29, 0.075, 0.065);
  box(white, -0.21, 0.155, 2.487, 3.77, 0.185, 1.32, 0.09, 0.065);
  box(black, -0.21, 0.226, 2.49, 3.57, 0.105, 1.117, 0.04, 0.065);
  const rows = ['1234567890-=←', 'QWERTYUIOP[]', 'ASDFGHJKL;↵', 'ZXCVBNM,./↑', '◆⌥       ←↓→'];
  const letterMap = paint(1536, 480, (g, w, h) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 35px monospace';
    rows.forEach((keys, i) => {
      let cursor = 0;
      const characters = i === 4 ? ['fn', 'alt', '', '◂', '▾', '▸'] : Array.from(keys);
      const units = characters.map((char, j) =>
        i === 4
          ? [1.6, 1.5, 6.9, 1, 1, 1][j]
          : j === 0 || j === characters.length - 1
            ? 1 + (13 - characters.length) / 2
            : 1,
      );
      characters.forEach((char, j) => {
        const left = cursor;
        cursor += units[j];
        const mid = (left + cursor) / 2 / 13;
        const active =
          (i === 0 && j === 0) || (i === 2 && j === characters.length - 1) || (i === 4 && j >= 2);
        const x = -0.21 + 3.47 * (mid - 0.5),
          z = 2.08 + i * 0.204;
        box(
          active ? accent : units[j] > 1 ? gray : white,
          x,
          0.323 - (z - 2.49) * 0.065,
          z,
          (units[j] * 3.47) / 13 - 0.023,
          0.142,
          0.187,
          0.032,
          0.065,
          1,
        );
        g.fillStyle = active ? 'white' : '#282833';
        g.fillText(char, mid * w, ((i + 0.5) * h) / 5);
      });
    });
  });
  add(
    new T.PlaneGeometry(3.47, 1.02),
    new T.MeshBasicMaterial({ map: letterMap, transparent: true, depthWrite: false }),
    -0.21,
    0.399,
    2.49,
    -Math.PI / 2 + 0.065,
  );
  // Ratón y cables sobre la mesa.
  pipe(
    [
      [1.53, 0.52, -1.5],
      [2.26, 0.04, -1.52],
      [2.74, 0.04, -0.41],
      [2.46, 0.047, 0.53],
      [2.16, 0.07, 1.08],
      [2.14, 0.15, 1.7],
    ],
    0.037,
    gray,
  );
  pipe(
    [
      [-1.5, 0.12, 0.5],
      [-1.76, 0.04, 0.9],
      [-1.7, 0.08, 1.42],
      [-1.18, 0.14, 1.93],
    ],
    0.03,
    gray,
  );
  box(shadow, 2.14, 0.108, 2.15, 0.656, 0.15, 0.98, 0.074);
  box(white, 2.14, 0.197, 2.17, 0.67, 0.31, 1.035, 0.15, 0, 5);
  box(accent, 2.14, 0.334, 1.996, 0.51, 0.086, 0.345, 0.04);
  box(navy, 2.14, 0.381, 1.998, 0.014, 0.008, 0.312, 0.003);
  for (const [mat, parts] of batches) {
    const mesh = new T.Mesh(mergeGeometries(parts), mat);
    model.add(mesh);
    parts.forEach((p) => p.dispose());
  }
  // Sombras de contacto distintas para la carcasa y los periféricos.
  const shadowMap = paint(256, 256, (p, w, h) => {
    const grad = p.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, '#190e2f');
    grad.addColorStop(0.54, '#1a183295');
    grad.addColorStop(1, '#1c173000');
    p.fillStyle = grad;
    p.fillRect(0, 0, w, h);
  });
  for (const [x, z, w, d, o] of [
    [0.19, 0, 6.6, 5, 0.24],
    [0, 0.22, 5.24, 3.7, 0.51],
    [-0.21, 2.54, 5.32, 1.96, 0.35],
    [2.18, 2.2, 1.26, 1.66, 0.36],
  ]) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: shadowMap, opacity: o, transparent: true, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, -0.025, z);
    model.add(mesh);
  }
  return model;
}

function display(model, reduce) {
  // Dos texturas reutilizables. El barrido se calcula en la GPU sobre el cristal curvo.
  const maps = [0, 1].map(() => paint(960, 705, () => {}));
  const home = wallpaper();
  const pane = new T.PlaneGeometry(3.1, 2.27, 40, 28);
  const pos = pane.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 1.55,
      y = pos.getY(i) / 1.135;
    pos.setZ(i, 0.11 * (1 - x * x) * (1 - y * y));
  }
  const uniforms = {
    outgoing: { value: maps[0] },
    incoming: { value: maps[1] },
    progress: { value: 1 },
    direction: { value: 1 },
    lightUp: { value: 0 },
    gentle: { value: false },
  };
  const face = new T.Mesh(
    pane,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      vertexShader: `
      varying vec2 point;
      void main(){
        point = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      varying vec2 point;
      uniform sampler2D outgoing, incoming;
      uniform float progress, direction, lightUp;
      uniform bool gentle;
      void main(){
        float t = smoothstep(0., 1., progress);
        float arc = (point.x - .5) * direction + .14 * (point.y - .5);
        float edge = (t - .5) * 1.65 - arc;
        float fade = smoothstep(-.22, .22, edge);
        vec2 centered = point - .5;
        vec4 a = texture2D(outgoing, .5 + centered * (1. - .085 * t));
        vec4 b = texture2D(incoming, .5 + centered * (.91 + .09 * t));
        vec3 rgb = mix(a.rgb, b.rgb, fade);
        if (gentle) rgb = mix(texture2D(outgoing, point).rgb, texture2D(incoming, point).rgb, t);
        float glow = 1. - smoothstep(0., .17, abs(edge));
        if (!gentle) rgb += vec3(.075,.13,.19) * glow * sin(3.14159*t);
        // Un poco de luz fría en el borde y más luminancia en la imagen.
        float rim = smoothstep(.34,.51,max(abs(centered.x),abs(centered.y)));
        rgb += lightUp * (rgb * .19 + vec3(.012,.02,.04) * (.48+rim));
        // El contorno del cristal permanece fijo durante el acercamiento.
        float mask = texture2D(incoming,point).a;
        gl_FragColor = vec4(rgb,mask);
        #include <colorspace_fragment>
      }`,
    }),
  );
  face.position.set(0, 2.168, 1.495);
  model.add(face);
  function drawImage(map, image) {
    const p = map.image.getContext('2d');
    p.clearRect(0, 0, 960, 705);
    p.save();
    p.beginPath();
    p.roundRect(0, 0, 960, 705, 70);
    p.clip();
    p.imageSmoothingEnabled = !!image;
    p.drawImage(image || home, 0, 0, 960, 705);
    const shine = p.createLinearGradient(0, 0, 735, 676);
    shine.addColorStop(0, '#fff5');
    shine.addColorStop(0.45, '#fff0');
    shine.addColorStop(1, '#11193e20');
    p.fillStyle = shine;
    p.fillRect(0, 0, 960, 705);
    p.fillStyle = '#08093120';
    for (let y = 0; y < 705; y += 5) p.fillRect(0, y, 960, 1);
    const shade = p.createRadialGradient(480, 352, 280, 480, 352, 571);
    shade.addColorStop(0, '#07133600');
    shade.addColorStop(1, '#040e4199');
    p.fillStyle = shade;
    p.fillRect(0, 0, 960, 705);
    p.restore();
    map.needsUpdate = true;
  }
  drawImage(maps[1], null);
  uniforms.outgoing.value = maps[1];
  let start = 0;
  return {
    face,
    light: uniforms.lightUp,
    center: (target) => face.getWorldPosition(target),
    show(image, direction, instant) {
      // Si se pulsa varias veces, continuar desde la imagen más visible.
      const current = uniforms.progress.value < 0.5 ? uniforms.outgoing.value : uniforms.incoming.value;
      const next = current === maps[0] ? maps[1] : maps[0];
      drawImage(next, image);
      uniforms.outgoing.value = current;
      uniforms.incoming.value = next;
      uniforms.direction.value = direction;
      uniforms.gentle.value = reduce.matches;
      uniforms.progress.value = instant ? 1 : 0;
      start = performance.now();
    },
    frame(now) {
      if (uniforms.progress.value === 1) return false;
      uniforms.progress.value = T.MathUtils.clamp((now - start) / (uniforms.gentle.value ? 430 : 790), 0, 1);
      return uniforms.progress.value < 1;
    },
  };
}

export function mount(canvas, nextScreen, reduce, cue) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 90);
  camera.position.set(0, 0, 15);
  camera.lookAt(0, 0, 0);
  const pivot = new T.Group();
  scene.add(pivot);
  const model = machine();
  model.position.set(0, -1.674, -0.55);
  pivot.add(model);
  const screen = display(model, reduce);
  const anchor = new T.Vector3();
  let lightTarget = 0;
  function positionCue() {
    // Proyectar un punto del cristal evita que el aviso flote sobre la carcasa.
    const front = Math.cos(yaw);
    cue.hidden = front < 0.72;
    if (cue.hidden) return;
    anchor.set(0, -0.68, 0.07).applyMatrix4(screen.face.matrixWorld).project(camera);
    cue.style.left = (anchor.x + 1) * 50 + '%';
    cue.style.top = (1 - anchor.y) * 50 + '%';
    cue.style.setProperty('--slope', Math.atan2(-Math.sin(pitch) * Math.sin(yaw), front) + 'rad');
  }
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();

  function onGlass(x, y, hover = false) {
    if (travelling || first || !shown) return false;
    const rect = canvas.getBoundingClientRect();
    pointer.set((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObject(screen.face, false)[0];
    if (!hit) return false;
    // La textura tiene las esquinas transparentes del tubo de rayos catódicos.
    const dx = Math.max(0, Math.abs(hit.uv.x - 0.5) * 960 - 410);
    const dy = Math.max(0, Math.abs(hit.uv.y - 0.5) * 705 - 282.5);
    if (dx * dx + dy * dy > 70 * 70) return false;
    // Al pulsar, verificar también que el marco no oculte el cristal de perfil.
    return hover || ray.intersectObject(model, true)[0]?.object === screen.face;
  }
  scene.add(new T.HemisphereLight(0xfffaff, 0xdce3ff, 1.84));
  const key = new T.DirectionalLight(0xfff7ef, 1.88);
  key.position.set(-3, 7, 5);
  scene.add(key);
  const rim = new T.DirectionalLight(0xb4d8ff, 1.56);
  rim.position.set(3, 4, -6);
  scene.add(rim);
  const base = -0.39;
  let yaw = base,
    pitch = 0.285,
    yawTo = yaw,
    pitchTo = pitch,
    timer,
    frame,
    drag,
    travelling = false,
    shown = true,
    first = true,
    last = 0;
  function wake() {
    if (!travelling && shown && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(t) {
    frame = 0;
    if (travelling || !shown || document.hidden) return;
    const k = reduce.matches ? 1 : 1 - Math.exp(-Math.min(t - last, 70) / 78);
    last = t;
    yaw += (yawTo - yaw) * k;
    pitch += (pitchTo - pitch) * k;
    pivot.rotation.set(pitch, yaw, 0, 'XYZ');
    const switching = screen.frame(t);
    screen.light.value += (lightTarget - screen.light.value) * k;
    if (Math.abs(lightTarget - screen.light.value) < 0.005) screen.light.value = lightTarget;
    renderer.render(scene, camera);
    if (lightTarget) positionCue();
    if (first) {
      canvas.closest('.studio').classList.add('ready');
      first = false;
    }
    if (
      screen.light.value !== lightTarget ||
      switching ||
      Math.abs(yawTo - yaw) + Math.abs(pitchTo - pitch) > 0.0005
    )
      wake();
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (travelling) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, 1720 / Math.max(w, h)));
      renderer.setSize(w, h, false);
      return;
    }
    const width = Math.max(6.54, (5.51 * w) / h);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = (width * h) / w / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1360 / w));
    renderer.setSize(w, h, false);
    wake();
  }
  new ResizeObserver(size).observe(canvas);
  size();
  new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting;
    wake();
  }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    canvas.closest('.studio').classList.remove('ready');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    first = true;
    size();
  });
  function home() {
    clearTimeout(timer);
    yawTo = base + 2 * Math.PI * Math.round((yaw - base) / (2 * Math.PI));
    pitchTo = 0.285;
    wake();
  }
  canvas.onpointerdown = (e) => {
    if (travelling || !e.isPrimary || e.button !== 0) return;
    clearTimeout(timer);
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (travelling || !e.isPrimary) return;
    const r = canvas.getBoundingClientRect();
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      yawTo = drag.yaw + (dx * 6.4) / r.width;
      pitchTo = T.MathUtils.clamp(drag.pitch + (dy * 2) / r.height, 0.04, 0.55);
    } else if (e.pointerType === 'mouse' && !reduce.matches) {
      yawTo =
        base +
        Math.round((yaw - base) / (Math.PI * 2)) * Math.PI * 2 +
        ((e.clientX - r.left) / r.width - 0.5) * 0.36;
      pitchTo = 0.285 + ((e.clientY - r.top) / r.height - 0.5) * 0.15;
    }
    wake();
  };
  canvas.onpointerleave = () => {
    if (!drag) home();
  };
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    const tap = !drag.moved;
    drag = null;
    if (!tap) timer = setTimeout(home, 1700);
  };
  canvas.onlostpointercapture = () => {
    if (drag) {
      drag = null;
      home();
    }
  };
  canvas.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      if (e.key === 'Enter' || e.key === ' ') nextScreen(e.key);
      else if (e.key === 'Home') home();
      else {
        yawTo += e.key === 'ArrowLeft' ? -0.4 : 0.4;
        wake();
      }
    }
  };
  canvas.onblur = home;
  const machineBox = canvas.parentElement;
  // Rotar el modelo y desplazar la cámara por separado mantiene el centro del
  // cristal en la trayectoria incluso si el computador estaba girado.
  const glass = new T.Vector3();
  let startYaw, startPitch;
  function pose(progress) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const box = machineBox.getBoundingClientRect();
    if (!w || !h || !box.width || !box.height) return;
    const align = T.MathUtils.smoothstep(progress, 0, 0.78);
    pivot.rotation.set(startPitch * (1 - align), startYaw * (1 - align), 0, 'XYZ');
    screen.center(glass);
    const unit = Math.max(6.54 / box.width, 5.51 / box.height);
    const endUnit = Math.min(3.1 / w, 2.27 / h) / 1.09;
    const scale = unit * Math.pow(endUnit / unit, progress);
    const dx = box.left + box.width / 2 - w / 2;
    const dy = h / 2 - box.top - box.height / 2;
    const pan = 1 - T.MathUtils.smoothstep(progress, 0, 0.85);
    camera.position.x = glass.x - (dx + glass.x / unit) * pan * scale;
    camera.position.y = glass.y - (dy + glass.y / unit) * pan * scale;
    camera.right = (w * scale) / 2;
    camera.left = -camera.right;
    camera.top = (h * scale) / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    screen.frame(performance.now());
    renderer.render(scene, camera);
    return endUnit / scale;
  }
  return {
    onGlass,
    illuminate(on) {
      if (lightTarget === Number(on)) return;
      lightTarget = Number(on);
      wake();
    },
    show(image, direction, manual, instant = false) {
      screen.show(image, direction, instant);
      if (manual) home();
      else wake();
    },
    begin() {
      travelling = true;
      screen.light.value = lightTarget = 0;
      clearTimeout(timer);
      drag = null;
      cancelAnimationFrame(frame);
      frame = 0;
      startYaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      startPitch = pitch;
      size();
    },
    pose,
    finish() {
      travelling = false;
      camera.position.x = camera.position.y = 0;
      yaw = yawTo = base;
      pitch = pitchTo = 0.285;
      pivot.rotation.set(pitch, yaw, 0, 'XYZ');
      size();
      renderer.render(scene, camera);
    },
  };
}
