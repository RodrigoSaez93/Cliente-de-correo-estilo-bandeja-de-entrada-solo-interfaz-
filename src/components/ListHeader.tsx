import type { RefObject } from 'react';
import {
  Archive,
  ArrowDownWideNarrow,
  Check,
  CircleHelp,
  LoaderCircle,
  Mail,
  MailOpen,
  Menu,
  Minus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { ActionType, FilterId } from '../types';
import { formatNumber } from '../utils/format';

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'unread', label: 'No leídos' },
  { id: 'starred', label: 'Destacados' },
  { id: 'attachments', label: 'Con archivos' },
];

interface ListHeaderProps {
  title: string;
  eyebrow: string;
  summary: string;
  query: string;
  searchPending: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  filter: FilterId;
  selectedCount: number;
  allVisibleSelected: boolean;
  someSelected: boolean;
  readAction: 'read' | 'unread';
  starAction: 'star' | 'unstar';
  showArchive: boolean;
  onQueryChange: (value: string) => void;
  onSearchEscape: () => void;
  onSearchEnter: () => void;
  onFilterChange: (filter: FilterId) => void;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onBulkAction: (type: ActionType) => void;
  onRefresh: () => void;
  onOpenShortcuts: () => void;
  onOpenMobileSidebar: () => void;
}

export function ListHeader({
  title,
  eyebrow,
  summary,
  query,
  searchPending,
  searchInputRef,
  filter,
  selectedCount,
  allVisibleSelected,
  someSelected,
  readAction,
  starAction,
  showArchive,
  onQueryChange,
  onSearchEscape,
  onSearchEnter,
  onFilterChange,
  onToggleSelectAll,
  onClearSelection,
  onBulkAction,
  onRefresh,
  onOpenShortcuts,
  onOpenMobileSidebar,
}: ListHeaderProps) {
  const inBulkMode = selectedCount > 0;

  return (
    <header className="list-head">
      <div className="list-head-top">
        <div className="head-copy">
          <span className="eyebrow">{eyebrow}</span>
          <div className="title-line">
            <h1>{title}</h1>
            <span className="head-summary" data-testid="list-summary">
              {summary}
            </span>
          </div>
        </div>
        <div className="head-actions">
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={onOpenMobileSidebar}
            aria-label="Abrir menú de navegación"
            title="Menú"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onRefresh}
            aria-label="Recargar bandeja"
            title="Recargar bandeja (muestra los esqueletos de carga)"
            data-testid="refresh-button"
          >
            <RefreshCw size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenShortcuts}
            aria-label="Ver atajos de teclado"
            title="Atajos de teclado (?)"
            data-testid="shortcuts-button"
          >
            <CircleHelp size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={`search-wrap ${searchPending ? 'is-pending' : ''}`}>
        <Search size={17} strokeWidth={2} className="search-icon" aria-hidden="true" />
        <input
          ref={searchInputRef}
          type="text"
          className="search-input"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              onSearchEscape();
            } else if (event.key === 'Enter') {
              event.preventDefault();
              onSearchEnter();
            }
          }}
          placeholder="Buscar por remitente, asunto o etiqueta…"
          aria-label="Buscar correos"
          data-testid="search-input"
          autoComplete="off"
          spellCheck={false}
        />
        {query && !searchPending && (
          <button
            type="button"
            className="search-clear"
            onClick={() => {
              onQueryChange('');
              searchInputRef.current?.focus();
            }}
            aria-label="Limpiar búsqueda"
            data-testid="search-clear"
          >
            <X size={14} strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}
        {searchPending && <LoaderCircle size={16} className="search-spin" aria-label="Buscando" />}
        {!query && <kbd className="kbd search-kbd">/</kbd>}
      </div>

      <div className="controls-slot">
        {inBulkMode ? (
          <div className="bulk-bar" role="toolbar" aria-label="Acciones en lote" data-testid="bulk-bar">
            <div className="bulk-count">
              <button
                type="button"
                className="bulk-icon-btn"
                onClick={onClearSelection}
                aria-label="Cancelar selección"
                title="Cancelar selección (Esc)"
                data-testid="bulk-clear"
              >
                <X size={15} strokeWidth={2.4} aria-hidden="true" />
              </button>
              <span className="bulk-count-text" data-testid="bulk-count">
                <strong>{formatNumber(selectedCount)}</strong>{' '}
                {selectedCount === 1 ? 'seleccionado' : 'seleccionados'}
              </span>
            </div>
            <div className="bulk-actions">
              {showArchive && (
                <button
                  type="button"
                  className="bulk-action"
                  onClick={() => onBulkAction('archive')}
                  title="Archivar (E)"
                  data-testid="bulk-archive"
                >
                  <Archive size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Archivar</span>
                </button>
              )}
              <button
                type="button"
                className="bulk-action"
                onClick={() => onBulkAction('trash')}
                title="Eliminar (#)"
                data-testid="bulk-trash"
              >
                <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                <span>Eliminar</span>
              </button>
              <button
                type="button"
                className="bulk-action"
                onClick={() => onBulkAction(readAction)}
                title={
                  readAction === 'read'
                    ? 'Marcar como leído (R)'
                    : 'Marcar como no leído (R)'
                }
                data-testid="bulk-read"
              >
                {readAction === 'read' ? (
                  <MailOpen size={15} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Mail size={15} strokeWidth={2} aria-hidden="true" />
                )}
                <span>{readAction === 'read' ? 'Leído' : 'No leído'}</span>
              </button>
              <button
                type="button"
                className="bulk-action bulk-action-icon"
                onClick={() => onBulkAction(starAction)}
                aria-label={starAction === 'star' ? 'Destacar seleccionados' : 'Quitar destacado'}
                title={starAction === 'star' ? 'Destacar (S)' : 'Quitar estrella (S)'}
                data-testid="bulk-star"
              >
                <Star
                  size={15}
                  strokeWidth={2}
                  fill={starAction === 'unstar' ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="filter-row">
            <button
              type="button"
              className={`select-all ${allVisibleSelected ? 'is-checked' : someSelected ? 'is-mixed' : ''}`}
              role="checkbox"
              aria-checked={allVisibleSelected ? 'true' : someSelected ? 'mixed' : 'false'}
              aria-label={allVisibleSelected ? 'Quitar selección de todos los visibles' : 'Seleccionar todos los mensajes visibles'}
              title="Seleccionar todos los visibles (Ctrl+A)"
              onClick={onToggleSelectAll}
              data-testid="select-all"
            >
              {allVisibleSelected ? (
                <Check size={12} strokeWidth={3} aria-hidden="true" />
              ) : someSelected ? (
                <Minus size={12} strokeWidth={3} aria-hidden="true" />
              ) : null}
            </button>
            <div className="filter-chips" role="group" aria-label="Filtrar mensajes">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`filter-chip ${filter === item.id ? 'is-active' : ''}`}
                  aria-pressed={filter === item.id}
                  onClick={() => onFilterChange(item.id)}
                  data-testid={`filter-${item.id}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="sort-note" title="Ordenados de más reciente a más antiguo">
              <ArrowDownWideNarrow size={14} strokeWidth={2} aria-hidden="true" />
              Recientes
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
