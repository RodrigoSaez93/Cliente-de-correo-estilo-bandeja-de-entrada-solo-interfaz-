import { useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, RotateCw } from 'lucide-react';
import { formatFullDate } from '../utils/format';

/* ------------------------------------------------------------------ */
/*  Ilustraciones vectoriales                                          */
/* ------------------------------------------------------------------ */

function ErrorArt() {
  return (
    <svg
      className="state-art error-art"
      viewBox="0 0 320 224"
      role="img"
      aria-label="Un sobre inclinado con la señal interrumpida"
    >
      <circle cx="158" cy="112" r="90" fill="#F5DCCE" />
      <circle
        cx="158"
        cy="112"
        r="98"
        fill="none"
        stroke="#E8663C"
        strokeOpacity=".32"
        strokeWidth="1.5"
        strokeDasharray="2 8"
        strokeLinecap="round"
      />
      <path
        d="M34 180c34 14 66 12 90-4"
        fill="none"
        stroke="#8C9C86"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity=".65"
      />
      <path
        d="M228 20c19 7 34 21 43 41"
        fill="none"
        stroke="#1C3027"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="1 9"
        opacity=".42"
      />
      <path
        d="M223 38c12 4 22 12 28 24"
        fill="none"
        stroke="#1C3027"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity=".5"
      />
      <g className="art-float">
        <g transform="rotate(-8 150 112)">
          <rect x="86" y="66" width="128" height="90" rx="11" fill="#FFFDF8" stroke="#1C3027" strokeWidth="2.6" />
          <path d="M89 73l60 46 62-46v-1a6 6 0 0 0-6-6H95a6 6 0 0 0-6 6z" fill="#F8D9CA" />
          <path
            d="M88 74l62 47 62-47"
            fill="none"
            stroke="#1C3027"
            strokeWidth="2.6"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M88 150l38-36M210 150l-38-36"
            fill="none"
            stroke="#1C3027"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".38"
          />
          <path
            d="M150 103c5 0 9 3.8 9 8.6 0 2.2-.8 4.2-2.2 5.7l-6.8 7-6.8-7a8.4 8.4 0 0 1-2.2-5.7c0-4.8 4-8.6 9-8.6z"
            fill="#E8663C"
          />
        </g>
      </g>
      <g>
        <circle cx="247" cy="165" r="21" fill="#1C3027" />
        <path d="M247 154v13" stroke="#FBF6EA" strokeWidth="3" strokeLinecap="round" />
        <circle cx="247" cy="174.5" r="1.9" fill="#FBF6EA" />
      </g>
      <g fill="#E8663C">
        <path d="M58 52l2.2 6.4 6.4 2.2-6.4 2.2L58 69.2l-2.2-6.4-6.4-2.2 6.4-2.2z" opacity=".8" />
      </g>
      <g fill="#1C3027" opacity=".35">
        <circle cx="38" cy="116" r="2.4" />
        <circle cx="272" cy="94" r="2.4" />
        <circle cx="222" cy="196" r="2" />
      </g>
    </svg>
  );
}

