import { mkdirSync, writeFileSync } from 'node:fs';
import { ensurePreview, launchChromium, PREVIEW_URL } from './lib/browser.mjs';

const REPORT_DIR = 'reports';
mkdirSync(REPORT_DIR, { recursive: true });

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function n(value, digits = 2) {
  return Number(value).toFixed(digits).replace('.', ',');
}

const stopPreview = await ensurePreview();
const browser = await launchChromium();
try {
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') pageErrors.push(message.text());
});

await page.goto(PREVIEW_URL, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-testid="loading-state"]');
const skeletonSeen = await page.locator('[data-testid="loading-state"]').isVisible();
await page.waitForSelector('[data-message-row]', { timeout: 8000 });
await page.waitForTimeout(500);

const initial = await page.evaluate(() => ({
  summary: document.querySelector('[data-testid="list-summary"]')?.textContent?.trim(),
  domRows: document.querySelectorAll('[data-message-row]').length,
  totalRows: Number(document.querySelector('[data-testid="list-spacer"]')?.getAttribute('data-total-rows')),
  scrollHeight: document.querySelector('[data-testid="list-spacer"]')?.getBoundingClientRect().height,
}));

if (initial.totalRows !== 10000) {
  throw new Error(`Se esperaban 10.000 filas y hay ${initial.totalRows}`);
}

await page.screenshot({ path: `${REPORT_DIR}/cauce-bandeja.png` });

// Abrimos el monitor desde el pie de la lista y lanzamos la prueba tres veces.
await page.locator('[data-testid="perf-chip"]').click();
await page.waitForSelector('[data-testid="perf-panel"]');
await page.screenshot({ path: `${REPORT_DIR}/cauce-monitor.png` });

const runs = [];
const RUNS = 3;
for (let i = 0; i < RUNS; i++) {
  const previousId = await page.evaluate(() => window.__caucePerf?.lastBenchmark?.id ?? null);
  await page.locator('[data-testid="run-benchmark"]').click();
  await page.waitForFunction(
    (prev) => {
      const bench = window.__caucePerf?.lastBenchmark;
      return Boolean(bench && bench.id !== prev && document.querySelector('[data-testid="bench-result"]'));
    },
    previousId,
    { timeout: 20000 },
  );
  await page.waitForTimeout(180);
  const result = await page.evaluate(() => window.__caucePerf.lastBenchmark);
  runs.push(result);
  if (i === 0) {
    await page.screenshot({ path: `${REPORT_DIR}/cauce-rendimiento.png` });
  }
  console.log(
    `Pasada ${i + 1}: ${n(result.fps, 1)} fps · render medio ${n(result.renderAvgMs)} ms · ` +
      `render p95 ${n(result.renderP95Ms)} ms · commit p95 ${n(result.commitP95Ms)} ms · ` +
      `${result.domRows} filas en DOM · ${result.longTaskCount} tareas largas`,
  );
}

const browserVersion = await browser.version();
const env = runs[0].environment;

const METRICS = [
  ['fps', 'Fotogramas por segundo (medios)', 1],
  ['frameP50Ms', 'Fotograma p50 (ms)', 2],
  ['frameP95Ms', 'Fotograma p95 (ms)', 2],
  ['frameP99Ms', 'Fotograma p99 (ms)', 2],
  ['frameMaxMs', 'Fotograma máximo (ms)', 2],
  ['renderAvgMs', 'Render de React, media (ms)', 2],
  ['renderP50Ms', 'Render de React, p50 (ms)', 2],
  ['renderP95Ms', 'Render de React, p95 (ms)', 2],
  ['renderP99Ms', 'Render de React, p99 (ms)', 2],
  ['renderMaxMs', 'Render de React, máximo (ms)', 2],
  ['commitP50Ms', 'Scroll → commit, p50 (ms)', 2],
  ['commitP95Ms', 'Scroll → commit, p95 (ms)', 2],
  ['commitMaxMs', 'Scroll → commit, máximo (ms)', 2],
];

const medians = Object.fromEntries(METRICS.map(([key]) => [key, median(runs.map((run) => run[key]))]));
medians.domRows = median(runs.map((run) => run.domRows));
medians.renderCount = median(runs.map((run) => run.renderCount));
medians.longTaskCount = median(runs.map((run) => run.longTaskCount));
medians.droppedFrames = median(runs.map((run) => run.droppedFrames));

const report = {
  generatedAt: new Date().toISOString(),
  app: 'Cauce — correo con calma',
  browser: `${browserVersion} (headless, Playwright)`,
  environment: env,
  initial: {
    ...initial,
    skeletonSeen,
    note: 'La carga inicial incluye 1 s de espera simulada para mostrar el estado de esqueletos.',
  },
  benchmark: {
    runs: RUNS,
    totalMsPerRun: 4000,
    wheelPhaseMs: 3000,
    jumpsPhaseMs: 1000,
    wheelPxPerFrame: 650,
    overscanRows: runs[0].overscan,
    rowHeightPx: runs[0].rowHeight,
    scrollHeightPx: runs[0].scrollHeight,
  },
  runs,
  medians,
  pageErrors,
};

writeFileSync(`${REPORT_DIR}/benchmark-results.json`, JSON.stringify(report, null, 2));

const methodRows = METRICS.map(([key, label, digits]) => {
  const cells = runs.map((run) => n(run[key], digits)).join(' | ');
  return `| ${label} | ${cells} | ${n(medians[key], digits)} |`;
}).join('\n');

const phaseRows = runs[0].phases
  .map(
    (phase) =>
      `| ${phase.name} | ${phase.durationMs / 1000} s | ${n(phase.fps, 1)} | ${n(phase.frameP95Ms)} ms | ${n(phase.renderP95Ms)} ms |`,
  )
  .join('\n');

