# Cauce · correo con calma

Cliente de correo de escritorio con datos falsos, construido desde cero con React 19, Vite y CSS propio. La bandeja de entrada tiene **10.000 mensajes**, la lista está **virtualizada a mano** (sin librerías) y todo se puede manejar con el teclado.

![Cauce · bandeja de entrada](reports/capturas/02-bandeja.png)

## Puesta en marcha

Requisitos: Node 22+ y, solo para las pruebas automatizadas, Chromium de Playwright.

```bash
npm install
npm run dev          # http://localhost:5173
```

Para probar la build de producción:

```bash
npm run build
npm run preview      # http://localhost:4173
```

No hay peticiones a servicios externos: los datos, las fuentes y las ilustraciones se generan o empaquetan en local.

## Lo que hay dentro

- **10.000 mensajes** generados de forma determinista en la bandeja de entrada (más enviados, borradores, archivados y spam: 10.199 en total). Los diez primeros están redactados a mano; el resto sale de plantillas por categoría, con remitentes, asuntos, etiquetas, adjuntos y horas realistas.
- **Lista virtualizada propia** con altura de fila fija (104 px), overscan de 6 filas, filas memorizadas y posicionamiento absoluto con `translate3d`. Solo se actualiza el estado cuando cambia el rango visible. En pantalla hay 13–20 filas de 10.000.
- **Teclado completo:** `J`/`K` (o flechas) mueven el foco, `Enter` abre y marca leído, `E` archiva, `/` busca, `Esc` cierra o limpia, `?` muestra todos los atajos.
- **Selección múltiple con Shift:** `Shift` + clic, `Shift` + `J`/`K`, `X` para alternar el enfocado y `Ctrl`/`Cmd` + `A` para seleccionar todos los visibles (10.000 sin montar 10.000 nodos).
- **Acciones en lote** en una barra que sustituye a los filtros: archivar, eliminar, marcar leído/no leído y destacar. También en el panel de selección del lector.
- **Deshacer con temporizador de 8 s:** toast con cuenta atrás, barra de progreso y atajo `Z`/`Ctrl+Z`. Restaura carpeta, lectura, estrella, foco, selección y ancla.
- **Estados diseñados:** esqueletos de carga con *shimmer* coordinado, estado de error con ilustración propia y detalles técnicos desplegables, y estados vacíos distintos para papelera, filtros, búsqueda, etiquetas y carpetas.
- **Lector de tres columnas** con búsqueda por remitente/asunto/etiqueta (insensible a acentos), etiquetas, adjuntos simulados, respuestas, reenvío y redacción con envío a Enviados.
- **Monitor de rendimiento integrado** en el pie de la lista: fps en vivo y prueba de scroll rápido de 4 segundos con informe dentro de la propia interfaz.
- **Responsive:** tres columnas en escritorio, barra lateral estrecha de 78 px en tablet y menú fuera de lienzo + lector a pantalla completa en móvil.

### Capturas

| Carga (esqueletos) | Selección múltiple |
| --- | --- |
| ![Carga](reports/capturas/01-carga.png) | ![Selección](reports/capturas/03-seleccion.png) |

| Deshacer con temporizador | Error de conexión |
| --- | --- |
| ![Deshacer](reports/capturas/04-deshacer.png) | ![Error](reports/capturas/07-error.png) |

| Búsqueda sin resultados | Papelera vacía |
| --- | --- |
| ![Búsqueda vacía](reports/capturas/05-vacio-busqueda.png) | ![Papelera](reports/capturas/06-vacio-papelera.png) |

| Móvil | Lector móvil |
| --- | --- |
| <img src="reports/capturas/09-movil-lista.png" width="320" alt="Lista en móvil" /> | <img src="reports/capturas/10-movil-lector.png" width="320" alt="Lector en móvil" /> |

## Rendimiento del scroll

