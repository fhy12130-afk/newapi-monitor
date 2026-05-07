export function toNumber(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number : 0;
}

export function percentage(used, total) {
  const usedNumber = toNumber(used);
  const totalNumber = toNumber(total);
  if (totalNumber <= 0) return 0;
  return Math.round((usedNumber / totalNumber) * 10000) / 100;
}

export function formatQuota(value) {
  return `$${(toNumber(value) / 500000).toFixed(2)}`;
}

export function formatTime(value) {
  const seconds = toNumber(value);
  if (!seconds) return '-';
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(seconds * 1000));
}
