import {
  forwardRef,
  memo,
  Profiler,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { Check, Gauge, Paperclip, Star } from 'lucide-react';
import type { Message } from '../types';
import { LABEL_BY_ID, initialsOf } from '../data/mailbox';
import { formatListTime, formatNumber } from '../utils/format';
import { perf } from '../perf/perf';

export const ROW_HEIGHT = 104;
export const OVERSCAN = 6;

export interface VirtualListHandle {
  getScrollElement: () => HTMLDivElement | null;
  scrollToIndex: (index: number, align?: 'nearest' | 'start' | 'center') => void;
  scrollToTop: () => void;
  getRange: () => { start: number; end: number };
}

interface VirtualMessageListProps {
  items: Message[];
  activeId: string | null;
  openedId: string | null;
  selectedIds: Set<string>;
  perfOpen: boolean;
  onRowClick: (id: string, event: ReactMouseEvent) => void;
  onCheckboxClick: (id: string, event: ReactMouseEvent) => void;
  onStarClick: (id: string, nextStarred: boolean) => void;
  onTogglePerf: () => void;
}

interface Range {
  start: number;
  end: number;
}

/* ------------------------------------------------------------------ */
/*  Fila (memorizada para que solo se re-renderice lo que cambia)      */
/* ------------------------------------------------------------------ */

interface MessageRowProps {
  message: Message;
  index: number;
  isActive: boolean;
  isSelected: boolean;
  isOpened: boolean;
  onRowClick: (id: string, event: ReactMouseEvent) => void;
  onCheckboxClick: (id: string, event: ReactMouseEvent) => void;
  onStarClick: (id: string, nextStarred: boolean) => void;
}

const MessageRow = memo(function MessageRow({
  message,
  index,
  isActive,
  isSelected,
  isOpened,
  onRowClick,
  onCheckboxClick,
  onStarClick,
}: MessageRowProps) {
  const isOutgoing = message.folder === 'sent' || message.folder === 'drafts';
  const displayName = isOutgoing ? `Para: ${message.recipientName ?? 'Sin destinatario'}` : message.sender.name;
  const avatarName = isOutgoing ? message.recipientName ?? 'Sin destinatario' : message.sender.name;
  const avatarTone = isOutgoing ? 3 : message.sender.tone;
  const primaryLabel = message.labels[0] ? LABEL_BY_ID[message.labels[0]] : null;
  const extraLabels = message.labels.length - 1;

  const className = [
    'message-row',
    message.unread ? 'is-unread' : 'is-read',
    isActive ? 'is-active' : '',
    isSelected ? 'is-selected' : '',
    isOpened ? 'is-opened' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={className}
      style={{ transform: `translate3d(0, ${index * ROW_HEIGHT}px, 0)`, height: ROW_HEIGHT }}
      data-message-row
      data-message-id={message.id}
      data-index={index}
      data-active={isActive ? 'true' : 'false'}
      data-selected={isSelected ? 'true' : 'false'}
      data-unread={message.unread ? 'true' : 'false'}
      role="option"
      aria-selected={isSelected}
      onClick={(event) => onRowClick(message.id, event)}
    >
      <span className="row-unread-dot" aria-hidden="true" />
      <div className="row-avatar-wrap">
        <span className={`avatar avatar-sm tone-${avatarTone}`} aria-hidden="true">
          {initialsOf(avatarName)}
        </span>
        <button
          type="button"
          className={`row-check ${isSelected ? 'is-checked' : ''}`}
          aria-label={isSelected ? `Deseleccionar ${displayName}` : `Seleccionar ${displayName}`}
          aria-pressed={isSelected}
          tabIndex={-1}
          data-testid={`row-check-${message.id}`}
          onClick={(event) => onCheckboxClick(message.id, event)}
        >
          <Check size={12} strokeWidth={3} aria-hidden="true" />
        </button>
      </div>

      <div className="row-main">
        <div className="row-top">
          <span className="row-sender">{displayName}</span>
          {primaryLabel && (
            <span
              className="label-chip"
              style={{ ['--chip-color' as string]: primaryLabel.color }}
              title={message.labels.map((l) => LABEL_BY_ID[l].name).join(', ')}
            >
              <span className="label-dot" aria-hidden="true" />
              {primaryLabel.name}
              {extraLabels > 0 && <span className="label-more">+{extraLabels}</span>}
            </span>
          )}
          {message.attachments.length > 0 && (
            <span
              className="row-attach"
              title={message.attachments.map((a) => a.name).join(', ')}
              aria-label={`${message.attachments.length} adjunto${message.attachments.length > 1 ? 's' : ''}`}
            >
              <Paperclip size={12} strokeWidth={2.2} aria-hidden="true" />
              {message.attachments.length > 1 ? message.attachments.length : ''}
            </span>
          )}
          <span className="row-time" title={new Date(message.timestamp).toLocaleString('es-ES')}>
            {formatListTime(message.timestamp)}
          </span>
          <button
            type="button"
            className={`row-star ${message.starred ? 'is-starred' : ''}`}
            aria-label={message.starred ? 'Quitar destacado' : 'Destacar mensaje'}
            aria-pressed={message.starred}
            tabIndex={-1}
            data-testid={`row-star-${message.id}`}
            onClick={(event) => {
              event.stopPropagation();
              event.preventDefault();
              onStarClick(message.id, !message.starred);
            }}
          >
            <Star size={15} strokeWidth={2} fill={message.starred ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
        <div className="row-subject">{message.subject}</div>
        <div className="row-snippet">{message.snippet}</div>
      </div>
    </div>
  );
});

/* ------------------------------------------------------------------ */
/*  Monitor de fps en vivo (solo re-renderiza el chip del pie)          */
/* ------------------------------------------------------------------ */

function useLiveFps(): number {
  const [fps, setFps] = useState(60);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const samples: number[] = [];
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      if (dt > 0 && dt < 200) {
        samples.push(dt);
        if (samples.length > 36) samples.shift();
        const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
        const measured = Math.min(144, Math.round(1000 / avg));
        setFps((prev) => (Math.abs(prev - measured) >= 1 ? measured : prev));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return fps;
}

function PerfChip({
  perfOpen,
  onToggle,
}: {
  perfOpen: boolean;
  onToggle: () => void;
}) {
  const fps = useLiveFps();
  const tone = fps >= 55 ? 'good' : fps >= 42 ? 'warn' : 'bad';
  return (
    <button
      type="button"
      className={`perf-chip tone-${tone} ${perfOpen ? 'is-open' : ''}`}
      onClick={onToggle}
      data-testid="perf-chip"
      aria-expanded={perfOpen}
      aria-label={`Monitor de rendimiento. ${fps} fotogramas por segundo en vivo.`}
      title="Abrir monitor de rendimiento"
    >
      <Gauge size={14} strokeWidth={2.2} aria-hidden="true" />
      <span className="perf-chip-fps">{fps} fps</span>
      <span className="perf-chip-dot" aria-hidden="true" />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Lista virtualizada                                                 */
/* ------------------------------------------------------------------ */

export const VirtualMessageList = forwardRef<VirtualListHandle, VirtualMessageListProps>(
  function VirtualMessageList(
    {
      items,
      activeId,
      openedId,
      selectedIds,
      perfOpen,
      onRowClick,
      onCheckboxClick,
      onStarClick,
      onTogglePerf,
    },
    ref,
  ) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [range, setRange] = useState<Range>({ start: 0, end: 0 });
    const rangeRef = useRef<Range>(range);
    rangeRef.current = range;

    const count = items.length;
    const countRef = useRef(count);
    countRef.current = count;

    const itemsRef = useRef(items);
    itemsRef.current = items;

    /**
     * Calcula el rango visible a partir de scrollTop. Solo llama a setState
     * cuando cambia el rango (no en cada píxel de scroll): así muchos
     * fotogramas dentro de la zona de overscan no provocan ningún render.
     */
    const recomputeRange = useCallback(() => {
      const el = scrollRef.current;
      if (!el) return;
      const total = countRef.current;
      const viewport = el.clientHeight || 640;
      const scrollTop = el.scrollTop;
      const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
      const end = Math.min(total, Math.ceil((scrollTop + viewport) / ROW_HEIGHT) + OVERSCAN);
      const current = rangeRef.current;
      if (current.start === start && current.end === end) return;
      perf.noteScrollCommit();
      const next = { start, end };
      rangeRef.current = next;
      setRange(next);
    }, []);

    useLayoutEffect(() => {
      const el = scrollRef.current;
      if (!el) return;
      const onScroll = () => recomputeRange();
      el.addEventListener('scroll', onScroll, { passive: true });
      const observer = new ResizeObserver(() => recomputeRange());
      observer.observe(el);
      recomputeRange();
      return () => {
        el.removeEventListener('scroll', onScroll);
        observer.disconnect();
      };
    }, [recomputeRange]);

    // Si cambia el número de filas (filtro, archivar, búsqueda…), ajustamos
    // el rango y el scrollTop si el navegador lo dejó fuera de rango.
    useLayoutEffect(() => {
      const el = scrollRef.current;
      if (el) {
        const maxScroll = Math.max(0, count * ROW_HEIGHT - el.clientHeight);
        if (el.scrollTop > maxScroll) el.scrollTop = maxScroll;
      }
      // Forzamos recálculo aunque el rango anterior coincida por casualidad.
      rangeRef.current = { ...rangeRef.current, end: Math.min(rangeRef.current.end, count) };
      recomputeRange();
    }, [count, recomputeRange]);

    useImperativeHandle(
      ref,
      () => ({
        getScrollElement: () => scrollRef.current,
        getRange: () => rangeRef.current,
        scrollToTop: () => {
          const el = scrollRef.current;
          if (!el) return;
          el.scrollTop = 0;
          recomputeRange();
        },
        scrollToIndex: (index: number, align: 'nearest' | 'start' | 'center' = 'nearest') => {
          const el = scrollRef.current;
          if (!el) return;
          const total = countRef.current;
          if (total === 0) return;
          const safeIndex = Math.min(total - 1, Math.max(0, index));
          const top = safeIndex * ROW_HEIGHT;
          const bottom = top + ROW_HEIGHT;
          const viewTop = el.scrollTop;
          const viewport = el.clientHeight;
          let nextTop: number | null = null;

          if (align === 'start') nextTop = top;
          else if (align === 'center') nextTop = top - (viewport - ROW_HEIGHT) / 2;
          else if (top < viewTop) nextTop = top;
          else if (bottom > viewTop + viewport) nextTop = bottom - viewport;
          else return;

          const maxScroll = Math.max(0, total * ROW_HEIGHT - viewport);
          el.scrollTop = Math.min(maxScroll, Math.max(0, nextTop));
          recomputeRange();
        },
      }),
      [recomputeRange],
    );

    // Si el rango queda fuera de los límites tras un cambio de datos.
    const start = Math.min(range.start, Math.max(0, count - 1));
    const end = Math.min(range.end, count);
    const renderedCount = Math.max(0, end - start);

    const rows: ReactNode[] = [];
    for (let index = start; index < end; index++) {
      const message = items[index];
      if (!message) continue;
      rows.push(
        <MessageRow
          key={message.id}
          message={message}
          index={index}
          isActive={message.id === activeId}
          isSelected={selectedIds.has(message.id)}
          isOpened={message.id === openedId}
          onRowClick={onRowClick}
          onCheckboxClick={onCheckboxClick}
          onStarClick={onStarClick}
        />,
      );
    }

    return (
      <div className="list-body">
        <div
          ref={scrollRef}
          className="list-scroll"
          data-testid="message-list"
          role="listbox"
          aria-label="Lista de mensajes"
          aria-multiselectable="true"
          tabIndex={-1}
        >
          <div
            className="list-spacer"
            style={{ height: count * ROW_HEIGHT }}
            data-testid="list-spacer"
            data-total-rows={count}
          >
            <Profiler
              id="message-list"
              onRender={(_id, _phase, actualDuration) => {
                perf.recordRender(actualDuration);
              }}
            >
              {rows}
            </Profiler>
          </div>
        </div>

        <footer className="list-footer">
          <div className="footer-virt" data-testid="virt-status">
            <span className="footer-pulse" aria-hidden="true" />
            <span>
              <strong data-testid="dom-row-count">{formatNumber(renderedCount)}</strong> filas en DOM
              <span className="footer-sep">·</span>
              <span className="footer-total">{formatNumber(count)} mensajes</span>
            </span>
          </div>
          <PerfChip perfOpen={perfOpen} onToggle={onTogglePerf} />
        </footer>
      </div>
    );
  },
);