La aplicación incluye su propio medidor. El botón **`60 fps`** del pie de la lista abre el monitor; **Ejecutar prueba de scroll** recorre la bandeja durante 4 segundos (3 s de rueda rápida a 650 px por fotograma + 1 s de saltos aleatorios por las 10.000 filas) y muestra los resultados.

Última ejecución reproducible con `npm run benchmark` (3 pasadas, Chromium 161 headless, viewport 1440×900, build de producción, 24 hilos lógicos):

| Métrica | Pasada 1 | Pasada 2 | Pasada 3 | Mediana |
| --- | ---: | ---: | ---: | ---: |
| Fotogramas por segundo (medios) | 60,0 | 60,0 | 60,0 | **60,0 fps** |
| Fotograma p95 | 16,70 ms | 16,80 ms | 16,70 ms | **16,70 ms** |
| Fotograma p99 | 16,80 ms | 16,80 ms | 16,80 ms | **16,80 ms** |
| Render de React · media | 0,62 ms | 0,52 ms | 0,50 ms | **0,52 ms** |
| Render de React · p95 | 1,00 ms | 1,00 ms | 0,93 ms | **1,00 ms** |
| Render de React · p99 | 1,30 ms | 1,20 ms | 1,20 ms | **1,20 ms** |
| Render de React · máximo | 1,40 ms | 1,30 ms | 1,40 ms | **1,40 ms** |
| Scroll → commit · p95 | 3,40 ms | 2,93 ms | 2,90 ms | **2,93 ms** |
| Filas montadas en el DOM | 20 | 20 | 20 | **20 de 10.000** |
| Renders de React por pasada | 235 | 235 | 235 | **235** |
| Fotogramas > 25 ms | 0 | 0 | 0 | **0** |
| Tareas largas (> 50 ms) | 0 | 0 | 0 | **0** |

**En resumen:** 60,0 fps mantenidos, 0,52 ms de render medio y 1,00 ms en el p95 (el 6,0 % del presupuesto de 16,67 ms de un fotograma a 60 Hz), 2,93 ms desde el scroll hasta el commit y solo 20 filas en el DOM.

![Monitor de rendimiento](reports/cauce-rendimiento.png)

### Cómo se mide

- **Fotogramas:** intervalos reales entre callbacks de `requestAnimationFrame` durante los 4 s de prueba.
- **Render de React:** `actualDuration` que entrega `<Profiler onRender>` para el subárbol de la lista. La build de producción usa el alias `react-dom/profiling` porque React elimina esa llamada en la build normal; así el monitor mide igual en desarrollo y en producción (con el pequeño sobrecoste del modo profiling, nunca menor que el rendimiento real).
- **Scroll → commit:** tiempo desde que el manejador de scroll detecta un cambio de rango hasta que React termina el render y llama al Profiler.
- **Tareas largas:** `PerformanceObserver` de tipo `longtask`.
- **Por qué 235 renders y no 239 fotogramas:** algunos saltos caen dentro del rango ya montado (zona de overscan) o no cambian los índices extremos; en esos fotogramas no se llama a `setState` ni se re-renderiza nada.

El informe completo, con desglose por fase y datos en bruto, está en [`reports/benchmark.md`](reports/benchmark.md) y [`reports/benchmark-results.json`](reports/benchmark-results.json).

> Es una medición en Chromium headless sobre una máquina de desarrollo. Sirve para comparar y detectar regresiones; en un portátil lento o con el modo de ahorro de energía los valores absolutos cambiarán.

### Anatomía de la virtualización

`src/components/VirtualMessageList.tsx` implementa el virtualizador sin dependencias:

1. Un contenedor con `overflow-y: auto` y un espaciador interior de `n × 104 px` (1.040.000 px para 10.000 filas).
2. En cada evento `scroll` (pasivo) se calcula el rango:
   `inicio = max(0, floor(scrollTop / 104) − 6)` y `fin = min(total, ceil((scrollTop + altoVisible) / 104) + 6)`.
