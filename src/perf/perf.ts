/**
 * Monitor de rendimiento de Cauce.
 *
 * Recoge tres cosas mientras el usuario (o la prueba automática) hace scroll:
 *  1. Duración real de cada render de React dentro del <Profiler id="message-list">.
 *  2. Latencia entre el evento de scroll y el final del commit de React.
 *  3. Tareas largas del hilo principal (PerformanceObserver «longtask»).
 *
 * No depende de librerías y queda expuesto en `window.__caucePerf` para que
 * la auditoría externa (scripts/benchmark.mjs) pueda leer y reiniciar datos.
 */

export interface RenderSample {
  t: number;
  d: number;
}

export interface UpdateSample {
  t: number;
  d: number;
}

export interface LongTaskSample {
  t: number;
  d: number;
}

export interface PhaseSummary {
  name: string;
  durationMs: number;
  frames: number;
  fps: number;
  frameP95Ms: number;
  renderP95Ms: number;
}

export interface BenchmarkResult {
  id: string;
  timestamp: string;
  durationMs: number;
  totalRows: number;
  domRows: number;
  overscan: number;
  rowHeight: number;
  scrollHeight: number;
  frames: number;
  fps: number;
  frameAvgMs: number;
  frameP50Ms: number;
  frameP95Ms: number;
  frameP99Ms: number;
  frameMaxMs: number;
  droppedFrames: number;
  longFrames: number;
  renderCount: number;
  renderAvgMs: number;
  renderP50Ms: number;
  renderP95Ms: number;
  renderP99Ms: number;
  renderMaxMs: number;
  commitP50Ms: number;
  commitP95Ms: number;
  commitMaxMs: number;
  longTaskCount: number;
  longTaskMs: number;
  phases: PhaseSummary[];
  environment: {
    userAgent: string;
    viewport: string;
    dpr: number;
    hardwareConcurrency: number;
  };
}

export interface PerfStats {
  renderCount: number;
  renderAvgMs: number;
  renderP50Ms: number;
  renderP95Ms: number;
  renderP99Ms: number;
  renderMaxMs: number;
  commitCount: number;
  commitP50Ms: number;
  commitP95Ms: number;
  commitMaxMs: number;
  longTaskCount: number;
  longTaskMs: number;
}

const MAX_SAMPLES = 6000;

function round(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

class PerfMonitor {
  renders: RenderSample[] = [];
  commits: UpdateSample[] = [];
  longTasks: LongTaskSample[] = [];
  lastBenchmark: BenchmarkResult | null = null;
  /** Última ráfaga de métricas en vivo para el pie de la lista. */
  lastScrollFps: number | null = null;

  private pendingScrollStart: number | null = null;
  private observer: PerformanceObserver | null = null;

  init(): void {
    if (this.observer || typeof PerformanceObserver === 'undefined') return;
    try {
      this.observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.pushCapped(this.longTasks, { t: entry.startTime, d: entry.duration });
        }
      });
      this.observer.observe({ type: 'longtask', buffered: true });
    } catch {
      // Navegadores sin soporte para «longtask»: el resto de métricas sigue funcionando.
      this.observer = null;
    }
  }

  reset(): void {
    this.renders = [];
    this.commits = [];
    this.longTasks = [];
    this.pendingScrollStart = null;
  }

  /** Llamado por el <Profiler> en cada commit del árbol de la lista. */
  recordRender(actualDuration: number): void {
    const now = performance.now();
    this.pushCapped(this.renders, { t: now, d: actualDuration });
    if (this.pendingScrollStart !== null) {
      this.pushCapped(this.commits, { t: now, d: now - this.pendingScrollStart });
      this.pendingScrollStart = null;
    }
  }

  /**
   * Llamado justo antes de programar el cambio de rango provocado por un
   * evento de scroll. El siguiente commit cierra la medición de latencia.
   */
  noteScrollCommit(): void {
    this.pendingScrollStart = performance.now();
  }

  pendingScroll(): number | null {
    return this.pendingScrollStart;
  }

  /** Si un commit no llegó a producirse, evita arrastrar una marca vieja. */
  clearPendingScroll(): void {
    this.pendingScrollStart = null;
  }

  private pushCapped<T>(arr: T[], value: T): void {
    arr.push(value);
    if (arr.length > MAX_SAMPLES) arr.splice(0, arr.length - MAX_SAMPLES);
  }

  statsSince(since: number, until = performance.now()): PerfStats {
    const renders = this.renders.filter((r) => r.t >= since && r.t <= until).map((r) => r.d);
    const commits = this.commits.filter((c) => c.t >= since && c.t <= until).map((c) => c.d);
    const tasks = this.longTasks.filter((l) => l.t >= since && l.t <= until);
    const sortedRenders = [...renders].sort((a, b) => a - b);
    const sortedCommits = [...commits].sort((a, b) => a - b);
    return {
      renderCount: renders.length,
      renderAvgMs: round(average(renders)),
      renderP50Ms: round(percentile(sortedRenders, 0.5)),
      renderP95Ms: round(percentile(sortedRenders, 0.95)),
      renderP99Ms: round(percentile(sortedRenders, 0.99)),
      renderMaxMs: round(sortedRenders[sortedRenders.length - 1] ?? 0),
      commitCount: commits.length,
      commitP50Ms: round(percentile(sortedCommits, 0.5)),
      commitP95Ms: round(percentile(sortedCommits, 0.95)),
      commitMaxMs: round(sortedCommits[sortedCommits.length - 1] ?? 0),
      longTaskCount: tasks.length,
      longTaskMs: round(tasks.reduce((sum, t) => sum + t.d, 0)),
    };
  }
}

