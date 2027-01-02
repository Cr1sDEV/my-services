// Visor 3D de las demos ficticias. Cada función monta un producto y devuelve
// los métodos que usan los controles HTML de su página.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const clamp = T.MathUtils.clamp;
const calma = matchMedia('(prefers-reduced-motion: reduce)');

function azar(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
function lienzo(w, h, draw, color = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  if (color) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function liberar(group) {
  group.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat())
      if (m && !m.userData.fijo) {
        m.map?.dispose();
        m.dispose();
      }
  });
  group.clear();
}

function escenario(canvas, { fov = 28, yaw = 0.5, pitch = 0.3, margen = 1.08, topes = [0.02, 1.15], giro = 0 }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();
  const camera = new T.PerspectiveCamera(fov, 1, 0.1, 80);
  const key = new T.DirectionalLight(0xfff3e4, 2.3);
  key.position.set(-3.2, 6, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 0.5, far: 16 });
  const rim = new T.DirectionalLight(0xdfe8ff, 0.9);
  rim.position.set(4, 3, -5);
  scene.add(key, rim);
  // La sombra se desvanece antes del borde del lienzo para no verse cortada.
  const sombra = new T.ShadowMaterial({ opacity: 0.16 });
  const alcance = { value: 3 };
  sombra.onBeforeCompile = (s) => {
    s.uniforms.alcance = alcance;
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec2 vSuelo;\nvoid main() {')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSuelo = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'varying vec2 vSuelo;\nuniform float alcance;\nvoid main() {')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.a *= 1.0 - smoothstep(alcance * 0.5, alcance, length(vSuelo));\n#include <tonemapping_fragment>');
  };
  const suelo = new T.Mesh(new T.PlaneGeometry(14, 14), sombra);
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = -0.002;
  suelo.receiveShadow = true;
  const raiz = new T.Group();
  scene.add(suelo, raiz);

  const inicio = { yaw, pitch };
  const meta = { yaw, pitch, dist: 8, zoom: 1, y: 0.5 };
  const vista = { ...meta };
  const medida = { radio: 1, alto: 1 };
  const pasos = new Set();
  let frame = 0,
    last = 0,
    visible = true,
    tocado = false,
    listo = false,
    drag;

  function distancia() {
    const half = T.MathUtils.degToRad(fov / 2);
    const halfH = Math.atan(Math.tan(half) * camera.aspect);
    const p = Math.max(0.15, meta.pitch);
    const v = ((medida.alto / 2) * Math.cos(p) + medida.radio * Math.sin(p)) / Math.tan(half);
    meta.dist = Math.max((1.06 * medida.radio) / Math.sin(halfH), margen * (v + medida.radio * 0.6));
  }
  function pedir() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(now - last, 60) / 1000;
    last = now;
    const k = calma.matches ? 1 : 1 - Math.exp(-dt * 9);
    const rotando = giro && !tocado && !calma.matches;
    if (rotando) meta.yaw += giro * dt;
    let mueve = rotando;
    for (const n in meta) {
      vista[n] += (meta[n] - vista[n]) * k;
      if (Math.abs(meta[n] - vista[n]) > 0.0006) mueve = true;
      else vista[n] = meta[n];
    }
    for (const paso of pasos) if (paso(dt, now)) mueve = true;
    const d = vista.dist / vista.zoom;
    camera.position.set(
      Math.sin(vista.yaw) * Math.cos(vista.pitch) * d,
      vista.y + Math.sin(vista.pitch) * d,
      Math.cos(vista.yaw) * Math.cos(vista.pitch) * d,
    );
    camera.lookAt(0, vista.y, 0);
    renderer.render(scene, camera);
    if (!listo) {
      listo = true;
      canvas.parentElement.classList.add('listo');
    }
    if (mueve) pedir();
  }
  function medir() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1500 / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    distancia();
    if (!listo) vista.dist = meta.dist;
    pedir();
  }
  function encuadrar(radio, alto, y = alto / 2) {
    Object.assign(medida, { radio, alto });
    meta.y = y;
    distancia();
    if (!listo) Object.assign(vista, meta);
    pedir();
  }
  new ResizeObserver(medir).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    pedir();
  }).observe(canvas);
  document.addEventListener('visibilitychange', pedir);

  const puntero = new T.Vector2();
  const ray = new T.Raycaster();
  function rayo(e, objetos) {
    const r = canvas.getBoundingClientRect();
    puntero.set((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height);
    ray.setFromCamera(puntero, camera);
    return ray.intersectObjects(objetos, false)[0];
  }
  let alTocar;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    tocado = true;
    drag = { x: e.clientX, y: e.clientY, yaw: meta.yaw, pitch: meta.pitch };
    canvas.classList.add('girando');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.movido && Math.hypot(dx, dy) < 6) return;
    drag.movido = true;
    meta.yaw = drag.yaw - dx * 0.0085;
    meta.pitch = clamp(drag.pitch + dy * 0.006, ...topes);
    pedir();
  });
  function soltar(e) {
    if (!drag) return;
    const toque = e.type === 'pointerup' && !drag.movido;
    drag = null;
    canvas.classList.remove('girando');
    if (toque) alTocar?.(e);
  }
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, soltar);
  function zoom(n) {
    meta.zoom = clamp(meta.zoom * n, 0.75, 2.2);
    pedir();
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.004));
    },
    { passive: false },
  );
  function centrar() {
    meta.yaw = inicio.yaw + TAU * Math.round((meta.yaw - inicio.yaw) / TAU);
    meta.pitch = inicio.pitch;
    meta.zoom = 1;
    pedir();
  }
  canvas.addEventListener('dblclick', centrar);
  canvas.addEventListener('keydown', (e) => {
    const giros = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
    if (giros) {
      meta.yaw += giros[0];
      meta.pitch = clamp(meta.pitch + giros[1], ...topes);
    } else if (e.key === '+' || e.key === '=') zoom(1.15);
    else if (e.key === '-') zoom(1 / 1.15);
    else if (e.key === '0' || e.key === 'Home') centrar();
    else return;
    tocado = true;
    e.preventDefault();
    pedir();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    canvas.parentElement.classList.remove('listo');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    listo = false;
    medir();
  });
  medir();
  // Toma limpia para el resumen final, sin importar cómo quedó girado.
  function foto() {
    const d = meta.dist;
    camera.position.set(
      Math.sin(inicio.yaw) * Math.cos(inicio.pitch) * d,
      meta.y + Math.sin(inicio.pitch) * d,
      Math.cos(inicio.yaw) * Math.cos(inicio.pitch) * d,
    );
    camera.lookAt(0, meta.y, 0);
    renderer.render(scene, camera);
    // Recortar el aire alrededor para que el producto llene la imagen.
    const w = canvas.width,
      h = canvas.height;
    const copia = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = copia.getContext('2d', { willReadFrequently: true });
    g.drawImage(canvas, 0, 0);
    pedir();
    const px = g.getImageData(0, 0, w, h).data;
    let [x0, y0, x1, y1] = [w, h, 0, 0];
    for (let y = 0; y < h; y += 4)
      for (let x = 0; x < w; x += 4)
        if (px[(y * w + x) * 4 + 3] > 70) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
    if (x1 <= x0) return;
    const m = 12;
    const caja = [Math.max(0, x0 - m), Math.max(0, y0 - m), Math.min(w, x1 + m), Math.min(h, y1 + m)];
    const recorte = Object.assign(document.createElement('canvas'), { width: caja[2] - caja[0], height: caja[3] - caja[1] });
    recorte.getContext('2d').drawImage(copia, -caja[0], -caja[1]);
    return recorte.toDataURL('image/webp', 0.9);
  }
  return {
    raiz,
    key,
    rim,
    scene,
    foto,
    entorno: scene.environment,
    camera,
    pasos,
    pedir,
    encuadrar,
    rayo,
    centrar,
    zoom,
    suelo,
    meta,
    alTocar: (fn) => (alTocar = fn),
    sombra(radio, hasta = radio) {
      alcance.value = hasta;
      Object.assign(key.shadow.camera, { left: -radio, right: radio, top: radio, bottom: -radio });
      key.shadow.camera.updateProjectionMatrix();
    },
  };
}

// Rebote corto al cambiar una opción.
function rebote(e, grupo) {
  let t = 1;
  e.pasos.add((dt) => {
    if (t >= 1) return false;
    t = Math.min(1, t + dt / 0.62);
    const s = Math.sin(t * 13) * Math.exp(-t * 5.2) * 0.07;
    grupo.scale.set(1 + s, 1 - s, 1 + s);
    return true;
  });
  return () => {
    if (calma.matches) return;
    t = 0;
    e.pedir();
  };
}
function activarSombras(g) {
  g.traverse((o) => {
    if (o.isMesh && !o.userData.sinSombra) o.castShadow = o.receiveShadow = true;
  });
}

