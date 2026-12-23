import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { Sidebar, type SidebarCounts } from './components/Sidebar';
import { ListHeader } from './components/ListHeader';
import {
  OVERSCAN,
  ROW_HEIGHT,
  VirtualMessageList,
  type VirtualListHandle,
} from './components/VirtualMessageList';
import { ReaderPane } from './components/ReaderPane';
import {
  EmptyState,
  ErrorWorkspace,
  LoadingWorkspace,
  type EmptyKind,
} from './components/States';
import {
  ComposeModal,
  PerfPanel,
  ShortcutsModal,
  UndoToast,
  type BenchState,
  type ComposeDraft,
  type ToastIcon,
  type ToastState,
} from './components/Overlays';
import { ACCOUNT, LABELS, LABEL_BY_ID, buildMailbox, normalizeText } from './data/mailbox';
import type {
  ActionType,
  Attachment,
  FilterId,
  LabelId,
  Message,
  NavFolderId,
  UndoSnapshot,
} from './types';
import { clamp, formatNumber, parseRecipient } from './utils/format';
import { runScrollBenchmark } from './perf/perf';

type Status = 'loading' | 'ready' | 'error';
type DemoState = 'loading' | 'error' | 'ready';

const FOLDER_META: Record<NavFolderId, { title: string; eyebrow: string }> = {
  inbox: { title: 'Bandeja de entrada', eyebrow: 'Buzón' },
  starred: { title: 'Destacados', eyebrow: 'Buzón' },
  sent: { title: 'Enviados', eyebrow: 'Buzón' },
  drafts: { title: 'Borradores', eyebrow: 'Buzón' },
  archived: { title: 'Archivados', eyebrow: 'Carpetas' },
  spam: { title: 'Spam', eyebrow: 'Carpetas' },
  trash: { title: 'Papelera', eyebrow: 'Carpetas' },
};

const FILTER_SUMMARY: Record<Exclude<FilterId, 'all'>, string> = {
  unread: 'No leídos',
  starred: 'Destacados',
  attachments: 'Con archivos',
};

const SEARCH_SUGGESTIONS = ['Marina', 'factura', 'diseño', 'viaje', 'hola'];

function readInitialDemoState(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('estado');
}

function afterFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    let seen = 0;
    const step = () => {
      seen += 1;
      if (seen >= count) resolve();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function needsChange(message: Message, type: ActionType): boolean {
  switch (type) {
    case 'archive':
      return message.folder !== 'archived';
    case 'trash':
      return message.folder !== 'trash';
    case 'read':
      return message.unread;
    case 'unread':
      return !message.unread;
    case 'star':
      return !message.starred;
    case 'unstar':
      return message.starred;
  }
}

function applyChange(message: Message, type: ActionType): Message {
  switch (type) {
    case 'archive':
      return message.folder === 'archived' ? message : { ...message, folder: 'archived' };
    case 'trash':
      return message.folder === 'trash' ? message : { ...message, folder: 'trash' };
    case 'read':
      return message.unread ? { ...message, unread: false } : message;
    case 'unread':
      return !message.unread ? { ...message, unread: true } : message;
    case 'star':
      return message.starred ? message : { ...message, starred: true };
    case 'unstar':
      return !message.starred ? message : { ...message, starred: false };
  }
}

export default function App() {
  /* ----------------------------- estado base ----------------------------- */
  const [status, setStatus] = useState<Status>(() =>
    readInitialDemoState() === 'error' ? 'error' : 'loading',
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesLenRef = useRef(0);
  messagesLenRef.current = messages.length;

  const [folder, setFolder] = useState<NavFolderId>('inbox');
  const [labelFilter, setLabelFilter] = useState<LabelId | null>(null);
  const [filter, setFilter] = useState<FilterId>('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [mobileReaderOpen, setMobileReaderOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [anchorId, setAnchorId] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastSeqRef = useRef(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [compose, setCompose] = useState<ComposeDraft | null>(null);
  const [perfOpen, setPerfOpen] = useState(false);
  const [bench, setBench] = useState<BenchState>({ status: 'idle' });
  const benchRunningRef = useRef(false);

  const listRef = useRef<VirtualListHandle>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const haystackCache = useRef(new WeakMap<Message, string>());

  /* --------------------------- carga inicial ----------------------------- */
  useEffect(() => {
    if (status !== 'loading') return;
    const hasData = messagesLenRef.current > 0;
    const delay = hasData ? 1200 : 1000;
    const timer = window.setTimeout(() => {
      if (messagesLenRef.current === 0) {
        const data = buildMailbox();
        const first = data.messages[0] ?? null;
        setMessages(data.messages);
        setFolder('inbox');
        setLabelFilter(null);
        setFilter('all');
        setQuery('');
        setSelectedIds(new Set());
        setAnchorId(null);
        setActiveId(first?.id ?? null);
        setOpenedId(first?.id ?? null);
        setMobileReaderOpen(false);
      }
      setStatus('ready');
    }, delay);
    return () => window.clearTimeout(timer);
  }, [status]);

  /* --------------------------- datos derivados --------------------------- */
  const counts = useMemo<SidebarCounts | null>(() => {
    if (messages.length === 0) return null;
    const folders: Record<NavFolderId, number> = {
      inbox: 0,
      starred: 0,
      sent: 0,
      drafts: 0,
      archived: 0,
      spam: 0,
      trash: 0,
    };
    const labels = Object.fromEntries(LABELS.map((label) => [label.id, 0])) as Record<LabelId, number>;
    for (const message of messages) {
      folders[message.folder] += 1;
      if (message.starred && (message.folder === 'inbox' || message.folder === 'archived')) {
        folders.starred += 1;
      }
      if (message.folder !== 'spam' && message.folder !== 'trash') {
        for (const label of message.labels) labels[label] += 1;
      }
    }
    return { folders, labels };
  }, [messages]);

  const messageById = useMemo(() => {
    const map = new Map<string, Message>();
    for (const message of messages) map.set(message.id, message);
    return map;
  }, [messages]);

  const getHaystack = useCallback((message: Message): string => {
    const cache = haystackCache.current;
    let haystack = cache.get(message);
    if (haystack === undefined) {
      haystack = normalizeText(
        [
          message.sender.name,
          message.sender.email,
          message.recipientName ?? '',
          message.recipientEmail ?? '',
          message.subject,
          message.snippet,
          message.labels.map((label) => LABEL_BY_ID[label].name).join(' '),
        ].join(' '),
      );
      cache.set(message, haystack);
    }
    return haystack;
  }, []);

  const trimmedQuery = deferredQuery.trim();
  const normalizedQuery = normalizeText(trimmedQuery);
  const searchPending = query !== deferredQuery;

  const matchesView = useCallback(
    (message: Message): boolean => {
      if (labelFilter) {
        if (message.folder === 'spam' || message.folder === 'trash') return false;
        if (!message.labels.includes(labelFilter)) return false;
      } else if (folder === 'starred') {
        if (!message.starred) return false;
        if (message.folder !== 'inbox' && message.folder !== 'archived') return false;
      } else if (message.folder !== folder) {
        return false;
      }

      if (filter === 'unread' && !message.unread) return false;
      if (filter === 'starred' && !message.starred) return false;
      if (filter === 'attachments' && message.attachments.length === 0) return false;
      if (normalizedQuery && !getHaystack(message).includes(normalizedQuery)) return false;
      return true;
    },
    [folder, labelFilter, filter, normalizedQuery, getHaystack],
  );

  const visibleMessages = useMemo(() => messages.filter(matchesView), [messages, matchesView]);
  const visibleRef = useRef(visibleMessages);
  visibleRef.current = visibleMessages;

  const viewKey = `${labelFilter ? `label:${labelFilter}` : `folder:${folder}`}|${filter}|${normalizedQuery}`;
  const viewKeyRef = useRef(viewKey);
  viewKeyRef.current = viewKey;

  const selectedMessages = useMemo(() => {
    const result: Message[] = [];
    for (const id of selectedIds) {
      const message = messageById.get(id);
      if (message) result.push(message);
    }
    return result;
  }, [selectedIds, messageById]);

  const activeMessage = activeId ? messageById.get(activeId) ?? null : null;
  const openedMessage = openedId ? messageById.get(openedId) ?? null : null;
  const allVisibleSelected =
    visibleMessages.length > 0 && visibleMessages.every((message) => selectedIds.has(message.id));
  const someSelected = selectedIds.size > 0 && !allVisibleSelected;
  const readAction: 'read' | 'unread' = selectedMessages.some((message) => message.unread)
    ? 'read'
    : 'unread';
  const starAction: 'star' | 'unstar' = selectedMessages.some((message) => !message.starred)
    ? 'star'
    : 'unstar';
  const canArchiveCurrent = labelFilter !== null || folder !== 'archived';

  const viewTitle = labelFilter ? LABEL_BY_ID[labelFilter].name : FOLDER_META[folder].title;
  const viewEyebrow = labelFilter ? 'Etiqueta' : FOLDER_META[folder].eyebrow;

  let summary: string;
  if (trimmedQuery) {
    summary = `${formatNumber(visibleMessages.length)} ${
      visibleMessages.length === 1 ? 'resultado' : 'resultados'
    } para «${trimmedQuery}»`;
  } else if (filter !== 'all') {
    summary = `${formatNumber(visibleMessages.length)} ${
      visibleMessages.length === 1 ? 'mensaje' : 'mensajes'
    } · ${FILTER_SUMMARY[filter]}`;
  } else {
    summary = `${formatNumber(visibleMessages.length)} ${
      visibleMessages.length === 1 ? 'mensaje' : 'mensajes'
    }`;
  }

  /* ------------------- reset al cambiar de vista/filtro ------------------ */
  const lastViewKeyRef = useRef(viewKey);
  useEffect(() => {
    if (status !== 'ready') {
      lastViewKeyRef.current = viewKey;
      return;
    }
    if (lastViewKeyRef.current === viewKey) return;
    lastViewKeyRef.current = viewKey;
    setSelectedIds(new Set());
    setAnchorId(null);
    setMobileReaderOpen(false);
    setActiveId(visibleRef.current[0]?.id ?? null);
    listRef.current?.scrollToTop();
  }, [viewKey, status]);

  // Si el mensaje enfocado desaparece de la vista (por una acción o por el
  // filtro), llevamos el foco a la primera fila visible.
  useEffect(() => {
    if (status !== 'ready') return;
    if (activeId && visibleMessages.some((message) => message.id === activeId)) return;
    const firstId = visibleMessages[0]?.id ?? null;
    setActiveId((previous) => (previous === firstId ? previous : firstId));
  }, [visibleMessages, activeId, status]);

  /* ------------------------------ toasts --------------------------------- */
  const showToast = useCallback(
    (message: string, options: { icon: ToastIcon; undo?: () => void; duration?: number }) => {
      toastSeqRef.current += 1;
      setToast({
        id: toastSeqRef.current,
        message,
        icon: options.icon,
        undo: options.undo,
        duration: options.duration ?? (options.undo ? 8000 : 2600),
      });
    },
    [],
  );

  const handleUndo = useCallback((current: ToastState) => {
    current.undo?.();
    setToast(null);
  }, []);

  const handleToastExpire = useCallback((id: number) => {
    setToast((previous) => (previous && previous.id === id ? null : previous));
  }, []);

  /* ------------------------- acciones principales ------------------------ */
  const applyAction = useCallback(
    (ids: string[], type: ActionType) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const affected = messages.filter(
        (message) => idSet.has(message.id) && needsChange(message, type),
      );
      if (affected.length === 0) return;

      const affectedIds = new Set(affected.map((message) => message.id));
      const snapshotMessages: UndoSnapshot['messages'] = affected.map((message) => ({
        id: message.id,
        folder: message.folder,
        unread: message.unread,
        starred: message.starred,
      }));
      const snapshotViewKey = viewKeyRef.current;
      const snapshot: UndoSnapshot = {
        messages: snapshotMessages,
        activeId,
        openedId,
        selectedIds: [...selectedIds],
        anchorId,
      };

      const leavingIds = new Set<string>();
      for (const message of visibleMessages) {
        if (!affectedIds.has(message.id)) continue;
        if (!matchesView(applyChange(message, type))) leavingIds.add(message.id);
      }

      let nextActive = activeId;
      if (activeId && leavingIds.has(activeId)) {
        let first = -1;
        let last = -1;
        for (let i = 0; i < visibleMessages.length; i++) {
          if (leavingIds.has(visibleMessages[i].id)) {
            if (first === -1) first = i;
            last = i;
          }
        }
        let candidate: Message | undefined;
        for (let i = last + 1; i < visibleMessages.length; i++) {
          if (!leavingIds.has(visibleMessages[i].id)) {
            candidate = visibleMessages[i];
            break;
          }
        }
        if (!candidate) {
          for (let i = first - 1; i >= 0; i--) {
            if (!leavingIds.has(visibleMessages[i].id)) {
              candidate = visibleMessages[i];
              break;
            }
          }
        }
        nextActive = candidate?.id ?? null;
      }
      const nextOpened = openedId && leavingIds.has(openedId) ? null : openedId;
      if (nextOpened === null) setMobileReaderOpen(false);

      setMessages((previous) =>
        previous.map((message) =>
          affectedIds.has(message.id) ? applyChange(message, type) : message,
        ),
      );
      setActiveId(nextActive);
      setOpenedId(nextOpened);
      setSelectedIds(new Set());
      setAnchorId(null);

      const n = affected.length;
      const plural = n === 1;
      const copy: Record<ActionType, { message: string; icon: ToastIcon }> = {
        archive: {
          icon: 'archive',
          message: plural ? '1 mensaje archivado' : `${formatNumber(n)} mensajes archivados`,
        },
        trash: {
          icon: 'trash',
          message: plural ? '1 mensaje eliminado' : `${formatNumber(n)} mensajes eliminados`,
        },
        read: {
          icon: 'read',
          message: plural
            ? '1 mensaje marcado como leído'
            : `${formatNumber(n)} mensajes marcados como leídos`,
        },
        unread: {
          icon: 'unread',
          message: plural
            ? '1 mensaje marcado como no leído'
            : `${formatNumber(n)} mensajes marcados como no leídos`,
        },
        star: {
          icon: 'star',
          message: plural ? '1 mensaje destacado' : `${formatNumber(n)} mensajes destacados`,
        },
        unstar: {
          icon: 'unstar',
          message: plural
            ? '1 mensaje ya no está destacado'
            : `${formatNumber(n)} mensajes ya no están destacados`,
        },
      };

      const undo = () => {
        const snapshotById = new Map(snapshotMessages.map((item) => [item.id, item]));
        setMessages((previous) =>
          previous.map((message) => {
            const snap = snapshotById.get(message.id);
            if (!snap) return message;
            if (
              message.folder === snap.folder &&
              message.unread === snap.unread &&
              message.starred === snap.starred
            ) {
              return message;
            }
            return {
              ...message,
              folder: snap.folder,
              unread: snap.unread,
              starred: snap.starred,
            };
          }),
        );

        if (viewKeyRef.current === snapshotViewKey) {
          setActiveId(snapshot.activeId);
          setOpenedId(snapshot.openedId);
          setSelectedIds(new Set(snapshot.selectedIds));
          setAnchorId(snapshot.anchorId);
        }
      };

      showToast(copy[type].message, { icon: copy[type].icon, undo, duration: 8000 });
    },
    [
      messages,
      visibleMessages,
      activeId,
      openedId,
      selectedIds,
      anchorId,
      matchesView,
      showToast,
    ],
  );

  const openMessage = useCallback(
    (id: string) => {
      const message = messageById.get(id);
      if (!message) return;
      setActiveId(id);
      setOpenedId(id);
      setMobileReaderOpen(true);
      setSelectedIds(new Set());
      setAnchorId(null);
      setMobileSidebarOpen(false);
      if (message.unread) {
        setMessages((previous) =>
          previous.map((item) =>
            item.id === id && item.unread ? { ...item, unread: false } : item,
          ),
        );
      }
    },
    [messageById],
  );

  const closeReader = useCallback(() => {
    setOpenedId(null);
    setMobileReaderOpen(false);
    setSelectedIds(new Set());
    setAnchorId(null);
  }, []);

  const applyRangeSelection = useCallback(
    (anchor: string, target: string) => {
      const anchorIndex = visibleMessages.findIndex((message) => message.id === anchor);
      const targetIndex = visibleMessages.findIndex((message) => message.id === target);
      if (anchorIndex < 0 || targetIndex < 0) {
        setSelectedIds(new Set([target]));
        return;
      }
      const from = Math.min(anchorIndex, targetIndex);
      const to = Math.max(anchorIndex, targetIndex);
      const next = new Set<string>();
      for (let i = from; i <= to; i++) next.add(visibleMessages[i].id);
      setSelectedIds(next);
    },
    [visibleMessages],
  );

  const toggleSelection = useCallback(
    (id: string) => {
      const next = new Set(selectedIds);
      if (next.has(id)) {
        next.delete(id);
        if (next.size === 0) setAnchorId(null);
        else if (anchorId === id) setAnchorId(next.values().next().value ?? null);
      } else {
        next.add(id);
        if (selectedIds.size === 0) setAnchorId(id);
      }
      setSelectedIds(next);
    },
    [selectedIds, anchorId],
  );

  const resolveAnchor = useCallback(
    (fallback: string): string => {
      if (anchorId && visibleMessages.some((message) => message.id === anchorId)) return anchorId;
      if (activeId && visibleMessages.some((message) => message.id === activeId)) return activeId;
      return fallback;
    },
    [anchorId, activeId, visibleMessages],
  );

  const handleRowClick = useCallback(
    (id: string, event: ReactMouseEvent) => {
      if (event.shiftKey) {
        event.preventDefault();
        const anchor = resolveAnchor(id);
        setAnchorId(anchor);
        applyRangeSelection(anchor, id);
        setActiveId(id);
      } else if (event.metaKey || event.ctrlKey) {
        event.preventDefault();
        toggleSelection(id);
        setActiveId(id);
      } else {
        openMessage(id);
      }
    },
    [resolveAnchor, applyRangeSelection, toggleSelection, openMessage],
  );

  const handleCheckboxClick = useCallback(
    (id: string, event: ReactMouseEvent) => {
      event.stopPropagation();
      event.preventDefault();
      if (event.shiftKey) {
        const anchor = resolveAnchor(id);
        setAnchorId(anchor);
        applyRangeSelection(anchor, id);
      } else {
        toggleSelection(id);
      }
      setActiveId(id);
    },
    [resolveAnchor, applyRangeSelection, toggleSelection],
  );

  const handleStarClick = useCallback(
    (id: string, nextStarred: boolean) => {
      applyAction([id], nextStarred ? 'star' : 'unstar');
    },
    [applyAction],
  );

  const handleArchive = useCallback(
    (id: string) => applyAction([id], 'archive'),
    [applyAction],
  );

  const handleTrash = useCallback((id: string) => applyAction([id], 'trash'), [applyAction]);

  const handleToggleReadMessage = useCallback(
    (message: Message) => applyAction([message.id], message.unread ? 'read' : 'unread'),
    [applyAction],
  );

  const handleToggleStarMessage = useCallback(
    (message: Message, nextStarred: boolean) =>
      applyAction([message.id], nextStarred ? 'star' : 'unstar'),
    [applyAction],
  );

  const handleBulkAction = useCallback(
    (type: ActionType) => applyAction([...selectedIds], type),
    [applyAction, selectedIds],
  );

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setAnchorId(null);
  }, []);

  const selectAllVisible = useCallback(() => {
    if (visibleMessages.length === 0) return;
    const allSelected = visibleMessages.every((message) => selectedIds.has(message.id));
    if (allSelected) {
      setSelectedIds(new Set());
      setAnchorId(null);
    } else {
      setSelectedIds(new Set(visibleMessages.map((message) => message.id)));
      setAnchorId(visibleMessages[0].id);
    }
  }, [visibleMessages, selectedIds]);

  const toggleSelectActive = useCallback(() => {
    if (activeId) toggleSelection(activeId);
  }, [activeId, toggleSelection]);

  const moveActive = useCallback(
    (delta: number, extend: boolean) => {
      if (visibleMessages.length === 0) return;
      const currentIndex = activeId
        ? visibleMessages.findIndex((message) => message.id === activeId)
        : -1;
      const baseIndex = currentIndex >= 0 ? currentIndex : delta > 0 ? -1 : 0;
      const targetIndex = clamp(baseIndex + delta, 0, visibleMessages.length - 1);
      const target = visibleMessages[targetIndex];
      if (!target) return;

      if (extend) {
        const anchor = resolveAnchor(target.id);
        setAnchorId(anchor);
        applyRangeSelection(anchor, target.id);
        setActiveId(target.id);
      } else {
        setActiveId(target.id);
        setSelectedIds(new Set());
        setAnchorId(null);
      }
      listRef.current?.scrollToIndex(targetIndex, 'nearest');
    },
    [visibleMessages, activeId, resolveAnchor, applyRangeSelection],
  );

  /* --------------------------- navegación vista -------------------------- */
  const handleSelectFolder = useCallback(
    (next: NavFolderId) => {
      setMobileSidebarOpen(false);
      setMenuOpen(false);
      const same = !labelFilter && folder === next;
      if (same) {
        setFilter('all');
        setQuery('');
        setSelectedIds(new Set());
        setAnchorId(null);
        setOpenedId(null);
        setMobileReaderOpen(false);
        setActiveId(visibleMessages[0]?.id ?? null);
        listRef.current?.scrollToTop();
        return;
      }
      setLabelFilter(null);
      setFolder(next);
      setFilter('all');
      setQuery('');
      setOpenedId(null);
      setMobileReaderOpen(false);
    },
    [folder, labelFilter, visibleMessages],
  );

  const handleSelectLabel = useCallback(
    (label: LabelId) => {
      setMobileSidebarOpen(false);
      setMenuOpen(false);
      const same = labelFilter === label;
      if (same) {
        setFilter('all');
        setQuery('');
        setSelectedIds(new Set());
        setAnchorId(null);
        setOpenedId(null);
        setMobileReaderOpen(false);
        setActiveId(visibleMessages[0]?.id ?? null);
        listRef.current?.scrollToTop();
        return;
      }
      setFolder('inbox');
      setLabelFilter(label);
      setFilter('all');
      setQuery('');
      setOpenedId(null);
      setMobileReaderOpen(false);
    },
    [labelFilter, visibleMessages],
  );

  const handleFilterChange = useCallback(
    (next: FilterId) => {
      if (next === filter) {
        listRef.current?.scrollToTop();
        setActiveId(visibleMessages[0]?.id ?? null);
        return;
      }
      setFilter(next);
    },
    [filter, visibleMessages],
  );

  const handleSearchEscape = useCallback(() => {
    if (query) setQuery('');
    else searchInputRef.current?.blur();
  }, [query]);

  const handleSearchEnter = useCallback(() => {
    searchInputRef.current?.blur();
    const first = visibleMessages[0];
    if (first) openMessage(first.id);
  }, [visibleMessages, openMessage]);

  const handleRefresh = useCallback(() => {
    setMenuOpen(false);
    setPerfOpen(false);
    setToast(null);
    setStatus('loading');
  }, []);

  const handleRetry = useCallback(() => {
    setToast(null);
    setStatus('loading');
  }, []);

  const enterDemoState = useCallback(
    (next: DemoState) => {
      setMenuOpen(false);
      setPerfOpen(false);
      if (next === 'loading') {
        setToast(null);
        setStatus('loading');
        return;
      }
      if (next === 'error') {
        setToast(null);
        setStatus('error');
        return;
      }
      if (messages.length === 0) {
        const data = buildMailbox();
        const first = data.messages[0] ?? null;
        setMessages(data.messages);
        setActiveId(first?.id ?? null);
        setOpenedId(first?.id ?? null);
      }
      setStatus('ready');
    },
    [messages.length],
  );

  /* --------------------------- redactar / adjuntos ----------------------- */
  const openComposeNew = useCallback(() => {
    setMenuOpen(false);
    setMobileSidebarOpen(false);
    setCompose({ mode: 'new', to: '', subject: '', body: '' });
  }, []);

  const handleReply = useCallback((message: Message) => {
    const outgoing = message.folder === 'sent' || message.folder === 'drafts';
    const to = outgoing
      ? `${message.recipientName ?? ''} <${message.recipientEmail ?? ''}>`.trim()
      : `${message.sender.name} <${message.sender.email}>`;
    const subject = /^re:/i.test(message.subject) ? message.subject : `Re: ${message.subject}`;
    const quote = message.paragraphs
      .map((paragraph) => paragraph.replace(/\n+/g, ' '))
      .join(' ')
      .slice(0, 260);
    setCompose({
      mode: 'reply',
      to,
      subject,
      body: `\n\n\nEl ${new Date(message.timestamp).toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'long',
      })}, ${message.sender.name} escribió:\n> ${quote}${quote.length >= 260 ? '…' : ''}`,
    });
  }, []);

  const handleForward = useCallback((message: Message) => {
    const subject = /^(fwd|rv):/i.test(message.subject) ? message.subject : `Fwd: ${message.subject}`;
    const quote = message.paragraphs
      .map((paragraph) => paragraph.replace(/\n+/g, ' '))
      .join(' ')
      .slice(0, 260);
    setCompose({
      mode: 'forward',
      to: '',
      subject,
      body: `\n\n\n---------- Mensaje reenviado ----------\nDe: ${message.sender.name} <${message.sender.email}>\nAsunto: ${message.subject}\n\n> ${quote}${quote.length >= 260 ? '…' : ''}`,
    });
  }, []);

  const handleDownload = useCallback(
    (attachment: Attachment) => {
      showToast(`Descarga simulada de «${attachment.name}»`, { icon: 'info', duration: 2400 });
    },
    [showToast],
  );

  const handleSend = useCallback(
    (payload: { to: string; subject: string; body: string }) => {
      const recipient = parseRecipient(payload.to);
      const now = Date.now();
      const subject = payload.subject || '(sin asunto)';
      const paragraphs = payload.body
        .split(/\n{2,}/)
        .map((part) => part.trim())
        .filter(Boolean);
      const flat = payload.body.replace(/\s+/g, ' ').trim();
      const newMessage: Message = {
        id: `se-local-${now}`,
        folder: 'sent',
        sender: { name: ACCOUNT.name, email: ACCOUNT.email, tone: ACCOUNT.tone },
        recipientName: recipient.name,
        recipientEmail: recipient.email,
        subject,
        snippet: flat.length > 148 ? `${flat.slice(0, 147).trimEnd()}…` : flat,
        paragraphs: paragraphs.length > 0 ? paragraphs : [payload.body],
        timestamp: now,
        unread: false,
        starred: false,
        labels: [],
        attachments: [],
      };
      setMessages((previous) => [newMessage, ...previous]);
      setCompose(null);
      showToast(`Mensaje enviado a ${recipient.name}`, { icon: 'send', duration: 2800 });
    },
    [showToast],
  );

  /* ---------------------- monitor de rendimiento ------------------------- */
  const togglePerf = useCallback(() => {
    setMenuOpen(false);
    setPerfOpen((previous) => !previous);
  }, []);

  const runBenchmark = useCallback(async () => {
    if (benchRunningRef.current || status !== 'ready') return;
    benchRunningRef.current = true;
    try {
      setMenuOpen(false);
      setMobileSidebarOpen(false);
      setSelectedIds(new Set());
      setAnchorId(null);
      setOpenedId(null);
      setMobileReaderOpen(false);
      setFolder('inbox');
      setLabelFilter(null);
      setFilter('all');
      setQuery('');
      const firstInbox = messages.find((message) => message.folder === 'inbox');
      setActiveId(firstInbox?.id ?? null);

      await afterFrames(4);
      await new Promise((resolve) => window.setTimeout(resolve, 30));

      const scrollEl = listRef.current?.getScrollElement();
      const rows = visibleRef.current.length;
      if (!scrollEl || rows === 0) {
        showToast('No hay mensajes en la bandeja para medir el scroll.', {
          icon: 'info',
          duration: 3000,
        });
        return;
      }

      const startedAt = performance.now();
      setBench({ status: 'running', startedAt });
      const result = await runScrollBenchmark(scrollEl, {
        totalRows: rows,
        overscan: OVERSCAN,
        rowHeight: ROW_HEIGHT,
      });
      setBench({ status: 'done', result });
    } catch (error) {
      console.error('No se pudo completar la prueba de scroll', error);
      setBench({ status: 'idle' });
      showToast('La prueba de scroll no pudo completarse.', { icon: 'info', duration: 3000 });
    } finally {
      benchRunningRef.current = false;
    }
  }, [status, messages, showToast]);

  /* -------------------------- teclado global ----------------------------- */
  const keyHandlerRef = useRef<(event: KeyboardEvent) => void>(() => undefined);
  keyHandlerRef.current = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    const isEditing = Boolean(
      target?.closest('input, textarea, select, [contenteditable="true"]'),
    );

    if (shortcutsOpen) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShortcutsOpen(false);
      }
      return;
    }
    if (compose) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setCompose(null);
      }
      return;
    }
    if (isEditing) return;

    if (event.key === 'Escape') {
      if (menuOpen) {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (mobileSidebarOpen) {
        setMobileSidebarOpen(false);
        return;
      }
      if (bench.status === 'running') return;
      if (selectedIds.size > 0) {
        event.preventDefault();
        clearSelection();
        return;
      }
      if (query) {
        event.preventDefault();
        setQuery('');
        return;
      }
      if (openedId) {
        event.preventDefault();
        closeReader();
        return;
      }
      if (perfOpen) {
        event.preventDefault();
        setPerfOpen(false);
      }
      return;
    }

    if (status !== 'ready' || bench.status === 'running') return;

    if (menuOpen) {
      setMenuOpen(false);
      return;
    }

    if (event.metaKey || event.ctrlKey) {
      const modifierKey = event.key.toLowerCase();
      if (modifierKey === 'a') {
        event.preventDefault();
        selectAllVisible();
      } else if (modifierKey === 'z' && toast?.undo) {
        event.preventDefault();
        handleUndo(toast);
      }
      return;
    }
    if (event.altKey) return;

    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const wantsHelp = event.key === '?' || (event.key === '/' && event.shiftKey);

    if (wantsHelp) {
      event.preventDefault();
      setShortcutsOpen(true);
      return;
    }
    if (key === '/') {
      event.preventDefault();
      setMobileSidebarOpen(false);
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
      return;
    }
    if (key === 'j' || event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1, event.shiftKey);
      return;
    }
    if (key === 'k' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1, event.shiftKey);
      return;
    }
    if (event.key === 'Enter') {
      // Si el foco está en un botón (barra de herramientas, filtros, menú…),
      // Enter debe activar ese botón, no abrir el mensaje enfocado.
      if (target?.closest('button, a, [role="button"], [role="menuitem"], [role="checkbox"]')) return;
      event.preventDefault();
      if (activeId) openMessage(activeId);
      return;
    }
    if (key === 'e') {
      event.preventDefault();
      const ids = selectedIds.size > 0 ? [...selectedIds] : activeId ? [activeId] : [];
      applyAction(ids, 'archive');
      return;
    }
    if (key === '#') {
      event.preventDefault();
      const ids = selectedIds.size > 0 ? [...selectedIds] : activeId ? [activeId] : [];
      applyAction(ids, 'trash');
      return;
    }
    if (key === 'r' || key === 'u') {
      event.preventDefault();
      if (selectedIds.size > 0) applyAction([...selectedIds], readAction);
      else if (activeMessage) applyAction([activeMessage.id], activeMessage.unread ? 'read' : 'unread');
      return;
    }
    if (key === 's') {
      event.preventDefault();
      if (selectedIds.size > 0) applyAction([...selectedIds], starAction);
      else if (activeMessage) applyAction([activeMessage.id], activeMessage.starred ? 'unstar' : 'star');
      return;
    }
    if (key === 'x') {
      event.preventDefault();
      toggleSelectActive();
      return;
    }
    if (key === 'z') {
      if (toast?.undo) {
        event.preventDefault();
        handleUndo(toast);
      }
      return;
    }
    if (key === 'c') {
      event.preventDefault();
      openComposeNew();
    }
  };

  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyHandlerRef.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  /* --------------------------- estados vacíos ---------------------------- */
  const renderEmpty = () => {
    const common = { title: '', eyebrow: '', description: '', actionLabel: '', onAction: () => undefined } as {
      kind: EmptyKind;
      eyebrow: string;
      title: string;
      description: ReactNode;
      actionLabel: string;
      onAction: () => void;
      secondaryLabel?: string;
      onSecondary?: () => void;
      children?: ReactNode;
    };

    if (trimmedQuery) {
      return (
        <EmptyState
          {...common}
          kind="search"
          eyebrow="Sin resultados"
          title={`Sin resultados para «${trimmedQuery}»`}
          description={
            <>
              No hay correos que coincidan en <strong>{viewTitle}</strong>. Prueba con otro nombre,
              asunto o etiqueta.
            </>
          }
          actionLabel="Limpiar búsqueda"
          onAction={() => {
            setQuery('');
            searchInputRef.current?.focus();
          }}
          secondaryLabel={filter !== 'all' ? 'Quitar filtros' : undefined}
          onSecondary={
            filter !== 'all'
              ? () => {
                  setQuery('');
                  setFilter('all');
                }
              : undefined
          }
        >
          <div className="empty-suggestions">
            <span>Prueba con</span>
            {SEARCH_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuery(suggestion)}
                data-testid={`search-suggestion-${suggestion}`}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </EmptyState>
      );
    }

    if (filter !== 'all') {
      const copy: Record<Exclude<FilterId, 'all'>, { title: string; description: string }> = {
        unread: {
          title: 'Todo al día por aquí',
          description: `No hay mensajes sin leer en ${viewTitle}. Puedes respirar tranquila.`,
        },
        starred: {
          title: 'Ningún destacado en esta vista',
          description: `No hay mensajes destacados en ${viewTitle}. Pulsa S sobre un correo para guardarlo aquí.`,
        },
        attachments: {
          title: 'Sin archivos adjuntos en esta vista',
          description: `No hay mensajes con adjuntos en ${viewTitle}. Prueba a quitar el filtro para verlos todos.`,
        },
      };
      return (
        <EmptyState
          {...common}
          kind="filter"
          eyebrow="Filtro sin resultados"
          title={copy[filter].title}
          description={copy[filter].description}
          actionLabel="Ver todos los mensajes"
          onAction={() => setFilter('all')}
        />
      );
    }

    if (labelFilter) {
      const label = LABEL_BY_ID[labelFilter];
      return (
        <EmptyState
          {...common}
          kind="folder"
          eyebrow={`Etiqueta · ${label.name}`}
          title={`Nada etiquetado como «${label.name}»`}
          description="Cuando etiquetes un correo con esta etiqueta, aparecerá aquí junto al resto."
          actionLabel="Volver a la bandeja de entrada"
          onAction={() => handleSelectFolder('inbox')}
        />
      );
    }

    if (folder === 'trash') {
      return (
        <EmptyState
          {...common}
          kind="trash"
          eyebrow="Papelera"
          title="Papelera vacía"
          description="Nada que lamentar. Aquí llegarán los correos que elimines y podrás recuperarlos durante 30 días."
          actionLabel="Volver a la bandeja de entrada"
          onAction={() => handleSelectFolder('inbox')}
        />
      );
    }

    if (folder === 'archived') {
      return (
        <EmptyState
          {...common}
          kind="folder"
          eyebrow="Archivados"
          title="Nada archivado todavía"
          description="Cuando archives un correo con E o desde la barra de acciones, lo encontrarás aquí, fuera de tu camino."
          actionLabel="Ir a la bandeja de entrada"
          onAction={() => handleSelectFolder('inbox')}
        />
      );
    }

    if (folder === 'starred') {
      return (
        <EmptyState
          {...common}
          kind="folder"
          eyebrow="Destacados"
          title="Aún no hay favoritos"
          description="Pulsa S sobre cualquier mensaje para guardarlo aquí. Los destacados aparecen tanto en su carpeta como en esta vista."
          actionLabel="Ver la bandeja de entrada"
          onAction={() => handleSelectFolder('inbox')}
        />
      );
    }

    if (folder === 'spam') {
      return (
        <EmptyState
          {...common}
          kind="folder"
          eyebrow="Spam"
          title="Sin spam a la vista"
          description="Buenas noticias: no hay nada sospechoso por aquí. Si algo se cuela, podrás moverlo a la papelera."
          actionLabel="Volver a la bandeja de entrada"
          onAction={() => handleSelectFolder('inbox')}
        />
      );
    }

    if (folder === 'sent') {
      return (
        <EmptyState
          {...common}
          kind="folder"
          eyebrow="Enviados"
          title="Aún no has enviado nada"
          description="Los mensajes que envíes se guardarán aquí. Pulsa C para estrenar tu bandeja de salida."
          actionLabel="Redactar un mensaje"
          onAction={openComposeNew}
        />
      );
    }

    if (folder === 'drafts') {
      return (
        <EmptyState
          {...common}
          kind="folder"
          eyebrow="Borradores"
          title="No tienes borradores"
          description="Todo lo que empieces a escribir y no envíes quedará guardado aquí."
          actionLabel="Redactar un mensaje"
          onAction={openComposeNew}
        />
      );
    }

    return (
      <EmptyState
        {...common}
        kind="folder"
        eyebrow="Bandeja de entrada"
        title="Bandeja vacía, mente clara"
        description="Has archivado todos los mensajes de la bandeja. Puedes recuperarlos desde Archivados cuando los necesites."
        actionLabel="Ver archivados"
        onAction={() => handleSelectFolder('archived')}
      />
    );
  };

  /* -------------------------------- render ------------------------------- */
  return (
    <div className={`app ${bench.status === 'running' ? 'is-benchmarking' : ''}`}>
      <Sidebar
        folder={folder}
        labelFilter={labelFilter}
        counts={counts}
        status={status}
        menuOpen={menuOpen}
        mobileOpen={mobileSidebarOpen}
        onToggleMenu={() => setMenuOpen((previous) => !previous)}
        onCloseMenu={() => setMenuOpen(false)}
        onSelectFolder={handleSelectFolder}
        onSelectLabel={handleSelectLabel}
        onCompose={openComposeNew}
        onDemoState={enterDemoState}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="main-area" data-status={status}>
        {status === 'loading' && <LoadingWorkspace />}
        {status === 'error' && <ErrorWorkspace onRetry={handleRetry} />}

        {status === 'ready' && (
          <>
            <section className="list-pane" aria-label={`Lista de ${viewTitle}`}>
              <ListHeader
                title={viewTitle}
                eyebrow={viewEyebrow}
                summary={summary}
                query={query}
                searchPending={searchPending}
                searchInputRef={searchInputRef}
                filter={filter}
                selectedCount={selectedIds.size}
                allVisibleSelected={allVisibleSelected}
                someSelected={someSelected}
                readAction={readAction}
                starAction={starAction}
                showArchive={canArchiveCurrent}
                onQueryChange={setQuery}
                onSearchEscape={handleSearchEscape}
                onSearchEnter={handleSearchEnter}
                onFilterChange={handleFilterChange}
                onToggleSelectAll={selectAllVisible}
                onClearSelection={clearSelection}
                onBulkAction={handleBulkAction}
                onRefresh={handleRefresh}
                onOpenShortcuts={() => setShortcutsOpen(true)}
                onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              />

              {visibleMessages.length > 0 ? (
                <VirtualMessageList
                  ref={listRef}
                  items={visibleMessages}
                  activeId={activeId}
                  openedId={openedId}
                  selectedIds={selectedIds}
                  perfOpen={perfOpen}
                  onRowClick={handleRowClick}
                  onCheckboxClick={handleCheckboxClick}
                  onStarClick={handleStarClick}
                  onTogglePerf={togglePerf}
                />
              ) : (
                renderEmpty()
              )}

              {perfOpen && (
                <PerfPanel bench={bench} onRun={runBenchmark} onClose={() => setPerfOpen(false)} />
              )}
            </section>

            <ReaderPane
              message={openedMessage}
              selectedMessages={selectedMessages}
              canArchive={canArchiveCurrent}
              mobileOpen={mobileReaderOpen}
              onClose={closeReader}
              onClearSelection={clearSelection}
              onArchive={handleArchive}
              onTrash={handleTrash}
              onToggleRead={handleToggleReadMessage}
              onToggleStar={handleToggleStarMessage}
              onReply={handleReply}
              onForward={handleForward}
              onDownload={handleDownload}
              onBulkAction={handleBulkAction}
            />
          </>
        )}

        {toast && <UndoToast toast={toast} onUndo={handleUndo} onExpire={handleToastExpire} />}
      </main>

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}
      {compose && (
        <ComposeModal draft={compose} onClose={() => setCompose(null)} onSend={handleSend} />
      )}
    </div>
  );
}