function TrashArt() {
  return (
    <svg className="state-art" viewBox="0 0 240 172" role="img" aria-label="Papelera vacía con un avión de papel alejándose">
      <circle cx="116" cy="92" r="66" fill="#EFE9DD" />
      <ellipse cx="112" cy="149" rx="58" ry="8" fill="#E2D8C8" opacity=".8" />
      <path
        d="M142 80c14-16 30-26 48-30"
        fill="none"
        stroke="#E8663C"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="2 7"
      />
      <g className="art-float-slow" transform="rotate(-8 190 50)">
        <path d="M166 56l54-14-22 44-12-18z" fill="#FFFDF8" stroke="#1C3027" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M220 42l-34 26" fill="none" stroke="#1C3027" strokeWidth="2" strokeLinecap="round" opacity=".5" />
        <path d="M186 68l-4 12 12-6" fill="#E8663C" stroke="#1C3027" strokeWidth="2" strokeLinejoin="round" />
      </g>
      <g>
        <rect x="70" y="74" width="88" height="13" rx="6.5" fill="#FFFDF8" stroke="#1C3027" strokeWidth="2.5" />
        <path
          d="M80 87h68l-8 50a9 9 0 0 1-9 8H97a9 9 0 0 1-9-8z"
          fill="#FFFDF8"
          stroke="#1C3027"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M103 102l3 30M114 102v30M126 102l-3 30" stroke="#1C3027" strokeWidth="2" strokeLinecap="round" opacity=".35" />
        <rect x="102" y="66" width="24" height="8" rx="4" fill="#F5DCCE" stroke="#1C3027" strokeWidth="2.2" />
      </g>
      <g fill="#E8663C">
        <path d="M62 50l1.8 5.2 5.2 1.8-5.2 1.8L62 64l-1.8-5.2L55 57l5.2-1.8z" opacity=".75" />
      </g>
      <g fill="#1C3027" opacity=".32">
        <circle cx="44" cy="120" r="2.2" />
        <circle cx="206" cy="118" r="2.2" />
        <circle cx="62" cy="30" r="1.8" />
      </g>
    </svg>
  );
}

function SearchArt() {
  return (
    <svg className="state-art" viewBox="0 0 240 172" role="img" aria-label="Lupa sobre un sobre sin resultados">
      <circle cx="112" cy="90" r="68" fill="#EFE9DD" />
      <g transform="rotate(-7 108 92)">
        <rect x="62" y="64" width="92" height="64" rx="9" fill="#FFFDF8" stroke="#1C3027" strokeWidth="2.4" />
        <path d="M65 70l43 32 43-32" fill="none" stroke="#1C3027" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M65 122l27-25M151 122l-27-25" stroke="#1C3027" strokeWidth="2" strokeLinecap="round" opacity=".35" />
      </g>
      <circle cx="148" cy="86" r="38" fill="#FFFDF8" fillOpacity=".72" stroke="#1C3027" strokeWidth="3.4" />
      <path d="M176 114l30 30" stroke="#1C3027" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M127 72c5-9 14-14 24-14" fill="none" stroke="#E8663C" strokeWidth="3" strokeLinecap="round" />
      <path d="M138 90h20" stroke="#E8663C" strokeWidth="3" strokeLinecap="round" />
      <g fill="#1C3027" opacity=".32">
        <circle cx="38" cy="112" r="2.2" />
        <circle cx="206" cy="52" r="2.4" />
        <circle cx="180" cy="34" r="1.8" />
      </g>
      <path d="M44 46l1.8 5.2 5.2 1.8-5.2 1.8L44 60l-1.8-5.2L37 53l5.2-1.8z" fill="#E8663C" opacity=".75" />
    </svg>
  );
}

function FilterArt() {
  return (
    <svg className="state-art" viewBox="0 0 240 172" role="img" aria-label="Un embudo con una hoja de papel">
      <circle cx="116" cy="92" r="66" fill="#EFE9DD" />
      <g transform="rotate(6 118 86)">
        <rect x="88" y="36" width="62" height="88" rx="7" fill="#FFFDF8" stroke="#1C3027" strokeWidth="2.4" />
        <path d="M100 56h38M100 68h28M100 80h34" stroke="#1C3027" strokeWidth="2.2" strokeLinecap="round" opacity=".35" />
      </g>
      <path
        d="M56 56h118l-38 48v36l-34 14V106z"
        fill="#FFFDF8"
        stroke="#1C3027"
        strokeWidth="2.6"
        strokeLinejoin="round"
        fillOpacity=".94"
      />
      <path d="M56 56h118" stroke="#E8663C" strokeWidth="4" strokeLinecap="round" />
      <circle cx="113" cy="104" r="4.5" fill="#E8663C" />
      <g fill="#1C3027" opacity=".32">
        <circle cx="42" cy="116" r="2.2" />
        <circle cx="204" cy="112" r="2.2" />
        <circle cx="196" cy="42" r="1.8" />
      </g>
    </svg>
  );
}