3. Solo si `inicio` o `fin` cambian se llama a `setRange`; dentro de la zona de overscan no hay ningún render.
4. Las filas son componentes `React.memo` posicionados con `transform: translate3d(0, índice × 104 px, 0)`. El estado de scroll vive dentro de la lista, así que la cabecera, el lector y la barra lateral no se re-renderizan al hacer scroll.
5. `J`/`K`, `Enter`, `Shift+J` y las acciones en lote usan `scrollToIndex`, `scrollToTop` y el índice real de la lista filtrada.
6. `ResizeObserver` recalcula el rango cuando cambia el tamaño del panel; al cambiar filtros, carpeta o búsqueda se vuelve arriba y se recoloca el foco.

## Teclado

| Tecla | Acción |
| --- | --- |
| `J` / `↓` | Siguiente mensaje (mueve el foco, no abre el lector) |
| `K` / `↑` | Mensaje anterior |
| `Enter` | Abrir el mensaje enfocado y marcarlo como leído |
| `/` | Enfocar la búsqueda de la carpeta o etiqueta actual |
| `Esc` | Cerrar lector, selección, búsqueda o panel; si hay un modal, lo cierra |
| `E` | Archivar la selección o el mensaje enfocado |
| `#` | Mover a la papelera |
| `R` / `U` | Marcar como leído / no leído |
| `S` | Destacar o quitar estrella |
| `X` | Seleccionar o deseleccionar el mensaje enfocado |
| `Shift` + `J`/`K` | Ampliar la selección desde el ancla |
| `Shift` + clic | Seleccionar un rango con el ratón |
| `Ctrl`/`Cmd` + `A` | Seleccionar todos los mensajes visibles |
| `Z` / `Ctrl`/`Cmd` + `Z` | Deshacer la última acción mientras el toast siga visible |
| `C` | Redactar un mensaje nuevo |
| `?` | Abrir la ayuda de atajos |
| `Ctrl`/`Cmd` + `Enter` | Enviar desde el modal de redacción |

Los atajos de una letra no se disparan mientras se escribe en un campo. `Enter` respeta el botón que tenga el foco (filtros, barra de herramientas, etc.).

## Estados de la interfaz

Se pueden probar sin tocar código desde el menú de la cuenta (esquina inferior izquierda, **Demo · probar estados**) o con la URL:

- **Carga:** aparece 1 s al entrar y siempre que pulses el botón de recargar de la cabecera o **Ver carga (esqueletos)**. Ocho filas de esqueleto sincronizadas, cabecera, contadores laterales y lector completo con *shimmer*; texto accesible `aria-busy` y «Cargando tu bandeja de entrada…».
- **Error:** **Simular error de conexión** o `/?estado=error`. Ilustración de sobre con la señal cortada, título, copy tranquilizador, botón **Reintentar** (vuelve a la carga y luego a la bandeja) y **Ver detalles técnicos** desplegable con código `ERR_MAIL_SYNC_503`, servicio, momento y reintento.
- **Vacío de carpeta:** **Papelera** (vacía al arrancar), **Archivados** si lo vacías, **Destacados** sin estrellas, etc. Cada uno tiene ilustración y copy propios; la papelera usa un avión de papel que se aleja.
- **Vacío de filtro:** por ejemplo **Spam → Destacados**. Explica por qué no hay resultados y ofrece quitar el filtro.
- **Vacío de búsqueda:** busca `zzzz`. Incluye el término entre comillas, sugerencias clicables (*Marina*, *factura*, *diseño*, *viaje*, *hola*) y botón para limpiar.
- **Lector vacío:** cierra el lector con `Esc` o la `×`; muestra una carta abierta y los atajos esenciales.

## Verificación

```bash
npx playwright install chromium   # una sola vez
npm run verify                    # 8 grupos de pruebas end-to-end
npm run benchmark                 # 3 pasadas de medición + informe
```

