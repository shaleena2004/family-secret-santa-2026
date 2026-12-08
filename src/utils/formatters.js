export function formatBudgetRange(min = 1000, max = 2000, currency = 'LKR') {
  const fmt = (num) => Number(num || 0).toLocaleString('en-LK');
  if (currency === 'LKR') {
    return `Rs. ${fmt(min)} – Rs. ${fmt(max)}`;
  }
  return `${currency} ${fmt(min)} – ${currency} ${fmt(max)}`;
}

export function formatEventDate(isoString) {
  if (!isoString) return 'To be announced';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'To be announced';

  return new Intl.DateTimeFormat('en-LK', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Colombo',
  }).format(date);
}

export function formatShortTimestamp(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-LK', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Colombo',
  }).format(date);
}

export function toLocalDateTimeInputValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  // Convert to Asia/Colombo (+05:30) wall time for datetime-local input
  const colomboMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const adjusted = new Date(colomboMs);
  return adjusted.toISOString().slice(0, 16);
}

export function colomboInputToIso(localInputValue) {
  if (!localInputValue) return null;
  return `${localInputValue}:00+05:30`;
}
