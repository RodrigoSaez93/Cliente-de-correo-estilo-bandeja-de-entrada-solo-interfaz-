export type FolderId = 'inbox' | 'sent' | 'drafts' | 'archived' | 'spam' | 'trash';
export type NavFolderId = FolderId | 'starred';

export type LabelId =
  | 'trabajo'
  | 'diseno'
  | 'finanzas'
  | 'personal'
  | 'viajes'
  | 'comunidad'
  | 'alertas';

export type FilterId = 'all' | 'unread' | 'starred' | 'attachments';

export type AttachmentKind = 'pdf' | 'sheet' | 'image' | 'doc' | 'design' | 'calendar';

export interface Sender {
  name: string;
  email: string;
  tone: number;
}

export interface Attachment {
  name: string;
  size: string;
  kind: AttachmentKind;
}

export interface Message {
  id: string;
  folder: FolderId;
  sender: Sender;
  recipientName?: string;
  recipientEmail?: string;
  subject: string;
  snippet: string;
  paragraphs: string[];
  timestamp: number;
  unread: boolean;
  starred: boolean;
  labels: LabelId[];
  attachments: Attachment[];
}

export type ActionType = 'archive' | 'trash' | 'read' | 'unread' | 'star' | 'unstar';

export interface UndoSnapshot {
  messages: Array<{
    id: string;
    folder: FolderId;
    unread: boolean;
    starred: boolean;
  }>;
  activeId: string | null;
  openedId: string | null;
  selectedIds: string[];
  anchorId: string | null;
}
