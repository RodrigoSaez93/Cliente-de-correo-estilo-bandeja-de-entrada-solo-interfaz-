import {
  Archive,
  Check,
  ChevronDown,
  CloudOff,
  FilePenLine,
  Inbox,
  LoaderCircle,
  PenLine,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { LabelId, NavFolderId } from '../types';
import { ACCOUNT, LABELS, initialsOf } from '../data/mailbox';
import { formatNumber } from '../utils/format';

export interface SidebarCounts {
  folders: Record<NavFolderId, number>;
  labels: Record<LabelId, number>;
}

interface SidebarProps {
  folder: NavFolderId;
  labelFilter: LabelId | null;
  counts: SidebarCounts | null;
  status: 'loading' | 'ready' | 'error';
  menuOpen: boolean;
  mobileOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onSelectFolder: (folder: NavFolderId) => void;
  onSelectLabel: (label: LabelId) => void;
  onCompose: () => void;
  onDemoState: (state: 'loading' | 'error' | 'ready') => void;
  onCloseMobile: () => void;
}

const PRIMARY_NAV: Array<{ id: NavFolderId; label: string; icon: typeof Inbox }> = [
  { id: 'inbox', label: 'Bandeja de entrada', icon: Inbox },
  { id: 'starred', label: 'Destacados', icon: Star },
  { id: 'sent', label: 'Enviados', icon: Send },
  { id: 'drafts', label: 'Borradores', icon: FilePenLine },
];

const SECONDARY_NAV: Array<{ id: NavFolderId; label: string; icon: typeof Inbox }> = [
  { id: 'archived', label: 'Archivados', icon: Archive },
  { id: 'spam', label: 'Spam', icon: ShieldAlert },
  { id: 'trash', label: 'Papelera', icon: Trash2 },
];

function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="brand-mark">
      <rect width="40" height="40" rx="11" fill="#E8663C" />
      <path
        d="M7.5 17.2c5-5.8 9.4-5.8 13.8-1.2s8.8 4.5 13.2-1.1"
        fill="none"
        stroke="#FBF6EA"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M7.5 25.8c5-5.8 9.4-5.8 13.8-1.2s8.8 4.5 13.2-1.1"
        fill="none"
        stroke="#FBF6EA"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity=".58"
      />
    </svg>
  );
}

function CountBadge({
  value,
  loading,
  active,
  testId,
}: {
  value: number;
  loading: boolean;
  active: boolean;
  testId: string;
}) {
  if (loading) return <span className="nav-count-skeleton shimmer" aria-hidden="true" />;
  return (
    <span className={`nav-count ${active ? 'is-active' : ''}`} data-testid={testId}>
      {formatNumber(value)}
    </span>
  );
}

export function Sidebar({
  folder,
  labelFilter,
  counts,
  status,
  menuOpen,
  mobileOpen,
  onToggleMenu,
  onCloseMenu,
  onSelectFolder,
  onSelectLabel,
  onCompose,
  onDemoState,
  onCloseMobile,
}: SidebarProps) {
  const loading = status === 'loading' || counts === null;
  const ready = status === 'ready';

  const renderNavItem = (item: (typeof PRIMARY_NAV)[number]) => {
    const Icon = item.icon;
    const active = !labelFilter && folder === item.id;
    return (
      <button
        key={item.id}
        type="button"
        className={`nav-item ${active ? 'is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
        onClick={() => onSelectFolder(item.id)}
        data-testid={`nav-${item.id}`}
        title={item.label}
      >
        <Icon size={17} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
        <span className="nav-label">{item.label}</span>
        <CountBadge
          value={counts?.folders[item.id] ?? 0}
          loading={loading}
          active={active}
          testId={`count-${item.id}`}
        />
      </button>
    );
  };

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Cerrar menú"
          onClick={onCloseMobile}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'is-mobile-open' : ''}`} aria-label="Navegación del correo">
        <div className="brand-row">
          <div className="brand">
            <BrandMark />
            <div className="brand-copy">
              <span className="brand-name">Cauce</span>
              <span className="brand-tag">correo con calma</span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-mobile"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          className="compose-btn"
          onClick={onCompose}
          disabled={!ready}
          data-testid="compose-button"
        >
          <PenLine size={17} strokeWidth={2.2} aria-hidden="true" />
          <span className="compose-label">Redactar</span>
          <kbd className="compose-kbd">C</kbd>
        </button>

        <nav className="sidebar-scroll">
          <div className="nav-section">
            <span className="nav-heading">Buzón</span>
            {PRIMARY_NAV.map(renderNavItem)}
          </div>

          <div className="nav-section">
            <span className="nav-heading">Carpetas</span>
            {SECONDARY_NAV.map(renderNavItem)}
          </div>

          <div className="nav-section">
            <span className="nav-heading">Etiquetas</span>
            {LABELS.map((label) => {
              const active = labelFilter === label.id;
              return (
                <button
                  key={label.id}
                  type="button"
                  className={`nav-item nav-label-item ${active ? 'is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectLabel(label.id)}
                  data-testid={`label-${label.id}`}
                  title={label.name}
                >
                  <span className="label-dot-nav" style={{ background: label.color }} aria-hidden="true" />
                  <span className="nav-label">{label.name}</span>
                  <CountBadge
                    value={counts?.labels[label.id] ?? 0}
                    loading={loading}
                    active={active}
                    testId={`count-label-${label.id}`}
                  />
                </button>
              );
            })}
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="storage">
            <div className="storage-head">
              <span>Almacenamiento</span>
              <span className="storage-value">{loading ? '—' : '6,4 de 15 GB'}</span>
            </div>
            <div className={`storage-bar ${loading ? 'is-loading shimmer' : ''}`} aria-hidden="true">
              {!loading && <span style={{ width: '42.6%' }} />}
            </div>
          </div>

          <div className="profile-wrap">
            <button
              type="button"
              className={`profile-btn ${menuOpen ? 'is-open' : ''}`}
              onClick={onToggleMenu}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              data-testid="account-button"
            >
              <span className="avatar avatar-md tone-1" aria-hidden="true">
                {initialsOf(ACCOUNT.name)}
              </span>
              <span className="profile-copy">
                <span className="profile-name">{ACCOUNT.name}</span>
                <span className="profile-mail">{ACCOUNT.email}</span>
              </span>
              <ChevronDown size={15} className="profile-chevron" aria-hidden="true" />
            </button>

            {menuOpen && (
              <>
                <button
                  type="button"
                  className="menu-scrim"
                  aria-label="Cerrar menú de cuenta"
                  onClick={onCloseMenu}
                  tabIndex={-1}
                />
                <div className="account-menu" role="menu" aria-label="Cuenta y entorno de demostración" data-testid="account-menu">
                  <div className="account-menu-head">
                    <span className="menu-overline">Cuenta</span>
                    <strong>{ACCOUNT.email}</strong>
                  </div>
                  <div className="account-menu-sep" />
                  <span className="menu-overline">Demo · probar estados</span>
                  <button
                    type="button"
                    role="menuitem"
                    className="account-menu-item"
                    onClick={() => onDemoState('loading')}
                    data-testid="demo-loading"
                  >
                    <LoaderCircle size={15} aria-hidden="true" />
                    Ver carga (esqueletos)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="account-menu-item"
                    onClick={() => onDemoState('error')}
                    data-testid="demo-error"
                  >
                    <CloudOff size={15} aria-hidden="true" />
                    Simular error de conexión
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="account-menu-item"
                    onClick={() => onDemoState('ready')}
                    data-testid="demo-ready"
                  >
                    <Check size={15} aria-hidden="true" />
                    Volver a la normalidad
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
