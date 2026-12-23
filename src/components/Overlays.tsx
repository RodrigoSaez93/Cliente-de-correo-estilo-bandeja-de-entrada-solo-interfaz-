import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Archive,
  CircleAlert,
  Gauge,
  Info,
  Mail,
  MailOpen,
  SendHorizontal,
  Star,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type { BenchmarkResult } from '../perf/perf';
import { BENCHMARK_TOTAL_MS, BENCHMARK_WHEEL_MS } from '../perf/perf';
import { formatDecimal, formatNumber } from '../utils/format';

/* ------------------------------------------------------------------ */
/*  Toast con deshacer y cuenta atrás                                  */
/* ------------------------------------------------------------------ */

export type ToastIcon = 'archive' | 'trash' | 'read' | 'unread' | 'star' | 'unstar' | 'info' | 'send';

export interface ToastState {
  id: number;
  message: string;
  icon: ToastIcon;
  duration: number;
  undo?: () => void;
}

const TOAST_ICONS: Record<ToastIcon, typeof Archive> = {
  archive: Archive,
  trash: Trash2,
  read: MailOpen,
  unread: Mail,
  star: Star,
  unstar: Star,
  info: Info,
  send: SendHorizontal,
};

export function UndoToast({
  toast,
  onUndo,
  onExpire,
}: {
  toast: ToastState;
  onUndo: (toast: ToastState) => void;
  onExpire: (id: number) => void;
}) {
  const [remaining, setRemaining] = useState(toast.duration);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    const startedAt = performance.now();
    setRemaining(toast.duration);

    const timer = window.setInterval(() => {
      const next = Math.max(0, toast.duration - (performance.now() - startedAt));
      setRemaining(next);
      if (next <= 0) {
        window.clearInterval(timer);
        onExpireRef.current(toast.id);
      }
    }, 64);

    return () => window.clearInterval(timer);
  }, [toast.id, toast.duration]);

  const Icon = TOAST_ICONS[toast.icon];
  const seconds = Math.max(0, Math.ceil(remaining / 1000));
  const progress = Math.max(0, Math.min(100, (remaining / toast.duration) * 100));
  const hasUndo = Boolean(toast.undo);

  return (
    <div
      className={`toast ${hasUndo ? 'has-undo' : 'is-info'}`}
      role="status"
      aria-live="polite"
      data-testid="toast"
    >
      <span className="toast-icon" aria-hidden="true">
        <Icon size={16} strokeWidth={2.1} fill={toast.icon === 'star' || toast.icon === 'unstar' ? 'currentColor' : 'none'} />
      </span>
      <span className="toast-message" data-testid="toast-message">
        {toast.message}
      </span>

      {hasUndo && (
        <>
          <span className="toast-divider" aria-hidden="true" />
          <button
            type="button"
            className="toast-undo"
            onClick={() => onUndo(toast)}
            data-testid="toast-undo"
          >
            <Undo2 size={14} strokeWidth={2.3} aria-hidden="true" />
            Deshacer
            <kbd className="kbd kbd-dark">Z</kbd>
          </button>
          <span
            className="toast-timer"
            data-testid="toast-timer"
            aria-label={`${seconds} segundos para deshacer`}
          >
            {seconds} s
          </span>
        </>
      )}

      <span className="toast-progress" style={{ width: `${progress}%` }} aria-hidden="true" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Monitor de rendimiento                                             */
/* ------------------------------------------------------------------ */

export type BenchState =
  | { status: 'idle' }
  | { status: 'running'; startedAt: number }
  | { status: 'done'; result: BenchmarkResult };

function qualityOf(result: BenchmarkResult): { label: string; tone: 'good' | 'warn' | 'bad' } {
  if (result.fps >= 57 && result.frameP95Ms <= 21) return { label: 'Fluido', tone: 'good' };
  if (result.fps >= 48) return { label: 'Estable', tone: 'warn' };
  return { label: 'Con tirones', tone: 'bad' };
}

function PerfResult({ result }: { result: BenchmarkResult }) {
  const quality = qualityOf(result);
  const seconds = result.durationMs / 1000;

  return (
    <div className="perf-result" data-testid="bench-result" data-fps={result.fps}>
      <div className="perf-hero">
        <div className="perf-hero-number">
          <span className="perf-big">{formatDecimal(result.fps, 1)}</span>
          <span className="perf-big-unit">fps</span>
        </div>
        <div className="perf-hero-side">
          <span className={`perf-badge tone-${quality.tone}`}>{quality.label}</span>
          <span className="perf-hero-meta">
            {formatNumber(result.frames)} fotogramas · {formatDecimal(seconds, 1)} s
          </span>
        </div>
      </div>

      <div className="perf-tiles">
        <div className="perf-tile" data-testid="tile-render">
          <span className="perf-tile-label">Render de React</span>
          <strong className="perf-tile-value">{formatDecimal(result.renderAvgMs, 2)} ms</strong>
          <span className="perf-tile-sub">media · p95 {formatDecimal(result.renderP95Ms, 2)} ms</span>
        </div>
        <div className="perf-tile" data-testid="tile-commit">
          <span className="perf-tile-label">Scroll → commit</span>
          <strong className="perf-tile-value">{formatDecimal(result.commitP95Ms, 2)} ms</strong>
          <span className="perf-tile-sub">p95 · mediana {formatDecimal(result.commitP50Ms, 2)} ms</span>
        </div>
        <div className="perf-tile" data-testid="tile-frame">
          <span className="perf-tile-label">Fotograma</span>
          <strong className="perf-tile-value">{formatDecimal(result.frameP95Ms, 2)} ms</strong>
          <span className="perf-tile-sub">p95 · p99 {formatDecimal(result.frameP99Ms, 2)} ms</span>
        </div>
        <div className="perf-tile" data-testid="tile-dom">
          <span className="perf-tile-label">Filas en DOM</span>
          <strong className="perf-tile-value">{formatNumber(result.domRows)}</strong>
          <span className="perf-tile-sub">
            de {formatNumber(result.totalRows)} · overscan {result.overscan}
          </span>
        </div>
      </div>

      <div className="perf-phases">
        {result.phases.map((phase) => (
          <div className="perf-phase" key={phase.name}>
            <span className="perf-phase-name">{phase.name}</span>
            <span className="perf-phase-fps">{formatDecimal(phase.fps, 1)} fps</span>
            <span className="perf-phase-render">
              render p95 {formatDecimal(phase.renderP95Ms, 2)} ms
            </span>
          </div>
        ))}
      </div>

      <div className="perf-summary-line">
        <span>{formatNumber(result.renderCount)} renders</span>
        <span aria-hidden="true">·</span>
        <span>{result.droppedFrames} fotogramas &gt; 25 ms</span>
        <span aria-hidden="true">·</span>
        <span>
          {result.longTaskCount} {result.longTaskCount === 1 ? 'tarea larga' : 'tareas largas'}
        </span>
        <span aria-hidden="true">·</span>
        <span>máx. render {formatDecimal(result.renderMaxMs, 2)} ms</span>
      </div>
    </div>
  );
}

export function PerfPanel({
  bench,
  onRun,
  onClose,
}: {
  bench: BenchState;
  onRun: () => void;
  onClose: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const startedAt = bench.status === 'running' ? bench.startedAt : 0;

  useEffect(() => {
    if (!startedAt) {
      setProgress(0);
      return;
    }
    const update = () => {
      const p = Math.min(1, Math.max(0, (performance.now() - startedAt) / BENCHMARK_TOTAL_MS));
      setProgress(p);
    };
    update();
    const timer = window.setInterval(update, 80);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  const elapsed = progress * BENCHMARK_TOTAL_MS;
  const inJumps = elapsed >= BENCHMARK_WHEEL_MS;
  const percent = Math.round(progress * 100);
  const running = bench.status === 'running';

  return (
    <aside className="perf-panel" data-testid="perf-panel" aria-label="Monitor de rendimiento">
      <header className="perf-panel-head">
        <div>
          <span className="eyebrow">Monitor de rendimiento</span>
          <h3>Scroll virtualizado</h3>
        </div>
        <button
          type="button"
          className="icon-btn icon-btn-sm"
          onClick={onClose}
          aria-label="Cerrar monitor de rendimiento"
          data-testid="perf-close"
        >
          <X size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </header>

      {running ? (
        <div className="perf-running" role="status" aria-live="polite">
          <div className="perf-wave" aria-hidden="true">
            {Array.from({ length: 14 }).map((_, index) => (
              <span key={index} style={{ animationDelay: `${(index % 7) * 70}ms` }} />
            ))}
          </div>
          <div className="perf-run-title">Midiendo el scroll…</div>
          <div className="perf-run-meta">
            <span>{inJumps ? 'Saltos aleatorios por 10.000 filas' : 'Rueda rápida · 650 px por fotograma'}</span>
            <strong data-testid="bench-progress">{percent} %</strong>
          </div>
          <div className="perf-progress">
            <span style={{ width: `${percent}%` }} />
          </div>
          <p className="perf-run-note">
            Barriendo la bandeja y anotando cada fotograma. No cambia tus mensajes.
          </p>
        </div>
      ) : bench.status === 'done' ? (
        <>
          <PerfResult result={bench.result} />
          <div className="perf-panel-foot">
            <button
              type="button"
              className="btn btn-dark btn-block"
              onClick={onRun}
              data-testid="run-benchmark"
            >
              <Gauge size={16} strokeWidth={2.2} aria-hidden="true" />
              Repetir prueba de scroll
            </button>
            <p className="perf-method">
              3 s de rueda rápida (650 px/fotograma) + 1 s de saltos aleatorios. Medido con{' '}
              <code>requestAnimationFrame</code>, <code>Profiler</code> y <code>longtask</code>.
            </p>
          </div>
        </>
      ) : (
        <div className="perf-idle">
          <div className="perf-idle-art" aria-hidden="true">
            <Gauge size={30} strokeWidth={1.7} />
          </div>
          <h4>Mide el scroll tú mismo</h4>
          <p>
            Recorremos la bandeja de entrada durante 4 segundos: 3 s de rueda rápida y 1 s de
            saltos aleatorios por las 10.000 filas. Medimos fotogramas reales, render de React y
            tareas largas.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={onRun}
            data-testid="run-benchmark"
          >
            <Gauge size={16} strokeWidth={2.2} aria-hidden="true" />
            Ejecutar prueba de scroll
          </button>
          <p className="perf-method">
            Unos 4 segundos · solo lectura · se ejecuta en tu navegador.
          </p>
        </div>
      )}
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/*  Modal de atajos                                                    */
/* ------------------------------------------------------------------ */

const SHORTCUT_GROUPS: Array<{
  title: string;
  rows: Array<{ keys: string[]; label: string; note?: string }>;
}> = [
  {
    title: 'Navegación',
    rows: [
      { keys: ['J'], label: 'Siguiente mensaje', note: 'o ↓' },
      { keys: ['K'], label: 'Mensaje anterior', note: 'o ↑' },
      { keys: ['Enter'], label: 'Abrir el mensaje enfocado' },
      { keys: ['/'], label: 'Buscar en la carpeta actual' },
      { keys: ['Esc'], label: 'Cerrar lector, selección o búsqueda' },
      { keys: ['?'], label: 'Abrir esta ayuda' },
    ],
  },
  {
    title: 'Selección y acciones',
    rows: [
      { keys: ['Shift', 'J / K'], label: 'Ampliar la selección desde el ancla' },
      { keys: ['Shift', 'clic'], label: 'Seleccionar un rango con el ratón' },
      { keys: ['X'], label: 'Seleccionar o deseleccionar el enfocado' },
      { keys: ['Ctrl', 'A'], label: 'Seleccionar todos los visibles' },
      { keys: ['E'], label: 'Archivar selección o mensaje enfocado' },
      { keys: ['#'], label: 'Mover a la papelera' },
      { keys: ['R'], label: 'Marcar como leído o no leído' },
      { keys: ['S'], label: 'Destacar o quitar estrella' },
      { keys: ['Z'], label: 'Deshacer la última acción en lote' },
      { keys: ['C'], label: 'Redactar un mensaje nuevo' },
    ],
  },
];

export function ShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal shortcuts-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        data-testid="shortcuts-modal"
      >
        <header className="modal-head">
          <div>
            <span className="eyebrow">Atajos de teclado</span>
            <h2 id="shortcuts-title">Todo a mano</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar atajos">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>
        <div className="shortcuts-grid">
          {SHORTCUT_GROUPS.map((group) => (
            <section className="shortcut-group" key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.rows.map((row) => (
                  <li key={row.label}>
                    <span className="shortcut-label">
                      {row.label}
                      {row.note && <em>{row.note}</em>}
                    </span>
                    <span className="shortcut-keys">
                      {row.keys.map((key) => (
                        <kbd className="kbd" key={key}>
                          {key}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <footer className="shortcuts-foot">
          <span className="shortcut-tip-mark" aria-hidden="true">
            <Info size={15} />
          </span>
          <p>
            Mantén pulsada <kbd className="kbd">J</kbd> para recorrer la bandeja. El foco se mueve
            por la lista y el lector solo cambia al pulsar <kbd className="kbd">Enter</kbd>.
          </p>
        </footer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Modal de redacción                                                 */
/* ------------------------------------------------------------------ */

export interface ComposeDraft {
  mode: 'new' | 'reply' | 'forward';
  to: string;
  subject: string;
  body: string;
}

const COMPOSE_TITLES: Record<ComposeDraft['mode'], string> = {
  new: 'Nuevo mensaje',
  reply: 'Responder',
  forward: 'Reenviar',
};

export function ComposeModal({
  draft,
  onClose,
  onSend,
}: {
  draft: ComposeDraft;
  onClose: () => void;
  onSend: (payload: { to: string; subject: string; body: string }) => void;
}) {
  const [to, setTo] = useState(draft.to);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [error, setError] = useState('');
  const toRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (!to.trim()) {
      setError('Añade al menos un destinatario para poder enviar.');
      toRef.current?.focus();
      return;
    }
    if (!body.trim()) {
      setError('El mensaje está vacío. Escribe algo antes de enviarlo.');
      bodyRef.current?.focus();
      return;
    }
    onSend({ to: to.trim(), subject: subject.trim(), body: body.trim() });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    handleSend();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className="modal-backdrop compose-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="modal compose-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compose-title"
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        data-testid="compose-modal"
      >
        <header className="modal-head compose-head">
          <div>
            <span className="eyebrow">Redactar</span>
            <h2 id="compose-title">{COMPOSE_TITLES[draft.mode]}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar redacción">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>

        <div className="compose-fields">
          <label className="compose-field">
            <span>Para</span>
            <input
              ref={toRef}
              type="text"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                if (error) setError('');
              }}
              placeholder="nombre@ejemplo.com"
              autoFocus
              autoComplete="off"
              data-testid="compose-to"
            />
          </label>
          <label className="compose-field">
            <span>Asunto</span>
            <input
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="(sin asunto)"
              autoComplete="off"
              data-testid="compose-subject"
            />
          </label>
          <label className="compose-field compose-field-body">
            <span className="sr-only">Mensaje</span>
            <textarea
              ref={bodyRef}
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
                if (error) setError('');
              }}
              placeholder="Escribe tu mensaje…"
              rows={10}
              data-testid="compose-body"
            />
          </label>
          {error && (
            <p className="compose-error" role="alert" data-testid="compose-error">
              <CircleAlert size={14} strokeWidth={2.2} aria-hidden="true" />
              {error}
            </p>
          )}
        </div>

        <footer className="compose-foot">
          <span className="compose-hint">
            <kbd className="kbd">Ctrl</kbd> + <kbd className="kbd">Enter</kbd> para enviar
          </span>
          <div className="compose-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary btn-sm" data-testid="compose-send">
              <SendHorizontal size={15} strokeWidth={2.2} aria-hidden="true" />
              Enviar
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
