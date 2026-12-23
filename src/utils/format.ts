const numberFmt = new Intl.NumberFormat('es-ES');

const timeFmt = new Intl.DateTimeFormat('es-ES', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const dayMonthFmt = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
});

const fullDateFmt = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatNumber(value: number): string {
  return numberFmt.format(value);
}

export function formatDecimal(value: number, digits = 2): string {
  return value.toFixed(digits).replace('.', ',');
}

export function sameDay(a: number, b: number): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

/** Hora para la lista: HH:mm si es de hoy, «Ayer» si fue ayer, «12 dic» si es de este año. */
export function formatListTime(timestamp: number, now = Date.now()): string {
  if (sameDay(timestamp, now)) return timeFmt.format(timestamp).replace(':', ':');
  if (sameDay(timestamp, now - 24 * 3600 * 1000)) return 'Ayer';
  const date = new Date(timestamp);
  const current = new Date(now);
  const base = dayMonthFmt.format(timestamp).replace('.', '');
  if (date.getFullYear() === current.getFullYear()) return base;
  return `${base} ${String(date.getFullYear()).slice(2)}`;
}

export function formatFullDate(timestamp: number): string {
  return fullDateFmt.format(timestamp);
}

/** Texto corto tipo «hace 12 min», «hace 3 h», «ayer», «hace 4 días». */
export function formatRelative(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'ahora mismo';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  if (sameDay(timestamp, now - 24 * 3600 * 1000)) return 'ayer';
  const days = Math.floor(hours / 24);
  if (days < 30) return `hace ${days} días`;
  return `el ${dayMonthFmt.format(timestamp).replace('.', '')}`;
}

export function formatCountLabel(count: number, singular: string, plural: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function parseRecipient(input: string): { name: string; email: string } {
  const trimmed = input.trim();
  const match = trimmed.match(/^(.*?)<([^>]+)>$/);
  if (match) {
    const name = match[1].trim().replace(/^["']|["']$/g, '') || match[2].trim();
    return { name: name || match[2].trim(), email: match[2].trim() };
  }
  if (trimmed.includes('@')) {
    const local = trimmed.split('@')[0];
    const name = local
      .split(/[._-]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
    return { name: name || trimmed, email: trimmed };
  }
  return { name: trimmed || 'Sin destinatario', email: '' };
}
