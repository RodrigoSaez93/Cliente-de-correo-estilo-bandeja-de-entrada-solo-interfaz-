import { useEffect, useMemo, useRef } from 'react';
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  ChevronDown,
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  Forward,
  Mail,
  MailOpen,
  Paperclip,
  PenTool,
  Reply,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { ActionType, Attachment, AttachmentKind, Message } from '../types';
import { LABEL_BY_ID, initialsOf } from '../data/mailbox';
import { formatFullDate, formatNumber, formatRelative } from '../utils/format';
import { EmptyReader } from './States';

interface ReaderPaneProps {
  message: Message | null;
  selectedMessages: Message[];
  canArchive: boolean;
  mobileOpen: boolean;
  onClose: () => void;
  onClearSelection: () => void;
  onArchive: (id: string) => void;
  onTrash: (id: string) => void;
  onToggleRead: (message: Message) => void;
  onToggleStar: (message: Message, nextStarred: boolean) => void;
  onReply: (message: Message) => void;
  onForward: (message: Message) => void;
  onDownload: (attachment: Attachment) => void;
  onBulkAction: (type: ActionType) => void;
}

const FOLDER_EYEBROW: Record<Message['folder'], string> = {
  inbox: 'Bandeja de entrada',
  sent: 'Enviados',
  drafts: 'Borrador',
  archived: 'Archivado',
  spam: 'Spam',
  trash: 'Papelera',
};

const KIND_META: Record<
  AttachmentKind,
  { Icon: typeof FileText; label: string; className: string }
> = {
  pdf: { Icon: FileText, label: 'PDF', className: 'kind-pdf' },
  sheet: { Icon: FileSpreadsheet, label: 'Hoja de cálculo', className: 'kind-sheet' },
  image: { Icon: FileImage, label: 'Imagen', className: 'kind-image' },
  doc: { Icon: FileText, label: 'Documento', className: 'kind-doc' },
  design: { Icon: PenTool, label: 'Diseño', className: 'kind-design' },
  calendar: { Icon: CalendarDays, label: 'Calendario', className: 'kind-calendar' },
};

