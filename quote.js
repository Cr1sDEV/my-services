const packages = {
  web: ['Sitio web', 'Presentación de tu negocio, servicios, datos de contacto y publicación de la web.'],
  store: [
    'Tienda o catálogo',
    'Catálogo con categorías, fichas de producto y un recorrido para solicitar pedidos.',
  ],
  '3d': ['Experiencia 3D', 'Visor interactivo para explorar tu producto o local en una página web.'],
  app: ['Aplicación', 'Flujos, pantallas y datos de una herramienta web o móvil para tu negocio.'],
  ai: ['Agente de IA', 'Asistente para WhatsApp conectado a la información de tu negocio.'],
  deploy: [
    'Publicación y soporte',
    'Revisión de tu sitio actual para definir los pasos de publicación o mantenimiento.',
  ],
  iot: ['Sistema IoT', 'Captura de datos de sensores y panel web para visualizar las mediciones.'],
};
const extras = {
  web: [
    'Formulario de contacto',
    'WhatsApp',
    'Reservas online',
    'Mapa y horarios',
    'Rediseño de sitio',
    'Contenido editable',
  ],
  store: [
    'Pedidos por WhatsApp',
    'Pagos en línea',
    'Stock y variantes',
    'Productos en 3D',
    'Panel de gestión',
    'Opciones de despacho',
  ],
  '3d': [
    'Creación de modelos',
    'Giro y zoom',
    'Colores y materiales',
    'Animación al navegar',
    'Integración con tienda',
    'Usar modelos existentes',
  ],
  app: [
    'Acceso con cuentas',
    'Panel administrativo',
    'Conexión con una API',
    'Notificaciones',
    'Versión para Android',
    'Versión web',
  ],
  ai: [
    'Consultar catálogo',
    'Consultar stock',
    'Tomar pedidos',
    'Derivar a una persona',
    'Integrar agenda',
    'Conectar con otra API',
  ],
  deploy: [
    'Publicar el sitio',
    'Conectar dominio',
    'Migrar de proveedor',
    'Optimizar velocidad',
    'Corregir errores',
    'Mantenimiento periódico',
  ],
  iot: [
    'Selección de sensores',
    'Gráficos históricos',
    'Alertas',
    'Enlace por radio',
    'Exportar reportes',
    'Acceso con cuentas',
  ],
};
const $ = (id) => document.getElementById(id);
const formatOptions = (items, type, name) =>
  items
    .map(([value, label]) => `<label><input type="${type}" name="${name}" value="${value}">${label}</label>`)
    .join('');

export function setUpQuote() {
  const form = $('builder'),
    steps = [...form.querySelectorAll('fieldset')],
    send = $('send');
  let step = 0,
    text = '',
    type;
  form.hidden = false;
  $('types').innerHTML = formatOptions(
    Object.entries(packages).map(([id, [label]]) => [id, label]),
    'radio',
    'project',
  );
  function setType(id) {
    if (type === id) return;
    type = id;
    form.elements.project.value = id;
    $('extras').innerHTML = formatOptions(
      extras[id].map((v) => [v, v]),
      'checkbox',
      'feature',
    );
    update();
  }
  function update() {
    const data = new FormData(form);
    const [project, scope] = packages[type];
    const features = data.getAll('feature').join(', ') || 'Por definir contigo';
    const budget = data.get('budget'),
      when = data.get('when');
    const client = data.get('client').trim(),
      note = data.get('note').trim();
    const notes = [client ? 'Nombre o negocio: ' + client : '', note].filter(Boolean).join('\n');
    for (const [id, value] of Object.entries({
      selection: project,
      scope,
      features,
      budget,
      deadline: when,
      notes,
    }))
      $(id).textContent = value;
    $('notes').hidden = !notes;
    text = [
      'Hola Cristóbal, me gustaría cotizar un proyecto.',
      'Proyecto: ' + project,
      'Alcance: ' + scope,
      'Funciones adicionales: ' + features,
      'Mi presupuesto: ' + budget,
      'Fecha deseada: ' + when,
      notes,
      '¿Me puedes enviar una propuesta con precio y plazo?',
    ]
      .filter(Boolean)
      .join('\n');
    $('sendWA').href = 'https://wa.me/56941298173?text=' + encodeURIComponent(text);
    $('sendMail').href =
      'mailto:cristobalandres.sotovalenzuela@gmail.com?subject=' +
      encodeURIComponent('Solicitud de cotización · ' + project) +
      '&body=' +
      encodeURIComponent(text);
    $('sendStatus').textContent = '';
  }
  function show(index, focus = true) {
    step = index;
    steps.forEach((el, i) => (el.hidden = i !== step));
    form.querySelectorAll('.progress span').forEach((el, i) => {
      el.classList.toggle('active', i <= step);
      if (i === step) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
    });
    $('prevStep').hidden = step === 0;
    $('nextStep').hidden = step === 3;
    $('nextStep').querySelector('span').textContent = step === 2 ? 'Revisar solicitud' : 'Continuar';
    send.hidden = step !== 3;
    $('reviewInfo').hidden = step !== 3;
    form.classList.toggle('review', step === 3);
    if (!focus) return;
    const active = step === 3 ? $('reviewInfo').querySelector('h3') : steps[step].querySelector('legend');
    active.tabIndex = -1;
    active.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'start' });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      (step === 3 ? $('reviewInfo') : steps[step]).animate?.(
        [
          { opacity: 0.25, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 280, easing: 'ease-out' },
      );
    }
  }
  setType('web');
  show(0, false);
  form.addEventListener('input', (e) => {
    if (e.target.name === 'project') setType(e.target.value);
    update();
  });
  form.onsubmit = (e) => {
    e.preventDefault();
    update();
    if (step < 3) show(step + 1);
  };
  $('prevStep').onclick = () => show(Math.max(0, step - 1));
  document.querySelectorAll('[data-choose]').forEach(
    (a) =>
      (a.onclick = () => {
        setType(a.dataset.choose);
        show(0, false);
      }),
  );
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      $('sendStatus').textContent = 'Solicitud copiada.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('selection').parentElement);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      $('sendStatus').textContent = 'Seleccioné tu solicitud. Usa Copiar en el menú de tu dispositivo.';
    }
  };
  $('print').onclick = () => window.print();
  for (const id of ['sendWA', 'sendMail'])
    $(id).onclick = () => {
      $('sendStatus').textContent =
        'Confirma el envío del mensaje en ' + (id === 'sendWA' ? 'WhatsApp.' : 'tu aplicación de correo.');
    };
  window.addEventListener('pageshow', () => {
    if (form.elements.project.value) setType(form.elements.project.value);
    update();
  });
}