function FolderArt() {
  return (
    <svg className="state-art" viewBox="0 0 240 172" role="img" aria-label="Carpeta abierta y vacía">
      <circle cx="116" cy="92" r="66" fill="#EFE9DD" />
      <ellipse cx="116" cy="147" rx="62" ry="8" fill="#E2D8C8" opacity=".8" />
      <path d="M62 78h44l10 12h62a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8H62a8 8 0 0 1-8-8V86a8 8 0 0 1 8-8z" fill="#FFFDF8" stroke="#1C3027" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M54 102h118l10 32a6 6 0 0 1-6 8H64a6 6 0 0 1-6-6z" fill="#F5DCCE" stroke="#1C3027" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M76 116h64" stroke="#1C3027" strokeWidth="2.2" strokeLinecap="round" opacity=".35" />
      <g fill="#E8663C">
        <path d="M186 42l1.8 5.2 5.2 1.8-5.2 1.8-1.8 5.2-1.8-5.2-5.2-1.8 5.2-1.8z" opacity=".75" />
      </g>
      <g fill="#1C3027" opacity=".32">
        <circle cx="44" cy="50" r="2.2" />
        <circle cx="200" cy="118" r="2.2" />
        <circle cx="38" cy="128" r="1.8" />
      </g>
    </svg>
  );
}

