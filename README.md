# Cr1sDEV · Servicios

[Web de servicios de Cristóbal Soto](https://cr1sdev.github.io/my-services/) · [Cotizador](https://cr1sdev.github.io/my-services/#cotizar)

Sitio estático en español publicado desde la raíz de la rama `main` en GitHub Pages.

## Solicitudes de cotización

El formulario permite definir el tipo de proyecto, las funciones, el presupuesto disponible en pesos chilenos, la fecha deseada y datos opcionales del negocio. El resumen se arma en el navegador. Los rangos indican el presupuesto del cliente. Cristóbal confirma los precios y plazos tras revisar cada caso.

El visitante puede copiar la solicitud, imprimirla, guardarla como PDF desde el diálogo de impresión o abrir un borrador en WhatsApp o correo. Debe confirmar el envío en la aplicación elegida. El sitio no tiene base de datos ni envía formularios a un servidor.

- Los servicios y las preguntas frecuentes se editan en `index.html`.
- Las opciones del cotizador y los mensajes están en `quote.js`. Al cambiar el teléfono o correo, actualiza también los enlaces de `index.html` y el pie de impresión en `styles.css`.
- Las fichas de proyectos y los enlaces del monitor se editan en `main.js`.

## Computador interactivo

El modelo se genera con Three.js en `src/monitor.js` y el paisaje en píxeles en `src/desktop.js`. Después del saludo, la pantalla recorre las nueve vistas previas de `screens` en `main.js` cada seis segundos. Cada imagen se guarda en `assets/<id>-screen.webp`. Mientras se toca, se mueve el mouse o se arrastra el computador, el ciclo se pausa. El intervalo completo vuelve a contar al soltar o dejar de mover el mouse. El botón de pausa permite detenerlo hasta volver a pulsarlo. Las animaciones y el ciclo empiezan automáticamente. Con movimiento reducido, la entrada del equipo y los cambios de demo usan fundidos suaves.

Toca el cristal, pulsa Enter o selecciona el nombre para abrir la demo visible. Durante el saludo, el primer toque muestra la primera vista previa. Arrastrar solo gira el computador. Usa las flechas para rotar, Inicio para centrar y Espacio para avanzar. El render se detiene en reposo y cuando sale de la pantalla. Si no se puede iniciar WebGL 2, `fallback.js` proyecta las vistas previas sobre la ilustración del equipo. El monitor admite inclinación en lugar de giro completo y conserva los gestos, el carrusel y el acercamiento. Al pasar el puntero sobre el cristal o enfocar el monitor con el teclado, la pantalla se ilumina y muestra «Ver demos» durante el saludo o «Abrir demo» cuando hay un proyecto visible. En las pantallas táctiles el aviso aparece automáticamente. Se oculta mientras se arrastra el equipo y durante el viaje de cámara.

Al abrir un proyecto desde el monitor o una tarjeta web, `journey.js` coordina el acercamiento al cristal y la navegación en la misma pestaña. Atrás recupera el proyecto, la pausa y la posición de desplazamiento. El enlace flotante «Volver al computador 3D» usa este mismo recorrido. Si el visitante abrió una demo directamente, el parámetro `volver` identifica la vista previa y se elimina de la URL al entrar. Escape cancela el viaje. El fundido usa View Transitions cuando está disponible. En el mismo origen, un registro temporal en `sessionStorage` permite que `Demos-Web/entrada.js` replique el último fotograma si el navegador omite esa transición. Sin acceso al almacenamiento se mantiene el viaje de cámara.

El módulo compilado está incluido para que Pages pueda servir el sitio directamente. Para recompilarlo después de modificar `src/`, ejecuta en la raíz

```sh
npm ci
npm run build
python -m http.server 5371 --bind 127.0.0.1
```

Abre [la versión local](http://127.0.0.1:5371/) y publica los cambios junto con `assets/monitor.js`.

## Recursos

Las muestras y capturas proceden de [Demos Web](https://github.com/Cr1sDEV/Demos-Web) y los proyectos de [Cr1sDEV](https://github.com/Cr1sDEV). Los sitios de ejemplo se identifican como demos. Las licencias de Three.js, DM Sans y Newsreader están en `assets/`.
