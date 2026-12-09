// Работа с датами и временем. Дата хранится строкой YYYY-MM-DD, время — минутами от полуночи.
export const pad = n => String(n).padStart(2, '0');

export const fmtT = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);

export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

export const parseYmd = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (s, n) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};

export const toDate = (date, min) => {
  const d = parseYmd(date);
  d.setMinutes(min);
  return d;
};
