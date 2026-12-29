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

El modelo se genera con Three.js en `src/monitor.js` y el paisaje en píxeles en `src/desktop.js`. Arrastra para girar. Usa las flechas para rotar, Inicio para centrar y Enter para cambiar la pantalla. Al pulsar el nombre del proyecto se abre la demo. El render se detiene en reposo y cuando sale de la pantalla. Sin WebGL se usa una imagen del modelo y se mantiene el enlace a la galería.

El módulo compilado está incluido para que Pages pueda servir el sitio directamente. Para recompilarlo después de modificar `src/`, ejecuta en la raíz

```sh
npm ci
npm run build
python -m http.server 5371 --bind 127.0.0.1
```

Abre [la versión local](http://127.0.0.1:5371/) y publica los cambios junto con `assets/monitor.js`.

## Recursos

Las muestras y capturas proceden de [Demos Web](https://github.com/Cr1sDEV/Demos-Web) y los proyectos de [Cr1sDEV](https://github.com/Cr1sDEV). Los sitios de ejemplo se identifican como demos. Las licencias de Three.js, DM Sans y Newsreader están en `assets/`.