/* ---------- Madera ---------- */
function madera(base, veta, seed = 11, contraste = 1) {
  const rand = azar(seed);
  return lienzo(1024, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = veta;
    for (let i = 0; i < 230; i++) {
      const y = rand() * h;
      const amp = 2 + rand() * 9,
        f = 1 + rand() * 2.4,
        o = rand() * TAU;
      g.globalAlpha = (0.05 + rand() * 0.17) * contraste;
      g.lineWidth = 0.6 + rand() * 2.6;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin((x / w) * TAU * f + o) * amp);
      g.stroke();
    }
    for (let i = 0; i < 2600; i++) {
      g.globalAlpha = 0.07 * contraste;
      g.fillStyle = veta;
      g.fillRect(rand() * w, rand() * h, 6 + rand() * 34, 1);
    }
  });
}

/* ---------- Panadería ---------- */
export function pan(canvas, carpeta) {
  const e = escenario(canvas, { yaw: 0.55, pitch: 0.46, margen: 1.02, giro: 0.16 });
  const tabla = new T.Mesh(
    new T.LatheGeometry(
      [[0, 0.1], [1.3, 0.1], [1.36, 0.085], [1.38, 0.05], [1.36, 0.015], [1.31, 0], [0, 0]].map(
        (p) => new T.Vector2(...p),
      ),
      96,
    ),
    new T.MeshStandardMaterial({ map: madera('#a9744a', '#5b3319', 5), roughness: 0.66, side: T.DoubleSide }),
  );
  // La veta de la tabla es recta, aunque la forma sea circular.
  const uv = tabla.geometry.attributes.uv,
    pos = tabla.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2.8 + 0.5, pos.getZ(i) / 2.8 + 0.5);
  e.raiz.add(tabla);
  activarSombras(tabla);
  const pieza = new T.Group();
  pieza.position.y = 0.1;
  e.raiz.add(pieza);
  const vapor = new T.Mesh(
    new T.PlaneGeometry(1.7, 1.3),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 }, fuerza: { value: 0 } },
      vertexShader: 'varying vec2 p; void main(){ p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; uniform float t, fuerza;
      float h(vec2 q){ return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453); }
      float n(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      void main(){
        vec2 q=vec2(p.x*3.4+sin(p.y*5.+t)*.24, p.y*2.1-t*.62);
        float v=n(q+n(q*1.7+t*.2)*1.5)*.65+n(q*2.3)*.35;
        float borde=smoothstep(0.,.32,p.x)*smoothstep(1.,.68,p.x)*smoothstep(0.,.2,p.y)*smoothstep(1.,.28,p.y);
        gl_FragColor=vec4(1.,.985,.95,smoothstep(.43,.86,v)*borde*fuerza*.62);
      }`,
    }),
  );
  vapor.position.y = 1.02;
  vapor.userData.sinSombra = true;
  e.raiz.add(vapor);
  e.encuadrar(1.4, 1.25, 0.42);
  e.sombra(2.4, 1.86);
  // El sol cruza de izquierda a derecha. De noche alumbra la boca del horno.
  const brasa = new T.PointLight('#ff9650', 0, 7, 1.6);
  brasa.position.set(1.7, 0.75, 1.9);
  e.scene.add(brasa);
  const calido = new T.Color('#ffa45c'),
    claro = new T.Color('#fff4e6'),
    luna = new T.Color('#8fa4e8');
  const luzMeta = { x: -3.2, y: 6, z: 4.2, i: 2.3, env: 0.62, fuego: 0, s: 0.16, rim: 0.9, c: claro.clone() };
  const luz = { ...luzMeta, c: claro.clone() };
  e.pasos.add((dt) => {
    const k = calma.matches ? 1 : 1 - Math.exp(-dt * 6);
    let mueve = false;
    for (const n in luz) {
      if (n === 'c') continue;
      luz[n] += (luzMeta[n] - luz[n]) * k;
      if (Math.abs(luzMeta[n] - luz[n]) > 0.004) mueve = true;
    }
    luz.c.lerp(luzMeta.c, k);
    e.key.position.set(luz.x, luz.y, luz.z);
    e.key.intensity = luz.i;
    e.key.color.copy(luz.c);
    e.rim.intensity = luz.rim;
    e.scene.environmentIntensity = luz.env;
    e.suelo.material.opacity = luz.s;
    brasa.intensity = luz.fuego;
    return mueve;
  });
  let calor = 0,
    actual,
    turno = 0;
  e.pasos.add((dt) => {
    const u = vapor.material.uniforms;
    u.fuerza.value += (calor - u.fuerza.value) * Math.min(1, dt * 3);
    vapor.visible = u.fuerza.value > 0.02;
    vapor.rotation.y = e.meta.yaw;
    u.t.value += dt;
    return vapor.visible && !calma.matches;
  });
  const bota = rebote(e, pieza);
  const loader = new GLTFLoader();
  const cache = new Map();
  function cargar(id) {
    if (!cache.has(id))
      cache.set(
        id,
        loader
          .loadAsync(carpeta + id + '.glb')
          .then(({ scene: modelo }) => {
            // La empanada viene de pie en el archivo original.
            if (id === 'empanada') modelo.rotation.set(-Math.PI / 2, 0, 0);
            const scene = new T.Group().add(modelo);
            const box = new T.Box3().setFromObject(scene);
            const size = box.getSize(new T.Vector3());
            const s = 1.92 / Math.max(size.x, size.z, size.y * 1.25);
            scene.scale.setScalar(s);
            const c = box.getCenter(new T.Vector3());
            scene.position.set(-c.x * s, -box.min.y * s, -c.z * s);
            activarSombras(scene);
            return scene;
          })
          .catch((error) => {
            cache.delete(id);
            throw error;
          }),
      );
    return cache.get(id);
  }
  // Las piezas sin modelo propio se arman con las que ya existen.
  const bandeja = (modelo, sitios) => {
    const g = new T.Group();
    for (const [x, z, giro, s, alto = 1] of sitios) {
      const copia = new T.Group().add(modelo.clone());
      copia.position.set(x, 0, z);
      copia.rotation.y = giro;
      copia.scale.set(s, s * alto, s);
      g.add(copia);
    }
    return g;
  };
  function kuchen() {
    const g = new T.Group();
    const r = azar(58);
    const masa = new T.MeshStandardMaterial({ color: '#d79a52', roughness: 0.82, side: T.DoubleSide });
    const borde = new T.LatheGeometry(
      [[0, 0], [0.78, 0], [0.84, 0.03], [0.96, 0.27], [0.95, 0.31], [0.9, 0.315], [0.86, 0.27], [0.8, 0.2], [0, 0.2]].map(
        (p) => new T.Vector2(...p),
      ),
      120,
    );
    // Borde repulgado: el canto sube y baja como apretado con los dedos.
    const p = borde.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const rad = Math.hypot(p.getX(i), p.getZ(i));
      if (rad < 0.84) continue;
      const k = 1 + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 30) * 0.022;
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    borde.computeVertexNormals();
    g.add(new T.Mesh(borde, masa));
    const jalea = new T.Mesh(
      new T.CylinderGeometry(0.85, 0.85, 0.05, 80).translate(0, 0.225, 0),
      new T.MeshPhysicalMaterial({ color: '#8d1230', roughness: 0.2, clearcoat: 0.8 }),
    );
    g.add(jalea);
    const o = new T.Object3D();
    const poner = (geo, mat, n, cada) => {
      const m = new T.InstancedMesh(geo, mat, n);
      for (let i = 0; i < n; i++) {
        cada(i, o);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      g.add(m);
    };
    const N = 62;
    poner(baya(), new T.MeshPhysicalMaterial({ color: '#c41c42', roughness: 0.36, clearcoat: 0.4 }), N, (i) => {
      const a = i * 2.39996,
        d = Math.sqrt((i + 0.5) / N) * 0.77;
      o.position.set(Math.cos(a) * d, 0.215 + r() * 0.02, Math.sin(a) * d);
      o.rotation.set((r() - 0.5) * 1.5, r() * TAU, (r() - 0.5) * 1.5);
      o.scale.setScalar(0.86 + r() * 0.3);
    });
    poner(new T.IcosahedronGeometry(0.032, 0), new T.MeshStandardMaterial({ color: '#e9bd78', roughness: 0.9 }), 190, () => {
      const a = r() * TAU,
        d = Math.sqrt(r()) * 0.8;
      o.position.set(Math.cos(a) * d, 0.35 + r() * 0.045, Math.sin(a) * d);
      o.rotation.set(r() * 3, r() * 3, r() * 3);
      o.scale.setScalar(0.5 + r() * 1.1);
    });
    activarSombras(g);
    return g;
  }
  // Pan amasado: bollo bajo, dorado arriba, harinado y pinchado con tenedor.
  function amasado() {
    const geo = new T.SphereGeometry(1, 96, 64);
    const p = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const a = Math.atan2(z, x);
      const rad = Math.pow(Math.hypot(x, z), 0.72) * (1 + 0.022 * Math.sin(a * 3 + 1) + 0.014 * Math.sin(a * 7));
      const alto = y > 0 ? 0.5 * Math.pow(y, 0.78) : 0.13 * y;
      uv.setXY(i, 0.5 + Math.cos(a) * rad * 0.47, 0.5 + Math.sin(a) * rad * 0.47);
      p.setXYZ(i, Math.cos(a) * rad, alto + 0.13 + 0.008 * Math.sin(x * 9 + z * 7), Math.sin(a) * rad);
    }
    geo.computeVertexNormals();
    const pinchazos = [[-0.3, -0.16], [0.3, -0.16], [0, 0.3], [0, -0.02], [-0.26, 0.2], [0.26, 0.2], [0, -0.36]];
    const pintar = (relieve) =>
      lienzo(768, 768, (g, w) => {
        const r = azar(91);
        const s = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w * 0.48);
        const c = relieve ? ['#9a9a9a', '#9a9a9a', '#8a8a8a', '#808080'] : ['#c47f38', '#d0914a', '#e6bd84', '#f0d7ad'];
        [0, 0.52, 0.84, 1].forEach((t, i) => s.addColorStop(t, c[i]));
        g.fillStyle = s;
        g.fillRect(0, 0, w, w);
        for (let i = 0; i < 2600; i++) {
          const a = r() * TAU,
            d = Math.sqrt(r()) * w * 0.48;
          g.globalAlpha = relieve ? 0.1 : 0.05 + r() * 0.13;
          g.fillStyle = relieve ? (r() > 0.5 ? '#fff' : '#000') : r() > 0.45 ? '#8c4d1c' : '#fff3dc';
          g.beginPath();
          g.ellipse(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, 2 + r() * 9, 1 + r() * 6, r() * 3, 0, TAU);
          g.fill();
        }
        g.globalAlpha = relieve ? 1 : 0.85;
        g.fillStyle = relieve ? '#101010' : '#5f3212';
        for (const [x, y] of pinchazos) {
          g.beginPath();
          g.ellipse(w * (0.5 + x * 0.62), w * (0.5 + y * 0.62), 9, 8, 0, 0, TAU);
          g.fill();
        }
        g.globalAlpha = 1;
      }, !relieve);
    const mat = new T.MeshStandardMaterial({ map: pintar(false), bumpMap: pintar(true), bumpScale: 5, roughness: 0.78 });
    const g = new T.Group();
    for (const [x, y, z, giro, s, cae] of [[-0.5, 0, 0.24, 0.3, 0.5, 0], [0.53, 0, 0.3, 2.2, 0.49, 0], [0.02, 0, -0.55, 4, 0.5, 0], [0.04, 0.27, 0.02, 1.2, 0.47, 0.13]]) {
      const pan = new T.Mesh(geo, mat);
      pan.position.set(x, y, z);
      pan.rotation.set(cae, giro, 0);
      pan.scale.setScalar(s);
      g.add(pan);
    }
    activarSombras(g);
    return g;
  }
  const armados = {
    amasado: async () => amasado(),
    queso: async () => bandeja(await cargar('empanada'), [[-0.02, 0.42, 0.25, 0.74], [0.1, -0.44, -0.35, 0.74]]),
    kuchen: async () => kuchen(),
  };
  const listos = {};
  const traer = (id) => (armados[id] ? (listos[id] ??= armados[id]()) : cargar(id));
  return {
    ...e,
    luz(hora) {
      const t = clamp((hora - 6.3) / 13, 0, 1);
      const alto = Math.sin(t * Math.PI);
      const noche = hora < 6.9 ? clamp((6.9 - hora) / 0.5, 0, 1) : clamp((hora - 18.7) / 0.6, 0, 1);
      Object.assign(luzMeta, {
        x: -Math.cos(t * Math.PI) * 5.4,
        y: 1.7 + alto * 4.9,
        z: 3.9 + alto * 0.3,
        i: (1.9 + alto * 0.6) * (1 - noche) + 0.5 * noche,
        env: 0.62 - 0.2 * noche,
        fuego: noche * 10,
        s: 0.16 + noche * 0.16,
        rim: 0.9 - noche * 0.35,
      });
      luzMeta.c.copy(calido).lerp(claro, clamp(alto * 1.5, 0, 1)).lerp(luna, noche);
      e.pedir();
    },
    async mostrar(id, caliente) {
      const mio = ++turno;
      calor = caliente ? 1 : 0;
      e.pedir();
      if (id === actual) return;
      const modelo = await traer(id);
      if (mio !== turno) return;
      actual = id;
      pieza.clear();
      pieza.add(modelo);
      bota();
      e.pedir();
    },
  };
}

/* ---------- Pastelería ---------- */
const CORTE = 0.78;
function perfilTorta(r, h, borde = 0.07, onda = 0) {
  const pts = [new T.Vector2(0.0001, h)];
  for (let i = 1; i < 8; i++) pts.push(new T.Vector2(((r - borde) * i) / 8, h));
  for (let i = 0; i <= 8; i++) {
    const a = ((1 - i / 8) * Math.PI) / 2;
    pts.push(new T.Vector2(r - borde + Math.cos(a) * borde, h - borde + Math.sin(a) * borde));
  }
  const n = 54;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    pts.push(new T.Vector2(r + onda * Math.sin(t * 46) * Math.min(1, t * 8), (h - borde) * (1 - t)));
  }
  return pts;
}
function texturaCapas({ miga, poro, relleno }, cobertura) {
  const rand = azar(77);
  return lienzo(768, 420, (g, w, h) => {
    g.fillStyle = miga;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      g.globalAlpha = 0.1 + rand() * 0.28;
      g.fillStyle = rand() > 0.55 ? poro : '#fff6dc';
      const s = 1 + rand() * 4;
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, s, s * 0.62, rand() * 3, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    for (const y of [0.27, 0.51, 0.75]) {
      g.beginPath();
      for (let x = 0; x <= w; x += 12) g.lineTo(x, y * h - 16 + Math.sin(x / 31 + y * 9) * 3);
      for (let x = w; x >= 0; x -= 12) g.lineTo(x, y * h + 15 + Math.sin(x / 23 + y * 5) * 3);
      g.fillStyle = relleno;
      g.fill();
      g.fillStyle = '#fff4';
      g.fillRect(0, y * h - 12, w, 4);
    }
    g.fillStyle = cobertura;
    g.fillRect(0, 0, w, 21);
    g.fillRect(w - 27, 0, 27, h);
  });
}
function chorreo(r, h, abierto, seed, fuerza = 1) {
  const rand = azar(seed);
  const n = Math.round(r * 15);
  const gotas = Array.from({ length: n }, (_, i) => ({
    a: ((i + 0.25 + rand() * 0.5) / n) * TAU,
    l: (0.14 + rand() * 0.4) * h * fuerza,
    w: (0.05 + rand() * 0.032) / r,
  }));
  const A = 300,
    V = 30,
    b = 0.07;
  const from = abierto / 2,
    total = TAU - abierto;
  const data = [],
    idx = [];
  for (let i = 0; i <= A; i++) {
    const a = from + (i / A) * total;
    let largo = 0.045;
    for (const g of gotas) {
      const d = Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a)) / g.w;
      largo = Math.max(largo, 0.045 + g.l * Math.exp(-(d ** 4)));
    }
    for (let j = 0; j <= V; j++) {
      const v = j / V;
      let rad, y;
      const t = 0.019;
      if (v < 0.3) {
        rad = ((r - b) * v) / 0.3;
        y = h + t;
      } else if (v < 0.5) {
        const q = ((v - 0.3) / 0.2) * (Math.PI / 2);
        rad = r - b + Math.sin(q) * (b + t);
        y = h - b + Math.cos(q) * (b + t);
      } else {
        const u = (v - 0.5) / 0.5;
        const gordo = t * (1 + 1.25 * Math.exp(-(((u - 0.8) / 0.17) ** 2)) * Math.min(1, largo * 6));
        rad = r + gordo * Math.sqrt(Math.max(0, 1 - u ** 7)) - (u === 1 ? 0.006 : 0);
        y = h - b - largo * u;
      }
      data.push(Math.sin(a) * rad, y, Math.cos(a) * rad);
      if (i < A && j < V) {
        const p = i * (V + 1) + j;
        idx.push(p, p + 1, p + V + 1, p + 1, p + V + 2, p + V + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(data, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
function baya() {
  // Drupas repartidas en espiral sobre un óvalo.
  const granos = [];
  const n = 46;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      s = Math.sqrt(1 - y * y),
      a = i * 2.39996;
    const g = new T.SphereGeometry(0.026, 8, 6);
    g.translate(Math.cos(a) * s * 0.07, y * 0.084 + 0.08, Math.sin(a) * s * 0.07);
    granos.push(g);
  }
  return mergeGeometries(granos);
}
function hoja() {
  const g = new T.PlaneGeometry(0.11, 0.24, 6, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) / 0.24 + 0.5;
    const ancho = Math.sin(Math.pow(v, 0.75) * Math.PI);
    const x = p.getX(i) * ancho;
    p.setXYZ(i, x, v * 0.24, -v * v * 0.1 + Math.abs(x) * 0.5);
  }
  g.computeVertexNormals();
  return g;
}
function flor(petalos = 5) {
  const partes = [];
  for (const [n, s, inclina, y] of [
    [petalos, 1, 0.34, 0],
    [petalos, 0.68, 0.8, 0.02],
  ])
    for (let i = 0; i < n; i++) {
      const g = new T.SphereGeometry(0.1 * s, 12, 8);
      g.scale(0.82, 0.16, 1);
      g.translate(0, 0, 0.095 * s);
      g.rotateX(-inclina);
      g.rotateY((i / n) * TAU + (s < 1 ? 0.6 : 0));
      g.translate(0, 0.03 + y, 0);
      partes.push(g);
    }
  return mergeGeometries(partes);
}
function merengue() {
  const A = 48,
    V = 22,
    data = [],
    idx = [];
  for (let j = 0; j <= V; j++) {
    const v = j / V;
    const r = 0.115 * Math.pow(1 - v, 0.62) * (1 + 0.28 * Math.sin(Math.min(1, v * 2.6) * Math.PI));
    for (let i = 0; i <= A; i++) {
      const a = (i / A) * TAU;
      const s = r * (1 + 0.17 * Math.cos(6 * (a + v * 1.5)) * (1 - v));
      data.push(Math.cos(a) * s, v * 0.235, Math.sin(a) * s);
      if (i < A && j < V) {
        const p = j * (A + 1) + i;
        idx.push(p, p + A + 1, p + 1, p + 1, p + A + 1, p + A + 2);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(data, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Mancha suave para llamas, resplandor y humo.
function mancha(draw) {
  const map = lienzo(128, 256, draw);
  const m = new T.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  m.userData.fijo = true;
  return m;
}
export function torta(canvas, paleta, alTocar) {
  const e = escenario(canvas, { yaw: 0.42, pitch: 0.34, margen: 0.93 });
  e.sombra(2.9);
  const loza = new T.Mesh(
    new T.LatheGeometry(
      [
        [0, 0], [0.62, 0], [0.66, 0.03], [0.5, 0.07], [0.2, 0.16], [0.15, 0.32], [0.22, 0.43], [1.5, 0.47],
        [1.6, 0.44], [1.63, 0.46], [1.6, 0.53], [1.5, 0.535], [0, 0.535],
      ].map((p) => new T.Vector2(...p)),
      110,
    ),
    new T.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.24, clearcoat: 0.6, side: T.DoubleSide }),
  );
  e.raiz.add(loza);
  activarSombras(loza);
  const grupo = new T.Group();
  grupo.position.y = 0.535;
  e.raiz.add(grupo);
  const bota = rebote(e, grupo);
  const radios = [1.24, 0.9, 0.58],
    altos = [0.84, 0.74, 0.64];

  /* Velas: la pieza queda a oscuras y las llamas son la única luz cercana. */
  const fuego = mancha((g, w, h) => {
    const s = g.createRadialGradient(w / 2, h * 0.72, 4, w / 2, h * 0.62, h * 0.5);
    s.addColorStop(0, '#fffbe6');
    s.addColorStop(0.3, '#ffd45e');
    s.addColorStop(0.62, '#ff8a24');
    s.addColorStop(1, '#ff5a1000');
    g.fillStyle = s;
    g.beginPath();
    g.moveTo(w / 2, 6);
    g.bezierCurveTo(w * 0.62, h * 0.3, w * 0.9, h * 0.52, w * 0.84, h * 0.76);
    g.bezierCurveTo(w * 0.78, h * 0.98, w * 0.22, h * 0.98, w * 0.16, h * 0.76);
    g.bezierCurveTo(w * 0.1, h * 0.52, w * 0.38, h * 0.3, w / 2, 6);
    g.fill();
  });
  const redondo = (color) => (g, w, h) => {
    g.scale(1, h / w);
    const s = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    s.addColorStop(0, color);
    s.addColorStop(1, color.slice(0, 7) + '00');
    g.fillStyle = s;
    g.fillRect(0, 0, w, w);
  };
  const halo = mancha(redondo('#ffb04acc'));
  halo.blending = T.AdditiveBlending;
  halo.opacity = 0.34;
  const humo = mancha(redondo('#f4ecff90'));
  const cera = ['#fff6e2', '#f7b7c6', '#fff6e2', '#c8b3dd', '#fff6e2', '#f7b7c6'].map((color) => {
    const m = new T.MeshStandardMaterial({ color, roughness: 0.5, emissive: '#ff8a3a', emissiveIntensity: 0 });
    m.userData.fijo = true;
    return m;
  });
  const mecha = new T.MeshBasicMaterial({ color: '#2b1a16' });
  mecha.userData.fijo = true;
  const lumbre = new T.PointLight('#ffa348', 0, 7, 1.4);
  e.raiz.add(lumbre);
  let velas = [],
    conVelas = false,
    encendidas = false,
    penumbra = 0,
    alApagar;
  function ponerVelas(y, r) {
    velas = [];
    if (!conVelas) return;
    // Todas van delante del letrero y fuera del corte del trozo.
    [-1.5, -0.98, -0.54, 0.54, 0.98, 1.5].forEach((a, i) => {
      const d = Math.min(0.4, r * 0.46);
      const g = new T.Group();
      g.position.set(Math.sin(a) * d * 1.25, y, Math.cos(a) * d);
      const alto = 0.34 + (i % 3) * 0.045;
      const palo = new T.Mesh(new T.CylinderGeometry(0.023, 0.023, alto, 16).translate(0, alto / 2, 0), cera[i]);
      const hilo = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.035, 5).translate(0, alto + 0.015, 0), mecha);
      const llama = new T.Sprite(fuego),
        brillo = new T.Sprite(halo),
        pluma = new T.Sprite(humo);
      llama.center.set(0.5, 0.08);
      llama.position.y = alto + 0.015;
      brillo.position.y = alto + 0.07;
      pluma.position.y = alto + 0.06;
      for (const s of [llama, brillo, pluma]) s.userData.sinSombra = true;
      g.add(palo, hilo, brillo, llama, pluma);
      grupo.add(g);
      velas.push({ llama, brillo, pluma, alto, vida: encendidas ? 1 : 0, humo: 1, espera: 0, fase: i * 1.7 });
    });
    lumbre.position.set(0, 0.535 + y + 0.42, 0.5);
  }
  e.pasos.add((dt, now) => {
    const meta = encendidas ? 1 : 0;
    penumbra += (meta - penumbra) * (calma.matches ? 1 : 1 - Math.exp(-dt * (encendidas ? 4.5 : 2.6)));
    if (Math.abs(meta - penumbra) < 0.002) penumbra = meta;
    let arde = 0,
      mueve = penumbra !== meta;
    for (const v of velas) {
      if (v.espera > 0) {
        v.espera -= dt;
        mueve = true;
      } else {
        const fin = encendidas ? 1 : 0;
        if (v.vida !== fin) {
          if (!fin && v.vida === 1) v.humo = 0;
          v.vida = calma.matches ? fin : clamp(v.vida + Math.sign(fin - v.vida) * dt * 5, 0, 1);
          mueve = true;
        }
      }
      if (v.humo < 1) {
        v.humo = calma.matches ? 1 : Math.min(1, v.humo + dt / 1.5);
        mueve = true;
      }
      const tirita = calma.matches ? 0 : Math.sin(now / 83 + v.fase) * 0.09 + Math.sin(now / 47 + v.fase * 3) * 0.05;
      const s = v.vida;
      v.llama.visible = v.brillo.visible = s > 0.01;
      v.llama.scale.set(0.082 * s * (1 - tirita * 0.5), 0.2 * s * (1 + tirita), 1);
      v.brillo.scale.setScalar(0.72 * s * (1 + tirita * 0.4));
      v.pluma.visible = v.humo < 1 && v.humo > 0;
      v.pluma.position.set(Math.sin(v.humo * 5 + v.fase) * 0.05, v.alto + 0.06 + v.humo * 0.55, 0);
      v.pluma.scale.set(0.05 + v.humo * 0.16, 0.14 + v.humo * 0.34, 1);
      arde += s / 6;
      if (s > 0 && !calma.matches) mueve = true;
    }
    for (const m of cera) m.emissiveIntensity = arde * 0.34;
    lumbre.intensity = arde * 6.2 * (calma.matches ? 1 : 1 + Math.sin(now / 90) * 0.05 + Math.sin(now / 61) * 0.04);
    e.key.intensity = 2.3 - penumbra * 2.02;
    e.rim.intensity = 0.9 - penumbra * 0.5;
    e.scene.environmentIntensity = 0.62 - penumbra * 0.45;
    if (!encendidas && penumbra < 0.06 && alApagar) {
      alApagar();
      alApagar = null;
    }
    return mueve;
  });
  e.alTocar((ev) => {
    if (encendidas) return alTocar?.('velas');
    const partes = [];
    grupo.traverse((o) => o.userData.parte && partes.push(o));
    const hit = e.rayo(ev, partes);
    if (hit) alTocar?.(hit.object.userData.parte);
  });

  function repartir(geo, mat, sitios, parte = 'adorno') {
    const mesh = new T.InstancedMesh(geo, mat, sitios.length);
    mesh.userData.parte = parte;
    const o = new T.Object3D();
    sitios.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(s.rx || 0, s.ry || 0, s.rz || 0);
      o.scale.setScalar(s.s || 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (s.c) mesh.setColorAt(i, new T.Color(s.c));
    });
    grupo.add(mesh);
  }
  function decorar(tipo, r, y, seed, cantidad, desde, hasta, radioMedio, ancho) {
    const rand = azar(seed);
    const sitios = Array.from({ length: cantidad }, (_, i) => {
      const a = desde + ((i + rand() * 0.7) / cantidad) * (hasta - desde);
      const d = radioMedio + (rand() - 0.5) * ancho;
      return { a, x: Math.sin(a) * d, z: Math.cos(a) * d, y, ry: rand() * TAU, q: rand(), v: rand() };
    });
    const mate = (color, roughness = 0.6) => new T.MeshStandardMaterial({ color, roughness });
    const brillo = (color) => new T.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.45 });
    if (tipo === 'frutos') {
      const inclinar = (s) => ({ ...s, rx: (s.q - 0.5) * 1.1, rz: (s.v - 0.5) * 1.1, s: 0.95 + s.q * 0.45 });
      repartir(baya(), brillo('#c3193f'), sitios.filter((_, i) => i % 3 === 0).map(inclinar));
      repartir(baya(), brillo('#351a45'), sitios.filter((_, i) => i % 3 === 1).map(inclinar));
      const azul = new T.SphereGeometry(0.066, 20, 14);
      azul.translate(0, 0.062, 0);
      repartir(azul, mate('#3c4a86', 0.55), sitios.filter((_, i) => i % 3 === 2).map(inclinar));
      repartir(
        hoja(),
        new T.MeshStandardMaterial({ color: '#4f8a3c', roughness: 0.55, side: T.DoubleSide }),
        sitios.filter((_, i) => i % 3 === 0).map((s) => ({ ...s, y: y + 0.05, rx: -0.7, s: 0.95 })),
      );
    } else if (tipo === 'flores') {
      const tonos = ['#fff3ee', '#f6b9c6', '#c98bb9', '#ffd98a'];
      const puestos = sitios.map((s, i) => ({ ...s, c: tonos[i % 4], s: 1 + s.q * 0.75, rx: (s.v - 0.5) * 0.5 }));
      repartir(flor(), mate('#fff', 0.72), puestos);
      const centro = new T.SphereGeometry(0.03, 12, 8);
      centro.translate(0, 0.075, 0);
      repartir(centro, mate('#eeb32f', 0.8), puestos.map(({ c, ...s }) => s));
      repartir(
        hoja(),
        new T.MeshStandardMaterial({ color: '#7f9f67', roughness: 0.7, side: T.DoubleSide }),
        sitios.filter((_, i) => i % 2).map((s) => ({ ...s, rx: -1.1, s: 1.05 })),
      );
    } else if (tipo === 'merengues') {
      const tonos = ['#fffdf6', '#f7c3cd', '#fffdf6', '#c7b2dd'];
      repartir(merengue(), mate('#fff', 0.68), sitios.map((s, i) => ({ ...s, c: tonos[i % 4], s: 0.9 + s.q * 0.5 })));
    } else if (tipo === 'chocolate') {
      const bola = new T.SphereGeometry(0.095, 24, 16);
      bola.translate(0, 0.09, 0);
      const tonos = ['#43241a', '#8a5636', '#f2dfc4'];
      repartir(bola, brillo('#fff'), sitios.map((s, i) => ({ ...s, c: tonos[i % 3], s: 0.75 + s.q * 0.55 })));
      const astilla = new RoundedBoxGeometry(0.16, 0.38, 0.018, 2, 0.006);
      astilla.translate(0, 0.17, 0);
      repartir(
        astilla,
        brillo('#3a1f17'),
        sitios.filter((_, i) => i % 3 === 0).map((s) => ({ ...s, rx: -0.25 + s.q * 0.4, rz: (s.v - 0.5) * 0.6 })),
      );
    }
  }
  function letrero(texto, y, ancho) {
    let w = 0;
    const map = lienzo(1024, 384, (g) => {
      let size = 210;
      do {
        g.font = size + 'px Caprasimo, Georgia, serif';
        w = g.measureText(texto).width;
        size -= 6;
      } while (w > 900 && size > 50);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 58;
      g.strokeStyle = '#fff9ec';
      g.strokeText(texto, 512, 200);
      g.fillStyle = '#5a1f4c';
      g.fillText(texto, 512, 200);
    });
    const escala = ancho / 1024;
    const placa = new T.Mesh(
      new T.PlaneGeometry(ancho, 384 * escala),
      new T.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.6, side: T.DoubleSide }),
    );
    placa.position.set(0, y + 0.56, -0.06);
    placa.userData.parte = 'mensaje';
    grupo.add(placa);
    const palo = new T.CylinderGeometry(0.012, 0.012, 0.62, 10);
    const d = Math.min(0.3, (w * escala) / 3);
    for (const x of [-d, d]) {
      const m = new T.Mesh(palo, new T.MeshStandardMaterial({ color: '#d9a94e', metalness: 0.7, roughness: 0.3 }));
      m.position.set(x, y + 0.26, -0.075);
      grupo.add(m);
    }
  }
  return {
    ...e,
    encender() {
      conVelas = encendidas = true;
      alApagar = null;
    },
    // Se apagan de izquierda a derecha, como con un soplido.
    soplar(listo) {
      encendidas = false;
      alApagar = listo;
      velas.forEach((v, i) => (v.espera = calma.matches ? 0 : i * 0.07));
      e.pedir();
    },
    armar(o, suave = false) {
      liberar(grupo);
      const abierto = o.abierta ? CORTE : 0.0001;
      const cob = paleta.cobertura[o.cobertura],
        sabor = paleta.sabor[o.sabor];
      const crema = new T.MeshStandardMaterial({ color: cob.color, roughness: 0.62, side: T.DoubleSide });
      const capas = o.abierta
        ? new T.MeshStandardMaterial({ map: texturaCapas(sabor, cob.color), roughness: 0.86, side: T.DoubleSide })
        : null;
      let y = 0;
      const desde = 3 - o.pisos;
      for (let i = 0; i < o.pisos; i++) {
        // Con menos pisos, la torta conserva una base generosa.
        const r = o.pisos === 1 ? 1.16 : radios[i],
          h = o.pisos === 1 ? 0.98 : altos[i];
        const cuerpo = new T.Mesh(
          new T.LatheGeometry(perfilTorta(r, h, 0.07, o.acabado === 'espatula' ? 0.012 : 0), 128, abierto / 2, TAU - abierto),
          crema,
        );
        cuerpo.position.y = y;
        cuerpo.userData.parte = 'cobertura';
        grupo.add(cuerpo);
        if (o.acabado === 'perlas') {
          const n = Math.round(r * 46);
          const g = new T.SphereGeometry(0.046, 16, 12);
          const sitios = [];
          for (let k = 0; k < n; k++) {
            const a = abierto / 2 + 0.03 + (k / n) * (TAU - abierto - 0.03);
            sitios.push({ x: Math.sin(a) * (r + 0.012), y: y + 0.042, z: Math.cos(a) * (r + 0.012) });
          }
          repartir(g, crema.clone(), sitios, 'acabado');
        }
        if (capas) {
          const b = 0.07;
          const s = new T.Shape();
          s.moveTo(0, 0);
          s.lineTo(r, 0);
          s.lineTo(r, h - b);
          s.quadraticCurveTo(r, h, r - b, h);
          s.lineTo(0, h);
          const cara = new T.ShapeGeometry(s, 8);
          const uv = cara.attributes.uv,
            p = cara.attributes.position;
          for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / r, p.getY(k) / h);
          for (const lado of [-1, 1]) {
            const m = new T.Mesh(cara, capas);
            m.rotation.y = (lado * abierto) / 2 - Math.PI / 2;
            m.position.y = y;
            m.userData.parte = 'sabor';
            grupo.add(m);
          }
        }
        if (o.chorreo !== 'sin') {
          const salsa = new T.Mesh(
            chorreo(r, h, abierto, 31 + i * 17, 1),
            new T.MeshPhysicalMaterial({
              color: paleta.chorreo[o.chorreo].color,
              roughness: 0.25,
              clearcoat: 0.7,
              clearcoatRoughness: 0.18,
              side: T.DoubleSide,
            }),
          );
          salsa.position.y = y;
          salsa.userData.parte = 'chorreo';
          grupo.add(salsa);
        }
        y += h;
        const ultimo = i === o.pisos - 1;
        const piso = y + (o.chorreo === 'sin' ? 0 : 0.016);
        if (o.adorno !== 'sin') {
          if (ultimo)
            decorar(o.adorno, r, piso, 90 + desde, Math.round(r * 24), 0.75, TAU - 0.75, r * 0.68, r * 0.36);
          else
            decorar(o.adorno, r, piso, 40 + i, 7, i ? 4.3 : 1.05, i ? 5.5 : 2.3, (r + radios[i + 1]) / 2 + 0.03, 0.1);
        }
      }
      if (o.mensaje) letrero(o.mensaje, y, 1.55);
      ponerVelas(y + (o.chorreo === 'sin' ? 0 : 0.016), o.pisos === 1 ? 1.16 : radios[o.pisos - 1]);
      activarSombras(grupo);
      const alto = 0.535 + y + (o.mensaje ? 0.85 : 0.22);
      e.encuadrar(1.63, alto, alto / 2);
      if (!suave) bota();
    },
  };
}

/* ---------- Maquillaje ---------- */
const ENVASES = {
  dorado: { color: '#eec58c', metalness: 1, roughness: 0.2, envMapIntensity: 1.75, tinta: '#6b4013' },
  noche: { color: '#17141a', metalness: 0.25, roughness: 0.2, clearcoat: 1, envMapIntensity: 1, tinta: '#e9c48f' },
  perla: { color: '#f3e6e1', metalness: 0.15, roughness: 0.28, clearcoat: 1, envMapIntensity: 0.8, tinta: '#9c5a5f' },
};
export function labial(canvas) {
  const e = escenario(canvas, { yaw: -0.3, pitch: 0.16, margen: 1.06, topes: [0.02, 0.8] });
  e.sombra(2.4);
  e.key.intensity = 1.25;
  const torno = (pts, n = 96) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n);
  const funda = new T.MeshPhysicalMaterial({ side: T.DoubleSide });
  const metal = new T.MeshStandardMaterial({ color: '#e4bd84', metalness: 1, roughness: 0.16, side: T.DoubleSide });
  const color = new T.MeshPhysicalMaterial({ roughness: 0.4, side: T.DoubleSide });
  for (const m of [funda, metal, color]) m.userData.fijo = true;
  // El metal solo refleja: necesita más entorno que la barra de color.
  for (const m of [funda, metal]) m.envMap = e.entorno;
  metal.envMapIntensity = 1.7;
  const base = new T.Mesh(
    torno([[0, 0], [0.47, 0], [0.5, 0.03], [0.5, 1.2], [0.48, 1.225], [0.4, 1.225]]),
    funda,
  );
  const anillo = new T.Mesh(
    torno([[0.4, 1.2], [0.452, 1.2], [0.452, 1.3], [0.44, 1.312], [0.42, 1.312], [0.42, 1.78], [0.41, 1.795], [0.37, 1.795], [0.37, 1.3]]),
    metal,
  );
  // La bala es una cúpula recortada por un plano inclinado, como sale del molde.
  const alto = 1.5,
    r = 0.345;
  const perfil = [[0, 0], [r, 0]];
  for (let i = 1; i <= 44; i++) perfil.push([r, (alto * i) / 44]);
  for (let i = 1; i <= 26; i++) {
    const a = (i / 26) * (Math.PI / 2);
    perfil.push([Math.max(0.0001, Math.cos(a) * r), alto + Math.sin(a) * r * 0.9]);
  }
  const geo = torno(perfil, 140);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const tope = alto - 0.02 + p.getZ(i) * -1.25;
    const y = p.getY(i);
    const exceso = y - tope;
    // Transición breve para que el canto del corte tenga un bisel.
    if (exceso > -0.05) p.setY(i, tope - 0.05 + 0.05 * (1 - Math.exp(-(exceso + 0.05) / 0.05)));
  }
  geo.computeVertexNormals();
  const bala = new T.Mesh(geo, color);
  const barra = new T.Group();
  barra.add(bala);
  const grabado = new T.Mesh(
    new T.CylinderGeometry(0.5025, 0.5025, 0.62, 64, 1, true, -1.25, 2.5),
    new T.MeshStandardMaterial({ transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  grabado.position.y = 0.6;
  grabado.rotation.y = -0.3;
  grabado.userData.sinSombra = true;
  const tubo = new T.Group();
  tubo.add(base, anillo, barra, grabado);
  const tapa = new T.Group();
  tapa.add(
    new T.Mesh(torno([[0.455, 0], [0.5, 0], [0.5, 1.5], [0.47, 1.55], [0.42, 1.565], [0, 1.565]]), funda),
    new T.Mesh(torno([[0.503, 0.02], [0.508, 0.03], [0.508, 0.1], [0.503, 0.11]]), metal),
  );
  e.raiz.add(tubo, tapa);
  activarSombras(e.raiz);
  grabado.receiveShadow = false;
  const meta = { sube: 1, tapa: 0 };
  const va = { sube: 0.35, tapa: 0 };
  const tono = new T.Color(),
    tonoMeta = new T.Color();
  let env = 'dorado',
    nombre = '';
  function colocar() {
    barra.position.y = 0.42 + va.sube * 0.82;
    const t = va.tapa,
      s = t * t * (3 - 2 * t);
    tubo.position.x = -0.66 * (1 - s);
    // Cerrar: la tapa sube, pasa sobre la bala y baja hasta la base.
    tapa.position.set(0.74 * (1 - s), Math.sin(Math.min(1, t * 1.05) * Math.PI) * 2.3 + 1.228 * s, 0.1 * (1 - s));
  }
  e.pasos.add((dt) => {
    const k = calma.matches ? 1 : 1 - Math.exp(-dt * 7);
    let mueve = false;
    for (const n of ['sube', 'tapa']) {
      const destino = n === 'sube' && meta.tapa ? 0 : meta[n];
      if (n === 'tapa' && meta.tapa && va.sube > 0.04) {
        mueve = true;
        continue;
      }
      const d = destino - va[n];
      if (n === 'tapa') va[n] = calma.matches ? destino : va[n] + clamp(d, -dt / 0.75, dt / 0.75);
      else va[n] += d * k;
      if (Math.abs(d) > 0.001) mueve = true;
      else va[n] = destino;
    }
    tono.lerp(tonoMeta, k);
    color.color.copy(tono);
    if (Math.abs(tono.r - tonoMeta.r) + Math.abs(tono.g - tonoMeta.g) + Math.abs(tono.b - tonoMeta.b) > 0.002) mueve = true;
    colocar();
    return mueve;
  });
  colocar();
  e.encuadrar(1.28, 2.95, 1.42);
  function grabar() {
    grabado.material.map?.dispose();
    grabado.material.map = lienzo(1280, 640, (g, w, h) => {
      let size = 250;
      const texto = nombre || 'Rubelisca';
      do {
        g.font = size + 'px Gloock, Georgia, serif';
        size -= 6;
      } while (g.measureText(texto).width > 800 && size > 50);
      g.fillStyle = ENVASES[env].tinta;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(texto, w / 2, h / 2);
    });
    grabado.material.needsUpdate = true;
    e.pedir();
  }
  return {
    ...e,
    tono(hex, ya) {
      tonoMeta.set(hex);
      if (ya) tono.copy(tonoMeta);
      e.pedir();
    },
    acabado(nombreAcabado) {
      const a = { mate: [0.78, 0, 0.9], satin: [0.38, 0.3, 0.35], brillo: [0.16, 1, 0.06] }[nombreAcabado];
      color.roughness = a[0];
      color.clearcoat = a[1];
      color.clearcoatRoughness = a[2];
      color.needsUpdate = true;
      e.pedir();
    },
    envase(id) {
      env = id;
      const { tinta, ...m } = ENVASES[id];
      funda.setValues({ clearcoat: 0, clearcoatRoughness: 0.12, ...m });
      funda.needsUpdate = true;
      grabar();
    },
    grabar(texto) {
      nombre = texto;
      grabar();
    },
    subir(n) {
      meta.sube = n;
      e.pedir();
    },
    tapar(si) {
      meta.tapa = si ? 1 : 0;
      e.pedir();
    },
  };
}

/* ---------- Muebles ---------- */
export function mueble(canvas, acabados, alElegir) {
  const e = escenario(canvas, { yaw: 0.52, pitch: 0.2, margen: 0.93, topes: [0.02, 0.9] });
  const grupo = new T.Group();
  e.raiz.add(grupo);
  const G = 0.02;
  const mats = {};
  function material(id) {
    if (!mats[id]) {
      const a = acabados[id];
      mats[id] = new T.MeshStandardMaterial({
        color: a.veta ? '#fff' : a.color,
        map: a.veta ? madera(a.color, a.veta, 23, a.contraste) : null,
        roughness: a.veta ? 0.58 : 0.5,
      });
      mats[id].userData.fijo = true;
    }
    return mats[id];
  }
  const fierro = new T.MeshStandardMaterial({ color: '#24272a', metalness: 0.6, roughness: 0.42 });
  const fondoMat = new T.MeshStandardMaterial({ color: '#77695a', roughness: 0.9 });
  const marca = new T.MeshBasicMaterial({ color: '#f4b400', transparent: true, opacity: 0.0, depthWrite: false });
  for (const m of [fierro, fondoMat, marca]) m.userData.fijo = true;
  const rand = azar(9);
  function tablero(w, h, d, x = 0, y = 0, z = 0) {
    const g = new RoundedBoxGeometry(w, h, d, 2, 0.0022);
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    const vertical = h > w;
    const o = rand(),
      q = rand();
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i);
      const ax = Math.abs(n.getX(i)),
        ay = Math.abs(n.getY(i)),
        az = Math.abs(n.getZ(i));
      // La veta sigue el lado más largo de cada pieza.
      const largo = vertical ? Y : ax > 0.6 ? Z : X;
      const corto = vertical ? (ax > 0.6 ? Z : X) : ay > 0.6 ? Z : az > 0.6 ? Y : Y;
      uv.setXY(i, largo / 1.15 + o, corto / 0.6 + q);
    }
    g.translate(x, y, z);
    return g;
  }
  function adorno(i, w, h, z) {
    const r = azar(301 + i * 37);
    const g = new T.Group();
    const m = (color, roughness = 0.75) => new T.MeshStandardMaterial({ color, roughness });
    const tipo = (i * 5 + 1) % 4;
    const tope = h * 0.82;
    if (tipo === 0 || tipo === 3) {
      const tonos = ['#c9553a', '#e8dcc3', '#375a63', '#d9a33b', '#6f7f5d', '#2e3440'];
      let x = -w / 2 + 0.03;
      const n = Math.min(9, Math.floor((w * 0.6) / 0.034));
      for (let k = 0; k < n; k++) {
        const gr = 0.02 + r() * 0.018,
          al = Math.min(tope, 0.17 + r() * 0.07);
        const libro = new T.Mesh(new RoundedBoxGeometry(gr, al, 0.15, 1, 0.002), m(tonos[Math.floor(r() * 6)]));
        libro.position.set(x + gr / 2, al / 2, z);
        x += gr + 0.002;
        g.add(libro);
      }
    } else if (tipo === 1) {
      const s = Math.min(1, tope / 0.27);
      const jarro = new T.Mesh(
        new T.LatheGeometry(
          [[0, 0], [0.05, 0], [0.078, 0.05], [0.07, 0.11], [0.032, 0.155], [0.036, 0.19], [0.03, 0.19]].map(
            (v) => new T.Vector2(...v),
          ),
          40,
        ),
        new T.MeshStandardMaterial({ color: '#e9ded0', roughness: 0.5, side: T.DoubleSide }),
      );
      g.add(jarro);
      for (let k = 0; k < 7; k++) {
        const rama = new T.Mesh(hoja(), new T.MeshStandardMaterial({ color: '#63764d', roughness: 0.8, side: T.DoubleSide }));
        rama.scale.setScalar(0.5);
        rama.position.y = 0.17;
        rama.rotation.set(0.25 + r() * 0.45, k * 0.95, 0, 'YXZ');
        g.add(rama);
      }
      g.scale.setScalar(s);
      g.position.x = w * 0.14;
    } else {
      const caja = new T.Mesh(new RoundedBoxGeometry(Math.min(0.24, w * 0.6), Math.min(0.13, tope), 0.19, 3, 0.012), m('#b99d76', 0.95));
      caja.position.set(-w * 0.06, Math.min(0.13, tope) / 2, z);
      g.add(caja);
    }
    return g;
  }
  function rotulo(texto) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        depthTest: false,
        map: lienzo(360, 112, (g, w, h) => {
          g.fillStyle = '#f4b400';
          g.beginPath();
          g.roundRect(4, 10, w - 8, h - 20, 14);
          g.fill();
          g.fillStyle = '#1d2320';
          g.font = '650 58px Archivo, Arial, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(texto, w / 2, h / 2 + 3);
        }),
      }),
    );
    s.renderOrder = 9;
    return s;
  }
  // Figura de 1,70 m para entender el tamaño de un vistazo.
  const figura = new T.Mesh(
    new T.PlaneGeometry(1.7 / 3, 1.7),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      map: lienzo(300, 900, (g) => {
        g.fillStyle = '#24463a';
        g.beginPath();
        g.ellipse(150, 58, 35, 45, 0, 0, TAU);
        g.fill();
        g.beginPath();
        g.moveTo(134, 92);
        for (const lado of [0, 1]) {
          const x = (v) => (lado ? 300 - v : v);
          const puntos = [
            [134, 112, 128, 124, 104, 131], [78, 139, 74, 168, 70, 214], [64, 290, 60, 360, 57, 424],
            [55, 448, 60, 466, 70, 464], [79, 460, 80, 440, 83, 420], [90, 360, 97, 300, 103, 246],
            [106, 300, 106, 340, 101, 396], [94, 480, 103, 600, 108, 700], [111, 770, 113, 820, 112, 858],
            [92, 872, 86, 882, 90, 894], [110, 897, 130, 897, 143, 893], [146, 840, 145, 760, 146, 690],
            [147, 610, 149, 540, 150, 486],
          ];
          if (!lado) for (const [a, b, d, f, h, i] of puntos) g.bezierCurveTo(a, b, d, f, h, i);
          else
            for (let k = puntos.length - 1; k >= 0; k--) {
              const [a, b, d, f] = puntos[k];
              const fin = k ? puntos[k - 1].slice(4) : [134, 92];
              g.bezierCurveTo(x(d), f, x(a), b, x(fin[0]), fin[1]);
            }
        }
        g.fill();
      }),
    }),
  );
  figura.position.y = 0.85;
  figura.visible = false;
  e.raiz.add(figura);
  let moviles = [],
    sueltas = [],
    decoracion = [],
    cotas = [],
    toques = [],
    medidas,
    abrir = 0,
    abierto = 0,
    desarmar = 0,
    separado = 0,
    acompañar = 0;
  const hacia = (v, meta, dt, dur) => (calma.matches ? meta : v + clamp(meta - v, -dt / dur, dt / dur));
  e.pasos.add((dt) => {
    const o = figura.material.opacity;
    figura.material.opacity = hacia(o, acompañar * 0.42, dt, 0.7);
    figura.visible = figura.material.opacity > 0.005;
    figura.rotation.y = Math.atan2(e.camera.position.x - figura.position.x, e.camera.position.z);
    const quieto = abierto === abrir && separado === desarmar;
    if (!quieto) {
      abierto = hacia(abierto, abrir, dt, 0.7);
      separado = hacia(separado, desarmar, dt, 0.95);
      mover();
    }
    return !quieto || o !== figura.material.opacity;
  });
  const suave = (v) => v * v * (3 - 2 * v);
  function mover() {
    const t = suave(abierto),
      s = suave(separado);
    for (const p of sueltas) p.obj.position.copy(p.base).addScaledVector(p.sale, s);
    for (const m of moviles) {
      if (m.cajon) m.obj.position.z += t * m.cajon;
      else m.obj.rotation.y = -t * 1.75 * m.signo;
    }
    for (const a of decoracion) {
      a.visible = s < 0.3;
      a.scale.setScalar(a.userData.escala * Math.max(0.001, 1 - s / 0.3));
    }
    for (const c of cotas) c.visible = s < 0.05;
  }
  function encuadrarMueble() {
    if (!medidas) return;
    const { W, H, D } = medidas;
    const extra = acompañar ? 0.62 : 0;
    const abre = desarmar ? 1.3 : 1;
    grupo.position.x = -extra / 2;
    figura.position.x = W / 2 + 0.4 - extra / 2;
    const radio = Math.hypot((W * abre + extra) / 2 + 0.1, (D / 2) * (desarmar ? 2.6 : 1));
    const alto = Math.max(H * (desarmar ? 1.3 : 1), acompañar ? 1.72 : 0);
    e.sombra(Math.max(radio, alto) * 1.25);
    e.encuadrar(radio, alto + 0.1, alto / 2);
  }
  e.alTocar((ev) => {
    if (desarmar) return;
    const hit = e.rayo(ev, toques);
    if (hit) alElegir(hit.object.userData.celda);
  });
  return {
    ...e,
    abrir(si) {
      abrir = si ? 1 : 0;
      e.pedir();
    },
    desarmar(si) {
      desarmar = si ? 1 : 0;
      encuadrarMueble();
      e.pedir();
    },
    persona(si) {
      acompañar = si ? 1 : 0;
      encuadrarMueble();
      e.pedir();
    },
    armar({ ancho, alto, fondo, columnas, filas, celdas, acabado, frente }) {
      liberar(grupo);
      moviles = [];
      toques = [];
      sueltas = [];
      decoracion = [];
      cotas = [];
      const W = ancho / 100,
        H = alto / 100,
        D = fondo / 100,
        P = 0.11;
      const cuerpo = H - P;
      const cw = (W - G * (columnas + 1)) / columnas,
        ch = (cuerpo - G * (filas + 1)) / filas;
      // Cada pieza conserva su lugar y sabe hacia dónde sale al desarmar.
      const soltar = (obj, x, y, sz = 0) => {
        sueltas.push({ obj, base: obj.position.clone(), sale: new T.Vector3(x * 0.34, (y - P) * 0.27 + 0.06, sz) });
        grupo.add(obj);
        return obj;
      };
      const pieza = (w, h, d, x, y, z, sz) => {
        const m = new T.Mesh(tablero(w, h, d), material(acabado));
        m.position.set(x, y, z);
        soltar(m, x, y, sz);
      };
      pieza(W, G, D, 0, P + G / 2, 0);
      pieza(W, G, D, 0, H - G / 2, 0);
      for (const lado of [-1, 1]) pieza(G, cuerpo - 2 * G, D, lado * (W / 2 - G / 2), P + cuerpo / 2, 0);
      for (let c = 1; c < columnas; c++) pieza(G, cuerpo - 2 * G, D - 0.012, -W / 2 + G / 2 + c * (cw + G), P + cuerpo / 2, -0.006);
      for (let c = 0; c < columnas; c++)
        for (let f = 1; f < filas; f++)
          pieza(cw, G, D - 0.014, -W / 2 + G + cw / 2 + c * (cw + G), P + G / 2 + f * (ch + G), -0.007);
      pieza(W - 0.01, cuerpo - 0.01, 0.006, 0, P + cuerpo / 2, -D / 2 + 0.006, -0.45);
      // Base metálica con cuatro patas y travesaños.
      const fierros = [];
      const px = W / 2 - 0.05,
        pz = D / 2 - 0.045;
      const barra = (w, h, d, x, y, z) => {
        const g = new T.BoxGeometry(w, h, d);
        g.translate(x, y, z);
        fierros.push(g);
      };
      for (const x of W > 1.5 ? [-px, 0, px] : [-px, px])
        for (const z of [-pz, pz]) barra(0.022, P, 0.022, x, P / 2, z);
      for (const z of [-pz, pz]) barra(W - 0.1, 0.018, 0.018, 0, P - 0.009, z);
      grupo.add(new T.Mesh(mergeGeometries(fierros), fierro));
      for (let f = 0; f < filas; f++)
        for (let c = 0; c < columnas; c++) {
          const i = f * columnas + c;
          const x = -W / 2 + G + cw / 2 + c * (cw + G);
          const y = P + G + ch / 2 + (filas - 1 - f) * (ch + G);
          const zona = new T.Mesh(new T.PlaneGeometry(cw, ch), marca);
          zona.position.set(x, y, D / 2 + 0.014);
          zona.userData = { celda: i, sinSombra: true };
          toques.push(zona);
          grupo.add(zona);
          const tipo = celdas[i];
          if (tipo === 'abierto') {
            const a = adorno(i, cw, ch, 0);
            a.position.x += x;
            a.position.y = y - ch / 2;
            a.userData.escala = a.scale.x;
            decoracion.push(a);
            grupo.add(a);
          } else if (tipo === 'puerta') {
            const izquierda = c < columnas / 2;
            const bisagra = new T.Group();
            bisagra.position.set(x - cw / 2 + 0.002, y, D / 2 - 0.009);
            const hojaPuerta = new T.Mesh(tablero(cw - 0.005, ch - 0.005, 0.018, cw / 2 - 0.002), material(frente));
            const tirador = new T.Mesh(new RoundedBoxGeometry(0.012, Math.min(0.13, ch * 0.4), 0.022, 2, 0.004), fierro);
            tirador.position.set(cw - 0.04, 0, 0.02);
            bisagra.add(hojaPuerta, tirador);
            if (!izquierda) {
              // Espejar la hoja deja la bisagra en el costado derecho.
              bisagra.position.x = x + cw / 2 - 0.002;
              hojaPuerta.position.x = -(cw - 0.004);
              tirador.position.x = -(cw - 0.04);
            }
            soltar(bisagra, x, y, 0.55);
            moviles.push({ obj: bisagra, signo: izquierda ? 1 : -1 });
          } else {
            const n = ch > 0.3 ? 2 : 1;
            const hh = ch / n;
            for (let k = 0; k < n; k++) {
              const cajon = new T.Group();
              const cy = y - ch / 2 + hh * (k + 0.5);
              cajon.position.set(x, cy, 0);
              const cara = new T.Mesh(tablero(cw - 0.005, hh - 0.005, 0.018, 0, 0, D / 2 - 0.009), material(frente));
              const tirador = new T.Mesh(new RoundedBoxGeometry(Math.min(0.16, cw * 0.4), 0.012, 0.022, 2, 0.004), fierro);
              tirador.position.set(0, hh * 0.18, D / 2 + 0.01);
              const interior = [
                tablero(cw - 0.03, 0.008, D - 0.05, 0, -hh / 2 + 0.016, 0),
                tablero(0.01, hh * 0.62, D - 0.05, -cw / 2 + 0.016, -hh * 0.12, 0),
                tablero(0.01, hh * 0.62, D - 0.05, cw / 2 - 0.016, -hh * 0.12, 0),
                tablero(cw - 0.03, hh * 0.62, 0.01, 0, -hh * 0.12, -D / 2 + 0.03),
              ];
              cajon.add(cara, tirador, new T.Mesh(mergeGeometries(interior), material('roble')));
              interior.forEach((g) => g.dispose());
              soltar(cajon, x, cy, 0.55);
              moviles.push({ obj: cajon, cajon: D * (k ? 0.4 : 0.62) });
            }
          }
        }
      activarSombras(grupo);
      // Cotas a escala, como en un plano de taller.
      const linea = new T.LineBasicMaterial({ color: '#f4b400' });
      const z = D / 2 + 0.14,
        lx = -W / 2 - 0.12;
      const pts = [
        [-W / 2, 0.004, z], [W / 2, 0.004, z], [-W / 2, 0.004, z - 0.04], [-W / 2, 0.004, z + 0.04],
        [W / 2, 0.004, z - 0.04], [W / 2, 0.004, z + 0.04], [lx, 0, D / 2], [lx, H, D / 2],
        [lx - 0.035, 0, D / 2], [lx + 0.035, 0, D / 2], [lx - 0.035, H, D / 2], [lx + 0.035, H, D / 2],
      ].map((v) => new T.Vector3(...v));
      const lineas = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), linea);
      cotas.push(lineas);
      grupo.add(lineas);
      const escala = Math.max(W, H) * 0.22;
      const r1 = rotulo(ancho + ' cm'),
        r2 = rotulo(alto + ' cm');
      r1.position.set(0, 0.01, z);
      r2.position.set(lx, H / 2, D / 2);
      for (const s of [r1, r2]) {
        s.scale.set(escala, escala * 0.311, 1);
        cotas.push(s);
        grupo.add(s);
      }
      mover();
      medidas = { W, H, D };
      encuadrarMueble();
    },
  };
}