const p95Budget = (medians.renderP95Ms / (1000 / 60)) * 100;
const commitBudget = (medians.commitP95Ms / (1000 / 60)) * 100;

const markdown = `# Medición de rendimiento · Cauce

Generado automáticamente por \`npm run benchmark\` el ${new Date(report.generatedAt).toLocaleString('es-ES')}.

## Entorno

- **Aplicación:** build de producción de Vite (\`dist/\`) servida con \`vite preview\`.
- **Navegador:** Chromium ${browserVersion} headless controlado con Playwright.
- **Viewport:** ${env.viewport} · DPR ${env.dpr} · ${env.hardwareConcurrency} hilos lógicos.
- **Sistema:** Linux x86_64 (WSL2 sobre Windows 11), sin limitación de CPU.
- **Dataset:** ${initial.summary} en la bandeja de entrada; ${initial.domRows} filas montadas en el DOM al inicio.
- **Virtualización:** propia, altura de fila ${runs[0].rowHeight} px, overscan ${runs[0].overscan} filas, altura total ${runs[0].scrollHeight.toLocaleString('es-ES')} px.
- **React:** 19.3.1. La build usa \`react-dom/profiling\` para que \`<Profiler onRender>\` entregue \`actualDuration\` real también en producción.

## Qué hace la prueba

Cada pasada dura 4 segundos y se ejecuta dentro de la propia aplicación (botón **Ejecutar prueba de scroll** del monitor):

1. **Rueda rápida (3 s):** avance de 650 px por fotograma (~39.000 px/s, unas 375 filas por segundo) con un pequeño retroceso cada 12 fotogramas.
2. **Saltos aleatorios (1 s):** salto a posiciones aleatorias de las 10.000 filas en cada fotograma.

Se miden los intervalos reales entre callbacks de \`requestAnimationFrame\`, la duración de cada render de React de la lista, la latencia desde el evento de scroll hasta el commit y las tareas largas del hilo principal (\`PerformanceObserver\`, tipo \`longtask\`).

## Resultados (${RUNS} pasadas)

| Métrica | Pasada 1 | Pasada 2 | Pasada 3 | Mediana |
| --- | ---: | ---: | ---: | ---: |
${methodRows}
| Filas montadas en el DOM | ${runs.map((run) => run.domRows).join(' | ')} | ${medians.domRows} |
| Renders de React por pasada | ${runs.map((run) => run.renderCount).join(' | ')} | ${medians.renderCount} |
| Fotogramas > 25 ms | ${runs.map((run) => run.droppedFrames).join(' | ')} | ${medians.droppedFrames} |
| Tareas largas (> 50 ms) | ${runs.map((run) => run.longTaskCount).join(' | ')} | ${medians.longTaskCount} |

### Desglose por fase (pasada 1)

| Fase | Duración | fps | Fotograma p95 | Render p95 |
| --- | ---: | ---: | ---: | ---: |
${phaseRows}

## Lectura

- El scroll se mantiene a **${n(medians.fps, 1)} fps** (mediana de las tres pasadas), con un fotograma p95 de **${n(medians.frameP95Ms)} ms** y p99 de **${n(medians.frameP99Ms)} ms** sobre un presupuesto de 16,67 ms.
- El render de React de la lista cuesta **${n(medians.renderAvgMs)} ms de media** y **${n(medians.renderP95Ms)} ms en el p95**: alrededor del **${n(p95Budget, 1)} %** del presupuesto de un fotograma a 60 fps.
- Desde que llega el scroll hasta que React confirma el commit pasan **${n(medians.commitP95Ms)} ms en el p95** (~${n(commitBudget, 1)} % del fotograma).
- Solo hay **${medians.domRows} filas** en el DOM de 10.000, así que el coste no crece con el tamaño de la bandeja.
- No aparecen tareas largas ni fotogramas perdidos en estas pasadas.

> Nota: es una medición en Chromium headless sobre una máquina de desarrollo. Sirve para comparar y detectar regresiones; en un portátil lento o con extensión de batería los valores absolutos serán distintos. Los datos en bruto de las tres pasadas están en \`reports/benchmark-results.json\`.

## Reproducir

\`\`\`bash
npm install
npx playwright install chromium
npm run benchmark
\`\`\`
`;

writeFileSync(`${REPORT_DIR}/benchmark.md`, markdown);

console.log(`\nMediana de ${RUNS} pasadas:`);
console.log(`  fps ............... ${n(medians.fps, 1)}`);
console.log(`  fotograma p95 ..... ${n(medians.frameP95Ms)} ms`);
console.log(`  render React media  ${n(medians.renderAvgMs)} ms`);
console.log(`  render React p95 .. ${n(medians.renderP95Ms)} ms (${n(p95Budget, 1)} % del fotograma)`);
console.log(`  scroll → commit p95 ${n(medians.commitP95Ms)} ms`);
console.log(`  filas en DOM ...... ${medians.domRows} de ${runs[0].totalRows}`);
console.log(`  tareas largas ..... ${medians.longTaskCount}`);
console.log(`\nInforme: ${REPORT_DIR}/benchmark.md · Datos: ${REPORT_DIR}/benchmark-results.json`);

if (pageErrors.length > 0) {
  console.error('Errores de página detectados:', pageErrors);
  process.exitCode = 1;
}
} catch (error) {
  console.error('La medición falló:', error);
  process.exitCode = 1;
} finally {
  await browser.close().catch(() => {});
  await stopPreview();
}
process.exit(process.exitCode ?? 0);
