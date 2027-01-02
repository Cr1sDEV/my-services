# Cr1sDEV · Servicios

[Web de servicios de Cristóbal Soto](https://cr1sdev.github.io/my-services/) · [Cotizador](https://cr1sdev.github.io/my-services/#cotizar)

Sitio estático en español publicado desde la raíz de la rama `main` en GitHub Pages.

## Solicitudes de cotización

El formulario permite definir el tipo de proyecto, las funciones, el presupuesto disponible en pesos chilenos, la fecha deseada y datos opcionales del negocio. El resumen se arma en el navegador. Los rangos indican el presupuesto del cliente. Cristóbal confirma los precios y plazos tras revisar cada caso.

El visitante puede copiar la solicitud, imprimirla, guardarla como PDF desde el diálogo de impresión o abrir un borrador en WhatsApp o correo. Debe confirmar el envío en la aplicación elegida. El sitio no tiene base de datos ni envía formularios a un servidor.

- Los servicios y las preguntas frecuentes se editan en `index.html`.
- Las opciones del cotizador y los mensajes están en `quote.js`. Al cambiar el teléfono o correo, actualiza también los enlaces de `index.html` y el pie de impresión en `styles.css`.
- Las fichas de proyectos y los enlaces del monitor se editan en `main.js`.

## Demos ficticias

El monitor y las tarjetas muestran seis marcas inventadas. No representan a clientes ni a negocios reales. Cada página lo indica en la franja superior, usa `noindex` y no incluye direcciones, teléfonos ni reseñas.

- **Migalumbre**, panadería. La hora mueve el sol, la luz y el pan en 3D. El retiro espera a lo último que sale del horno.
- **Tortamora**, pastelería. Diseñador de tortas en 3D. Se puede tocar cada parte para cambiarla, sacar un trozo y soplar las velas.
- **Rubelisca**, maquillaje. Labial en 3D con tono, acabado y nombre grabado. En la piel de prueba se desliza para pintar y se toca para dejar un beso.
- **Patimonte**, veterinaria. Mascota ilustrada que sigue el puntero y reacciona al cariño, carnet descargable y reserva de una hora.
- **Calmalva**, spa. Luz, sonido y aroma de la sala, un minuto de respiración guiada y un ritual por minutos. El sonido se sintetiza en el navegador y empieza solo al elegirlo.
- **Roblenco**, muebles. Medidas y módulos en 3D con precio. Se desarma por piezas, se compara con una persona y genera el plano de corte.

Cada demo vive en `demos/<id>/` con su `index.html`, `style.css` y `app.js`. `demos/comun.js` y `demos/comun.css` tienen el regreso al computador y el resumen final, que toma letra y color de las variables `--cierre-*` de cada marca. El visor de `src/visor.js` se compila en `demos/visor.js`. Los pedidos y reservas son de prueba, no se envían ni se guardan.

Para agregar otra, usa un nombre inventado y búscalo antes para confirmar que no pertenece a un negocio. Súmala a `demos` en `main.js`, a `known` en `index.html` y guarda `assets/<id>-screen.webp` (960 × 705) y `assets/<id>.webp` (1036 × 700). No uses logos, fotos de productos, direcciones ni reseñas de terceros.

## Computador interactivo

El modelo se genera con Three.js en `src/monitor.js` y el paisaje en píxeles en `src/desktop.js`. Después del saludo, la pantalla recorre las vistas previas de `demos` en `main.js` cada seis segundos. Cada imagen se guarda en `assets/<id>-screen.webp`. Mientras se toca, se mueve el mouse o se arrastra el computador, el ciclo se pausa. El intervalo completo vuelve a contar al soltar o dejar de mover el mouse. El botón de pausa permite detenerlo hasta volver a pulsarlo. Las animaciones y el ciclo empiezan automáticamente. Con movimiento reducido, la entrada del equipo y los cambios de demo usan fundidos suaves.

Toca el cristal, pulsa Enter o selecciona el nombre para abrir la demo visible. Durante el saludo, el primer toque muestra la primera vista previa. Arrastrar solo gira el computador. Usa las flechas para rotar, Inicio para centrar y Espacio para avanzar. El render se detiene en reposo y cuando sale de la pantalla. Si no se puede iniciar WebGL 2, `fallback.js` proyecta las vistas previas sobre la ilustración del equipo. El monitor admite inclinación en lugar de giro completo y conserva los gestos, el carrusel y el acercamiento. Al pasar el puntero sobre el cristal o enfocar el monitor con el teclado, la pantalla se ilumina y muestra «Ver demos» durante el saludo o «Abrir demo» cuando hay un proyecto visible. En las pantallas táctiles el aviso aparece automáticamente. Se oculta mientras se arrastra el equipo y durante el viaje de cámara.

Al abrir un proyecto desde el monitor o una tarjeta web, `journey.js` coordina el acercamiento al cristal y la navegación en la misma pestaña. Atrás recupera el proyecto, la pausa y la posición de desplazamiento. El enlace superior «Volver al computador 3D» usa este mismo recorrido. Si el visitante abrió una demo directamente, el parámetro `volver` identifica la vista previa y se elimina de la URL al entrar. Escape cancela el viaje. El fundido usa View Transitions cuando está disponible. Un registro temporal en `sessionStorage` permite que `demos/comun.js` replique el último fotograma si el navegador omite esa transición. Sin acceso al almacenamiento se mantiene el viaje de cámara.

El módulo compilado está incluido para que Pages pueda servir el sitio directamente. Para recompilarlo después de modificar `src/`, ejecuta en la raíz

```sh
npm ci
npm run build
python -m http.server 5371 --bind 127.0.0.1
```

Abre [la versión local](http://127.0.0.1:5371/) y publica los cambios junto con `assets/monitor.js` y `demos/visor.js`.

## Recursos

Las fotografías y los modelos de pan se generaron para las demos. La torta, el labial, los muebles y el carnet se dibujan con código. Los proyectos de la pestaña Aplicaciones e IA son de [Cr1sDEV](https://github.com/Cr1sDEV). Las licencias de Three.js, DM Sans y Newsreader están en `assets/`. Las de Young Serif, Caprasimo, Gloock, Marcellus, Bricolage Grotesque y Archivo están en `demos/fuentes/OFL.txt`.