function AttachmentCard({
  attachment,
  onDownload,
}: {
  attachment: Attachment;
  onDownload: (attachment: Attachment) => void;
}) {
  const meta = KIND_META[attachment.kind];
  const Icon = meta.Icon;
  return (
    <div className="attachment-card" data-testid="attachment-card">
      <span className={`attachment-icon ${meta.className}`} aria-hidden="true">
        <Icon size={19} strokeWidth={1.9} />
      </span>
      <span className="attachment-copy">
        <span className="attachment-name">{attachment.name}</span>
        <span className="attachment-meta">
          {meta.label} · {attachment.size}
        </span>
      </span>
      <button
        type="button"
        className="attachment-download"
        onClick={() => onDownload(attachment)}
        aria-label={`Descargar ${attachment.name}`}
        title="Descargar (demo)"
      >
        <Download size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}

function SelectionSummary({
  selectedMessages,
  canArchive,
  onClearSelection,
  onBulkAction,
}: {
  selectedMessages: Message[];
  canArchive: boolean;
  onClearSelection: () => void;
  onBulkAction: (type: ActionType) => void;
}) {
  const count = selectedMessages.length;
  const readAction = selectedMessages.some((m) => m.unread) ? 'read' : 'unread';
  const starAction = selectedMessages.some((m) => !m.starred) ? 'star' : 'unstar';
  const preview = selectedMessages.slice(0, 5);
  const stack = preview.slice(0, 4);

  return (
    <div className="selection-summary" data-testid="selection-summary">
      <div className="selection-avatars" aria-hidden="true">
        {stack.map((m) => (
          <span key={m.id} className={`avatar avatar-md tone-${m.sender.tone}`}>
            {initialsOf(m.sender.name)}
          </span>
        ))}
        {count > 4 && <span className="avatar avatar-md avatar-more">+{count - 4}</span>}
      </div>
      <span className="eyebrow">Selección múltiple</span>
      <h2>
        {formatNumber(count)} {count === 1 ? 'mensaje seleccionado' : 'mensajes seleccionados'}
      </h2>
      <p className="selection-copy">
        Las acciones en lote también están a mano en el teclado:{' '}
        <kbd className="kbd">E</kbd> archiva, <kbd className="kbd">#</kbd> elimina y{' '}
        <kbd className="kbd">R</kbd> marca como leído.
      </p>

      <ul className="selection-preview">
        {preview.map((m) => (
          <li key={m.id}>
            <span className="selection-preview-dot" aria-hidden="true" />
            <span className="selection-preview-text">
              <strong>{m.subject}</strong>
              <span>{m.sender.name}</span>
            </span>
          </li>
        ))}
        {count > preview.length && (
          <li className="selection-preview-more">y {formatNumber(count - preview.length)} más…</li>
        )}
      </ul>

      <div className="selection-actions">
        {canArchive && (
          <button
            type="button"
            className="btn btn-dark btn-sm"
            onClick={() => onBulkAction('archive')}
            data-testid="selection-archive"
          >
            <Archive size={15} strokeWidth={2} aria-hidden="true" />
            Archivar
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onBulkAction('trash')}
          data-testid="selection-trash"
        >
          <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
          Eliminar
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onBulkAction(readAction)}
          data-testid="selection-read"
        >
          {readAction === 'read' ? (
            <MailOpen size={15} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Mail size={15} strokeWidth={2} aria-hidden="true" />
          )}
          {readAction === 'read' ? 'Marcar leído' : 'Marcar no leído'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onBulkAction(starAction)}
          data-testid="selection-star"
        >
          <Star
            size={15}
            strokeWidth={2}
            fill={starAction === 'unstar' ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          {starAction === 'star' ? 'Destacar' : 'Quitar estrella'}
        </button>
      </div>
      <button
        type="button"
        className="text-link selection-clear"
        onClick={onClearSelection}
        data-testid="selection-clear"
      >
        Quitar selección <kbd className="kbd">Esc</kbd>
      </button>
    </div>
  );
}

export function ReaderPane({
  message,
  selectedMessages,
  canArchive,
  mobileOpen,
  onClose,
  onClearSelection,
  onArchive,
  onTrash,
  onToggleRead,
  onToggleStar,
  onReply,
  onForward,
  onDownload,
  onBulkAction,
}: ReaderPaneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isSelecting = selectedMessages.length > 0;
  const messageId = message?.id ?? null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [messageId, isSelecting]);

  const eyebrow = useMemo(() => {
    if (!message) return '';
    return `${FOLDER_EYEBROW[message.folder]} · ${formatRelative(message.timestamp)}`;
  }, [message]);

  const className = [
    'reader-pane',
    mobileOpen ? 'is-mobile-open' : '',
    isSelecting ? 'is-selecting' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (isSelecting) {
    return (
      <section className={className} aria-label="Selección de mensajes" data-testid="reader-pane">
        <div className="reader-toolbar">
          <span className="toolbar-context">Selección</span>
          <span className="toolbar-spacer" />
          <button
            type="button"
            className="icon-btn reader-close"
            onClick={onClose}
            aria-label="Cerrar selección y lector"
            title="Cerrar lector (Esc)"
            data-testid="reader-close"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="reader-scroll" ref={scrollRef}>
          <SelectionSummary
            selectedMessages={selectedMessages}
            canArchive={canArchive}
            onClearSelection={onClearSelection}
            onBulkAction={onBulkAction}
          />
        </div>
      </section>
    );
  }

  if (!message) {
    return (
      <section className={className} aria-label="Lector de mensajes" data-testid="reader-pane">
        <div className="reader-toolbar">
          <span className="toolbar-context">Lector</span>
          <span className="toolbar-spacer" />
          <button
            type="button"
            className="icon-btn reader-close"
            onClick={onClose}
            aria-label="Cerrar lector"
            title="Cerrar lector (Esc)"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="reader-scroll">
          <EmptyReader />
        </div>
      </section>
    );
  }

  const isOutgoing = message.folder === 'sent' || message.folder === 'drafts';
  const primaryLabel = message.labels[0] ? LABEL_BY_ID[message.labels[0]] : null;

  return (
    <section className={className} aria-label="Lector de mensajes" data-testid="reader-pane">
      <div className="reader-toolbar">
        {message.folder !== 'archived' ? (
          <button
            type="button"
            className="icon-btn"
            onClick={() => onArchive(message.id)}
            aria-label="Archivar mensaje"
            title="Archivar (E)"
            data-testid="reader-archive"
          >
            <Archive size={17} strokeWidth={1.9} aria-hidden="true" />
          </button>
        ) : (
          <span className="toolbar-archived" title="Este mensaje está archivado">
            <ArchiveRestore size={16} strokeWidth={1.9} aria-hidden="true" />
            Archivado
          </span>
        )}
        <button
          type="button"
          className="icon-btn"
          onClick={() => onTrash(message.id)}
          aria-label="Eliminar mensaje"
          title="Eliminar (#)"
          data-testid="reader-trash"
        >
          <Trash2 size={17} strokeWidth={1.9} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onToggleRead(message)}
          aria-label={message.unread ? 'Marcar como leído' : 'Marcar como no leído'}
          title={message.unread ? 'Marcar como leído (R)' : 'Marcar como no leído (R)'}
          data-testid="reader-read"
        >
          {message.unread ? (
            <MailOpen size={17} strokeWidth={1.9} aria-hidden="true" />
          ) : (
            <Mail size={17} strokeWidth={1.9} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className={`icon-btn star-btn ${message.starred ? 'is-starred' : ''}`}
          onClick={() => onToggleStar(message, !message.starred)}
          aria-label={message.starred ? 'Quitar destacado' : 'Destacar mensaje'}
          aria-pressed={message.starred}
          title={message.starred ? 'Quitar destacado (S)' : 'Destacar (S)'}
          data-testid="reader-star"
        >
          <Star
            size={17}
            strokeWidth={1.9}
            fill={message.starred ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
        <span className="toolbar-spacer" />
        <span className="toolbar-hint" aria-hidden="true">
          <kbd className="kbd">E</kbd> archivar
        </span>
        <button
          type="button"
          className="icon-btn reader-close"
          onClick={onClose}
          aria-label="Cerrar lector"
          title="Cerrar lector (Esc)"
          data-testid="reader-close"
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="reader-scroll" ref={scrollRef}>
        <article className="reader-article" data-testid="reader-article" data-message-id={message.id}>
          <span className="eyebrow reader-eyebrow">{eyebrow}</span>
          <h2 className="reader-subject">{message.subject}</h2>

          {message.labels.length > 0 && (
            <div className="reader-labels">
              {message.labels.map((labelId) => {
                const label = LABEL_BY_ID[labelId];
                return (
                  <span
                    key={labelId}
                    className="label-chip label-chip-lg"
                    style={{ ['--chip-color' as string]: label.color }}
                  >
                    <span className="label-dot" aria-hidden="true" />
                    {label.name}
                  </span>
                );
              })}
            </div>
          )}

          <div className="reader-sender-row">
            <span className={`avatar avatar-lg tone-${message.sender.tone}`} aria-hidden="true">
              {initialsOf(message.sender.name)}
            </span>
            <div className="reader-sender-copy">
              <div className="reader-sender-line">
                <strong>{message.sender.name}</strong>
                <span className="reader-sender-email">&lt;{message.sender.email}&gt;</span>
              </div>
              <span className="reader-to">
                {isOutgoing
                  ? `para ${message.recipientName ?? message.recipientEmail ?? 'destinatario'}`
                  : 'para mí'}
                <ChevronDown size={13} strokeWidth={2.2} aria-hidden="true" />
              </span>
            </div>
            <time className="reader-date" dateTime={new Date(message.timestamp).toISOString()}>
              {formatFullDate(message.timestamp)}
            </time>
          </div>

          <div className="reader-body">
            {message.paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className={index >= message.paragraphs.length - 2 ? 'reader-signoff' : undefined}
              >
                {paragraph}
              </p>
            ))}
          </div>

          {message.attachments.length > 0 && (
            <section className="reader-attachments" aria-label="Archivos adjuntos">
              <div className="attachments-head">
                <Paperclip size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {message.attachments.length}{' '}
                  {message.attachments.length === 1 ? 'archivo adjunto' : 'archivos adjuntos'}
                </span>
              </div>
              <div className="attachments-grid">
                {message.attachments.map((attachment) => (
                  <AttachmentCard
                    key={attachment.name}
                    attachment={attachment}
                    onDownload={onDownload}
                  />
                ))}
              </div>
            </section>
          )}

          <div className="reader-actions">
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => onReply(message)}
              data-testid="reply-button"
            >
              <Reply size={16} strokeWidth={2.1} aria-hidden="true" />
              Responder
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onForward(message)}
              data-testid="forward-button"
            >
              <Forward size={16} strokeWidth={2.1} aria-hidden="true" />
              Reenviar
            </button>
            {primaryLabel && (
              <span className="reader-actions-note">
                Etiqueta: <strong style={{ color: primaryLabel.color }}>{primaryLabel.name}</strong>
              </span>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
