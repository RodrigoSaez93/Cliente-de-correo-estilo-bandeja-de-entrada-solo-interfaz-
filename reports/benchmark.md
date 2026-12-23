# Medición de rendimiento · Cauce

Generado automáticamente por `npm run benchmark` el 21/12/2026, 23:33:37.

## Entorno

- **Aplicación:** build de producción de Vite (`dist/`) servida con `vite preview`.
- **Navegador:** Chromium 161.0.8219.4 headless controlado con Playwright.
- **Viewport:** 1440×900 · DPR 1 · 24 hilos lógicos.
- **Sistema:** Linux x86_64 (WSL2 sobre Windows 11), sin limitación de CPU.
- **Dataset:** 10.000 mensajes en la bandeja de entrada; 13 filas montadas en el DOM al inicio.
- **Virtualización:** propia, altura de fila 104 px, overscan 6 filas, altura total 1.040.000 px.
- **React:** 19.3.1. La build usa `react-dom/profiling` para que `<Profiler onRender>` entregue `actualDuration` real también en producción.

## Qué hace la prueba

Cada pasada dura 4 segundos y se ejecuta dentro de la propia aplicación (botón **Ejecutar prueba de scroll** del monitor):

1. **Rueda rápida (3 s):** avance de 650 px por fotograma (~39.000 px/s, unas 375 filas por segundo) con un pequeño retroceso cada 12 fotogramas.
2. **Saltos aleatorios (1 s):** salto a posiciones aleatorias de las 10.000 filas en cada fotograma.

Se miden los intervalos reales entre callbacks de `requestAnimationFrame`, la duración de cada render de React de la lista, la latencia desde el evento de scroll hasta el commit y las tareas largas del hilo principal (`PerformanceObserver`, tipo `longtask`).

## Resultados (3 pasadas)

| Métrica | Pasada 1 | Pasada 2 | Pasada 3 | Mediana |
| --- | ---: | ---: | ---: | ---: |
| Fotogramas por segundo (medios) | 60,0 | 60,0 | 60,0 | 60,0 |
| Fotograma p50 (ms) | 16,70 | 16,70 | 16,70 | 16,70 |
| Fotograma p95 (ms) | 16,70 | 16,80 | 16,70 | 16,70 |
| Fotograma p99 (ms) | 16,80 | 16,80 | 16,80 | 16,80 |
| Fotograma máximo (ms) | 16,80 | 16,80 | 16,80 | 16,80 |
| Render de React, media (ms) | 0,62 | 0,52 | 0,50 | 0,52 |
| Render de React, p50 (ms) | 0,60 | 0,50 | 0,50 | 0,50 |
| Render de React, p95 (ms) | 1,00 | 1,00 | 0,93 | 1,00 |
| Render de React, p99 (ms) | 1,30 | 1,20 | 1,20 | 1,20 |
| Render de React, máximo (ms) | 1,40 | 1,30 | 1,40 | 1,40 |
| Scroll → commit, p50 (ms) | 2,70 | 2,40 | 2,40 | 2,40 |
| Scroll → commit, p95 (ms) | 3,40 | 2,93 | 2,90 | 2,93 |
| Scroll → commit, máximo (ms) | 4,50 | 3,50 | 4,10 | 4,10 |
| Filas montadas en el DOM | 20 | 20 | 20 | 20 |
| Renders de React por pasada | 235 | 235 | 235 | 235 |
| Fotogramas > 25 ms | 0 | 0 | 0 | 0 |
| Tareas largas (> 50 ms) | 0 | 0 | 0 | 0 |

### Desglose por fase (pasada 1)

| Fase | Duración | fps | Fotograma p95 | Render p95 |
| --- | ---: | ---: | ---: | ---: |
| Rueda rápida | 3 s | 60,0 | 16,70 ms | 0,90 ms |
| Saltos aleatorios | 1 s | 60,0 | 16,70 ms | 1,30 ms |

## Lectura

- El scroll se mantiene a **60,0 fps** (mediana de las tres pasadas), con un fotograma p95 de **16,70 ms** y p99 de **16,80 ms** sobre un presupuesto de 16,67 ms.
- El render de React de la lista cuesta **0,52 ms de media** y **1,00 ms en el p95**: alrededor del **6,0 %** del presupuesto de un fotograma a 60 fps.
- Desde que llega el scroll hasta que React confirma el commit pasan **2,93 ms en el p95** (~17,6 % del fotograma).
- Solo hay **20 filas** en el DOM de 10.000, así que el coste no crece con el tamaño de la bandeja.
- No aparecen tareas largas ni fotogramas perdidos en estas pasadas.

> Nota: es una medición en Chromium headless sobre una máquina de desarrollo. Sirve para comparar y detectar regresiones; en un portátil lento o con extensión de batería los valores absolutos serán distintos. Los datos en bruto de las tres pasadas están en `reports/benchmark-results.json`.

## Reproducir

```bash
npm install
npx playwright install chromium
npm run benchmark
```
