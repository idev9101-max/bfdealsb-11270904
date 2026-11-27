// Formatting only: money, percentages and fixed UTC timestamps. No locale or timezone surprises.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const usd = (n) => `$${Number(n).toLocaleString('en-US')}`;
export const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

export function dateParts(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    day: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`,
    full: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`,
  };
}