export const perf = new PerfMonitor();

declare global {
  interface Window {
    __caucePerf?: PerfMonitor & {
      quickStats: () => PerfStats;
    };
  }
}

if (typeof window !== 'undefined') {
  window.__caucePerf = Object.assign(perf, {
    quickStats: () => perf.statsSince(0),
  });
}

/* ------------------------------------------------------------------ */
/*  Prueba de scroll rápido (rueda rápida + saltos aleatorios)         */
/* ------------------------------------------------------------------ */

export const BENCHMARK_WHEEL_MS = 3000;
export const BENCHMARK_JUMPS_MS = 1000;
export const BENCHMARK_TOTAL_MS = BENCHMARK_WHEEL_MS + BENCHMARK_JUMPS_MS;

interface BenchmarkOptions {
  totalRows: number;
  overscan: number;
  rowHeight: number;
}

function nextFrame(): Promise<number> {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function summarizeFrames(deltas: number[], durationMs: number): {
  frames: number;
  fps: number;
  avg: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
} {
  const sorted = [...deltas].sort((a, b) => a - b);
  const avg = average(deltas);
  return {
    frames: deltas.length,
    fps: round(avg > 0 ? 1000 / avg : 0, 1),
    avg: round(avg, 2),
    p50: round(percentile(sorted, 0.5), 2),
    p95: round(percentile(sorted, 0.95), 2),
    p99: round(percentile(sorted, 0.99), 2),
    max: round(sorted[sorted.length - 1] ?? 0, 2),
  };
}

/**
 * Ejecuta una prueba reproducible sobre un elemento con scroll:
 *  - 0–3 s: «rueda rápida», 650 px por fotograma (~39.000 px/s).
 *  - 3–4 s: saltos aleatorios por todo el recorrido de 10.000 filas.
 *
 * Mide los intervalos reales entre callbacks de requestAnimationFrame y los
 * combina con las métricas del Profiler de React y de longtask.
 */
export async function runScrollBenchmark(
  scrollEl: HTMLElement,
  options: BenchmarkOptions,
  onPhase?: (phase: 'wheel' | 'jumps') => void,
): Promise<BenchmarkResult> {
  const { totalRows, overscan, rowHeight } = options;
  const maxScroll = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);

  scrollEl.scrollTop = 0;
  await nextFrame();
  await nextFrame();

  perf.reset();
  const startPerf = performance.now();
  const frameTimes: number[] = [];
  const wheelDeltas: number[] = [];
  const jumpDeltas: number[] = [];
  const wheelStart = startPerf;
  let wheelEnd = startPerf;
  let jumpsStart = startPerf;

  let seed = 0x9e3779b9;
  const rand = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) % 100000) / 100000;
  };

  await new Promise<void>((resolve) => {
    let phase: 'wheel' | 'jumps' = 'wheel';
    let lastFrameTs = 0;

    const step = (ts: number) => {
      const elapsed = ts - startPerf;
      if (elapsed >= BENCHMARK_TOTAL_MS) {
        resolve();
        return;
      }

      frameTimes.push(ts);
      if (lastFrameTs > 0) {
        if (phase === 'wheel') wheelDeltas.push(ts - lastFrameTs);
        else jumpDeltas.push(ts - lastFrameTs);
      }
      lastFrameTs = ts;

      if (phase === 'wheel' && elapsed >= BENCHMARK_WHEEL_MS) {
        phase = 'jumps';
        wheelEnd = ts;
        jumpsStart = ts;
        onPhase?.('jumps');
      }

      if (phase === 'wheel') {
        // Rueda rápida: avance constante y generoso, con un pequeño retroceso
        // cada 12 fotogramas para forzar cambios de rango en ambos sentidos.
        const cycle = frameTimes.length % 12;
        const delta = cycle === 0 ? -740 : 650;
        scrollEl.scrollTop = Math.min(maxScroll, Math.max(0, scrollEl.scrollTop + delta));
      } else {
        // Saltos aleatorios por todo el recorrido de la lista.
        const jump = rand() < 0.5 ? 0 : 1;
        scrollEl.scrollTop = Math.min(maxScroll, Math.max(0, jump * maxScroll + (rand() - 0.5) * 1800));
      }

      requestAnimationFrame(step);
    };

    onPhase?.('wheel');
    requestAnimationFrame(step);
  });

  const endPerf = performance.now();
  // Dejamos que React confirme el último commit y lleguen las entradas longtask.
  await new Promise((r) => setTimeout(r, 220));
  const settledAt = performance.now();

  const deltas: number[] = [];
  for (let i = 1; i < frameTimes.length; i++) deltas.push(frameTimes[i] - frameTimes[i - 1]);

  const frameSummary = summarizeFrames(deltas, BENCHMARK_TOTAL_MS);
  const stats = perf.statsSince(startPerf, settledAt);
  const wheelStats = perf.statsSince(wheelStart, wheelEnd);
  const jumpStats = perf.statsSince(jumpsStart, endPerf + 1);
  const wheelFramesSummary = summarizeFrames(wheelDeltas, BENCHMARK_WHEEL_MS);
  const jumpFramesSummary = summarizeFrames(jumpDeltas, BENCHMARK_JUMPS_MS);

  const domRows = scrollEl.querySelectorAll('[data-message-row]').length;
  const droppedFrames = deltas.filter((d) => d > 25).length;
  const longFrames = deltas.filter((d) => d > 33.4).length;

  const result: BenchmarkResult = {
    id: `bench-${Date.now()}`,
    timestamp: new Date().toISOString(),
    durationMs: round(endPerf - startPerf, 1),
    totalRows,
    domRows,
    overscan,
    rowHeight,
    scrollHeight: scrollEl.scrollHeight,
    frames: frameSummary.frames,
    fps: frameSummary.fps,
    frameAvgMs: frameSummary.avg,
    frameP50Ms: frameSummary.p50,
    frameP95Ms: frameSummary.p95,
    frameP99Ms: frameSummary.p99,
    frameMaxMs: frameSummary.max,
    droppedFrames,
    longFrames,
    renderCount: stats.renderCount,
    renderAvgMs: stats.renderAvgMs,
    renderP50Ms: stats.renderP50Ms,
    renderP95Ms: stats.renderP95Ms,
    renderP99Ms: stats.renderP99Ms,
    renderMaxMs: stats.renderMaxMs,
    commitP50Ms: stats.commitP50Ms,
    commitP95Ms: stats.commitP95Ms,
    commitMaxMs: stats.commitMaxMs,
    longTaskCount: stats.longTaskCount,
    longTaskMs: stats.longTaskMs,
    phases: [
      {
        name: 'Rueda rápida',
        durationMs: BENCHMARK_WHEEL_MS,
        frames: wheelFramesSummary.frames,
        fps: wheelFramesSummary.fps,
        frameP95Ms: wheelFramesSummary.p95,
        renderP95Ms: wheelStats.renderP95Ms,
      },
      {
        name: 'Saltos aleatorios',
        durationMs: BENCHMARK_JUMPS_MS,
        frames: jumpFramesSummary.frames,
        fps: jumpFramesSummary.fps,
        frameP95Ms: jumpFramesSummary.p95,
        renderP95Ms: jumpStats.renderP95Ms,
      },
    ],
    environment: {
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      dpr: window.devicePixelRatio,
      hardwareConcurrency: navigator.hardwareConcurrency,
    },
  };

  perf.lastBenchmark = result;
  return result;
}
