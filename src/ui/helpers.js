import { DAY_START, DAY_END, STEP, ROOMS } from '../domain/constants.js';
import { parseYmd } from '../domain/time.js';

export const fmtLong = s =>
  parseYmd(s).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' });

// Индекс комнаты определяет её цвет: var(--r0)…var(--r4)
export const roomIdx = id => Math.max(0, ROOMS.findIndex(r => r.id === id));

// Варианты времени для выпадающих списков: 08:00, 08:30, … 20:00
export const TIMES = Array.from({ length: (DAY_END - DAY_START) / STEP + 1 }, (_, i) => DAY_START + i * STEP);

export const formatDateTime = iso =>
  new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
