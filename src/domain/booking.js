// Базовые операции над бронями: поиск комнаты, пересечения, серии повторов.
import { ROOMS } from './constants.js';
import { addDays, fmtT } from './time.js';

export const roomById = id => ROOMS.find(r => r.id === id);

export const parseEmails = s =>
  String(s || '')
    .split(/[\s,;]+/)
    .map(x => x.trim())
    .filter(Boolean);

export const overlaps = (a, b) => a.date === b.date && a.start < b.end && b.start < a.end;

export const findConflicts = (list, cand) =>
  list.filter(b => b.id !== cand.id && b.room === cand.room && overlaps(b, cand));

export const sortByStart = list =>
  [...list].sort((a, b) => (a.date + fmtT(a.start)).localeCompare(b.date + fmtT(b.start)));

// Раскрывает форму в список вхождений: одна бронь или серия по неделям (до 12)
export function expand(form) {
  const n = form.repeat === 'weekly' ? Math.max(1, Math.min(12, Number(form.count) || 1)) : 1;
  return Array.from({ length: n }, (_, i) => ({ ...form, date: addDays(form.date, 7 * i) }));
}

// Префикс сообщения с датой для серий: «02.12.2026: …»
export const occTag = (occ, multi) => (multi ? `${occ.date.split('-').reverse().join('.')}: ` : '');