`npm run verify` construye la app, arranca `vite preview` si hace falta y comprueba con Playwright:

1. Esqueleto de carga → 10.000 mensajes reales y contadores.
2. Virtualización: saltos a 500.000 px, al final y a posiciones aleatorias; nunca más de 24 filas en el DOM y siempre la fila 10.000 visible al final.
3. Teclado: `j`/`k`, `Enter` (abre y marca leído), `/`, `Esc` y `?`.
4. Archivar con `E`, toast con cuenta atrás, deshacer con clic, expiración real a los 8 s y `Ctrl+Z` sin toast.
5. `Shift` + clic, `Shift+J`, `Ctrl+A`, archivo en lote, deshacer que restaura selección y foco, `R`, `S` y `Z`.
6. Estados vacíos de papelera, filtro y búsqueda; sugerencias y limpieza.
7. Estados de carga y error desde el menú, reintento y deep-link `/?estado=error`.
8. Redactar: validación, envío con `Ctrl+Enter`, alta en Enviados, lector y respuesta.

Resultado de la última ejecución: **8/8 grupos superados, sin errores de consola**.

## Datos falsos

- Semilla determinista (`mulberry32`), sin aleatoriedad en tiempo de ejecución: cada carga genera exactamente el mismo buzón.
- **Bandeja de entrada:** 10.000 mensajes. **Enviados:** 128. **Borradores:** 5. **Archivados:** 42. **Spam:** 24. **Papelera:** 0. Total: 10.199.
- 10 mensajes destacados escritos a mano (Marina Ortiz, Banco Aurora, Lucía Belmonte, Clara Benavides, Nodo Studio, Travesía, La Hoja Semanal, Cauce Seguridad, Tomás Iglesias y Marta Quiroga) y el resto generado con 7 categorías, 30 remitentes y plantillas de cuerpo, asunto y adjuntos.
- Cada mensaje lleva remitente, avatar con tono estable, asunto, extracto, párrafos, fecha, etiquetas, estrella, lectura y adjuntos opcionales. Las fechas se calculan respecto al momento de carga.

## Estructura

```text
src/
  App.tsx                     estado, vistas, acciones, deshacer, teclado, benchmark
  components/
    Sidebar.tsx               navegación, contadores, almacenamiento, menú de cuenta/demo
    ListHeader.tsx            título, búsqueda, filtros, barra de selección
    VirtualMessageList.tsx    virtualizador propio, fila memoizada, pie con fps
    ReaderPane.tsx            lector, adjuntos, acciones, resumen de selección
    States.tsx                esqueletos, error, vacíos e ilustraciones SVG
    Overlays.tsx              toast con temporizador, monitor, atajos y redacción
  data/mailbox.ts             generador determinista de los 10.199 mensajes
  perf/perf.ts                muestras de Profiler/scroll/longtask y prueba de 4 s
  utils/format.ts             fechas, números y destinatarios en español
  styles.css                  sistema visual, animaciones y responsive
scripts/
  benchmark.mjs               mide 3 pasadas y escribe reports/
  verify.mjs                  pruebas end-to-end con Playwright
  lib/browser.mjs             arranque de preview y Chromium
reports/                      informe, JSON, capturas
```

## Notas de diseño

- **Cauce** parte de un papel cálido y tinta pino, con terracota reservado para lo accionable y lo no leído. La barra lateral es pino profundo; el lector, papel casi blanco.
- Tipografías empaquetadas: *Instrument Serif* para titulares y asuntos, *Instrument Sans* para interfaz y cuerpo, *JetBrains Mono* para horas, contadores y métricas.
- Iconografía de Lucide; las ilustraciones de estados vacíos y error son SVG propios.
- Se respeta `prefers-reduced-motion` y se mantienen etiquetas ARIA en listas, botones, modales, estados de carga y toasts.