function ReaderArt() {
  return (
    <svg className="state-art reader-art" viewBox="0 0 280 200" role="img" aria-label="Carta abierta con una hoja en blanco">
      <circle cx="140" cy="100" r="82" fill="#F1ECE1" />
      <circle cx="140" cy="100" r="92" fill="none" stroke="#1C3027" strokeOpacity=".1" strokeWidth="1.5" strokeDasharray="2 8" strokeLinecap="round" />
      <g className="art-float">
        <rect x="92" y="38" width="96" height="106" rx="8" fill="#FFFDF8" stroke="#1C3027" strokeWidth="2.4" />
        <path d="M108 60h48M108 72h64M108 84h52M108 96h34" stroke="#1C3027" strokeWidth="2.2" strokeLinecap="round" opacity=".22" />
        <path d="M126 112c8-8 16-8 24 0" stroke="#E8663C" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </g>
      <path d="M62 112l78 50 78-50v38a10 10 0 0 1-10 10H72a10 10 0 0 1-10-10z" fill="#F5DCCE" stroke="#1C3027" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M62 112l78 50 78-50" fill="none" stroke="#1C3027" strokeWidth="2.6" strokeLinejoin="round" />
      <g fill="#E8663C">
        <path d="M42 52l2 5.8 5.8 2-5.8 2L42 68l-2-5.8-5.8-2 5.8-2z" opacity=".78" />
      </g>
      <g fill="#1C3027" opacity=".32">
        <circle cx="234" cy="56" r="2.4" />
        <circle cx="242" cy="130" r="2.2" />
        <circle cx="38" cy="124" r="2.2" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Cargando (esqueletos)                                              */
/* ------------------------------------------------------------------ */

const SKELETON_ROWS = [72, 54, 82, 62, 76, 58, 68, 48];
const SKELETON_SNIPPETS = [94, 88, 91, 84, 90, 78, 92, 86];

export function LoadingWorkspace() {
  return (
    <div
      className="workspace-fill loading-workspace"
      data-testid="loading-state"
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <section className="list-pane skeleton-pane" aria-hidden="true">
        <div className="skeleton-list-head">
          <div className="sk-line shimmer" style={{ width: 64 }} />
          <div className="sk-title shimmer" style={{ width: 248 }} />
          <div className="sk-search shimmer" />
          <div className="sk-chips">
            <span className="sk-chip shimmer" style={{ width: 52 }} />
            <span className="sk-chip shimmer" style={{ width: 76 }} />
            <span className="sk-chip shimmer" style={{ width: 84 }} />
            <span className="sk-chip shimmer" style={{ width: 92 }} />
          </div>
        </div>
        <div className="skeleton-sync">
          <span className="sync-dot" />
          <span>Sincronizando tu bandeja…</span>
          <span className="sync-meta">10.000 mensajes en camino</span>
        </div>
        <div className="skeleton-rows">
          {SKELETON_ROWS.map((senderWidth, i) => (
            <div
              className="skeleton-row"
              key={i}
              style={{ ['--i' as string]: i } as CSSProperties}
            >
              <span className="sk-avatar shimmer" />
              <div className="sk-row-main">
                <div className="sk-row-top">
                  <span className="sk-line shimmer" style={{ width: `${senderWidth}%` }} />
                  <span className="sk-pill shimmer" style={{ width: 58 }} />
                  <span className="sk-time shimmer" />
                </div>
                <span className="sk-subject shimmer" style={{ width: `${58 + ((i * 11) % 26)}%` }} />
                <span className="sk-snippet shimmer" style={{ width: `${SKELETON_SNIPPETS[i % SKELETON_SNIPPETS.length]}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="list-footer skeleton-footer" aria-hidden="true">
          <span className="sk-line shimmer" style={{ width: 148 }} />
          <span className="sk-pill shimmer" style={{ width: 64 }} />
        </div>
      </section>

      <section className="reader-pane skeleton-reader" aria-hidden="true">
        <div className="skeleton-reader-toolbar">
          <span className="sk-circle shimmer" />
          <span className="sk-circle shimmer" />
          <span className="sk-circle shimmer" />
          <span className="sk-circle shimmer" />
          <span className="sk-toolbar-gap" />
          <span className="sk-circle shimmer" />
        </div>
        <div className="skeleton-reader-inner">
          <span className="sk-line shimmer" style={{ width: 190 }} />
          <span className="sk-hero-line shimmer" style={{ width: '88%' }} />
          <span className="sk-hero-line shimmer" style={{ width: '54%' }} />
          <div className="sk-sender">
            <span className="sk-avatar sk-avatar-lg shimmer" />
            <div className="sk-sender-copy">
              <span className="sk-line shimmer" style={{ width: 150 }} />
              <span className="sk-line sk-dim shimmer" style={{ width: 210 }} />
            </div>
            <span className="sk-time shimmer" style={{ width: 78 }} />
          </div>
          <div className="sk-paragraph">
            <span className="sk-line shimmer" style={{ width: '96%' }} />
            <span className="sk-line shimmer" style={{ width: '100%' }} />
            <span className="sk-line shimmer" style={{ width: '92%' }} />
            <span className="sk-line shimmer" style={{ width: '64%' }} />
          </div>
          <div className="sk-paragraph">
            <span className="sk-line shimmer" style={{ width: '98%' }} />
            <span className="sk-line shimmer" style={{ width: '94%' }} />
            <span className="sk-line shimmer" style={{ width: '86%' }} />
            <span className="sk-line shimmer" style={{ width: '98%' }} />
            <span className="sk-line shimmer" style={{ width: '42%' }} />
          </div>
          <div className="sk-paragraph">
            <span className="sk-line shimmer" style={{ width: '72%' }} />
            <span className="sk-line shimmer" style={{ width: '38%' }} />
          </div>
          <div className="sk-attachment">
            <span className="sk-file shimmer" />
            <div className="sk-sender-copy">
              <span className="sk-line shimmer" style={{ width: 180 }} />
              <span className="sk-line sk-dim shimmer" style={{ width: 74 }} />
            </div>
          </div>
          <div className="sk-reply-row">
            <span className="sk-button shimmer" />
            <span className="sk-button sk-button-ghost shimmer" />
          </div>
        </div>
      </section>

      <span className="sr-only">Cargando tu bandeja de entrada…</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Error                                                              */
/* ------------------------------------------------------------------ */

export function ErrorWorkspace({ onRetry }: { onRetry: () => void }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const when = formatFullDate(Date.now());

  return (
    <div className="workspace-fill error-workspace" data-testid="error-state">
      <div className="error-inner">
        <ErrorArt />
        <span className="eyebrow error-eyebrow">Error 503 · sin conexión con el servidor</span>
        <h2>No pudimos abrir tu bandeja.</h2>
        <p className="error-copy">
          Se ha cortado la conexión con el servidor de correo. Tus mensajes siguen a salvo; lo
          intentaremos de nuevo en cuanto vuelvas.
        </p>
        <div className="error-actions">
          <button type="button" className="btn btn-primary" onClick={onRetry} data-testid="retry-button">
            <RotateCw size={16} strokeWidth={2.3} aria-hidden="true" />
            Reintentar
          </button>
          <button
            type="button"
            className="btn btn-text"
            onClick={() => setDetailsOpen((value) => !value)}
            aria-expanded={detailsOpen}
            aria-controls="error-details"
            data-testid="error-details-toggle"
          >
            <ChevronDown
              size={15}
              strokeWidth={2.2}
              className={detailsOpen ? 'chevron-up' : ''}
              aria-hidden="true"
            />
            {detailsOpen ? 'Ocultar' : 'Ver'} detalles técnicos
          </button>
        </div>

        {detailsOpen && (
          <dl className="error-details" id="error-details" data-testid="error-details">
            <div>
              <dt>Código</dt>
              <dd>
                <code>ERR_MAIL_SYNC_503</code>
              </dd>
            </div>
            <div>
              <dt>Servicio</dt>
              <dd>
                <code>imap.cauce.mail</code>
              </dd>
            </div>
            <div>
              <dt>Momento</dt>
              <dd>{when}</dd>
            </div>
            <div>
              <dt>Reintento</dt>
              <dd>1 de 3 · siguiente en 8 s</dd>
            </div>
          </dl>
        )}

        <p className="error-foot">
          Mientras tanto, puedes revisar tu conexión o esperar unos segundos.
        </p>
      </div>
      <span className="error-stamp" aria-hidden="true">
        CAUCE · CORREO · 503
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Estados vacíos                                                     */
/* ------------------------------------------------------------------ */

export type EmptyKind = 'trash' | 'search' | 'filter' | 'folder';

interface EmptyStateProps {
  kind: EmptyKind;
  eyebrow: string;
  title: string;
  description: ReactNode;
  actionLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  children?: ReactNode;
}

export function EmptyState({
  kind,
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  children,
}: EmptyStateProps) {
  return (
    <div className="empty-state" data-testid="empty-state" data-empty-kind={kind}>
      {kind === 'trash' ? <TrashArt /> : kind === 'search' ? <SearchArt /> : kind === 'filter' ? <FilterArt /> : <FolderArt />}
      <span className="eyebrow empty-eyebrow">{eyebrow}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
      <div className="empty-actions">
        <button type="button" className="btn btn-primary" onClick={onAction} data-testid="empty-primary">
          {actionLabel}
        </button>
        {secondaryLabel && onSecondary && (
          <button type="button" className="btn btn-ghost" onClick={onSecondary} data-testid="empty-secondary">
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyReader() {
  return (
    <div className="empty-reader" data-testid="empty-reader">
      <ReaderArt />
      <span className="eyebrow">Lector</span>
      <h3>Elige una carta para leerla</h3>
      <p>
        Muévete por la bandeja con <kbd className="kbd">J</kbd> y <kbd className="kbd">K</kbd>.
        Pulsa <kbd className="kbd">Enter</kbd> para abrir el mensaje que tengas delante.
      </p>
      <div className="empty-reader-tips" aria-hidden="true">
        <span>
          <kbd className="kbd">E</kbd> archivar
        </span>
        <span>
          <kbd className="kbd">Shift</kbd> + <kbd className="kbd">J</kbd> seleccionar
        </span>
        <span>
          <kbd className="kbd">/</kbd> buscar
        </span>
      </div>
    </div>
  );
}
