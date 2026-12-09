import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBookingInput } from '../src/validation/bookingValidation.js';
import { checkAvailability, evaluateBooking } from '../src/services/availability.js';
import { seed } from '../src/data/seed.js';
import { expand } from '../src/domain/booking.js';
import { addDays, ymd } from '../src/domain/time.js';

const now = new Date(2026, 10, 25, 9, 0); // среда, 09:00
const today = ymd(now);
const bookings = seed(today);
const base = {
  title: 'Встреча', organizer: 'Я', room: 'zr', date: today,
  start: 11 * 60, end: 12 * 60, people: 3, emails: '', repeat: 'none', count: 4
};
const messages = issues => issues.map(i => i.msg);

test('корректная форма проходит валидацию', () => {
  assert.deepEqual(validateBookingInput(base, now), []);
});

test('обязательные поля', () => {
  const m = messages(validateBookingInput({ ...base, title: ' ', organizer: '' }, now));
  assert.ok(m.some(x => /тему/.test(x)));
  assert.ok(m.some(x => /организатора/.test(x)));
});

test('вместимость комнаты', () => {
  const m = messages(validateBookingInput({ ...base, room: 'as', people: 9 }, now));
  assert.ok(m.some(x => /помещается до 4/.test(x)));
});

test('время окончания позже начала, рабочие часы, длительность', () => {
  assert.ok(validateBookingInput({ ...base, start: 700, end: 660 }, now).length > 0);
  assert.ok(messages(validateBookingInput({ ...base, start: 7 * 60, end: 8 * 60 }, now)).some(x => /доступно/.test(x)));
  assert.ok(messages(validateBookingInput({ ...base, start: 9 * 60 + 30, end: 15 * 60 }, now)).some(x => /4 часа/.test(x)));
});

test('прошедшие дата и время', () => {
  assert.ok(messages(validateBookingInput({ ...base, date: addDays(today, -1) }, now)).some(x => /прошлом/.test(x)));
  assert.ok(messages(validateBookingInput({ ...base, start: 8 * 60, end: 8 * 60 + 30 }, now)).some(x => /прошло/.test(x)));
});

test('некорректный e-mail', () => {
  assert.ok(messages(validateBookingInput({ ...base, emails: 'ok@x.ru, bad' }, now)).some(x => /bad/.test(x)));
});

test('серия: число повторов от 2 до 12', () => {
  assert.ok(validateBookingInput({ ...base, repeat: 'weekly', count: 1 }, now).length > 0);
  assert.equal(expand({ ...base, repeat: 'weekly', count: 3 }).length, 3);
});

test('пересечение с существующей бронью — ошибка, соседнее время свободно', () => {
  const clash = checkAvailability({ ...base, start: 9 * 60 + 30, end: 10 * 60 + 30 }, { bookings, busy: [] });
  assert.equal(clash.errors.length, 1);
  const adjacent = checkAvailability({ ...base, start: 10 * 60 + 30, end: 11 * 60 + 30 }, { bookings, busy: [] });
  assert.equal(adjacent.errors.length, 0);
});

test('занятость во внешнем календаре даёт предупреждение, а не ошибку', () => {
  const busy = [{ title: 'Стоматолог', start: new Date(2026, 10, 25, 11, 30).toISOString(), end: new Date(2026, 10, 25, 12, 30).toISOString() }];
  const r = evaluateBooking(base, { bookings, busy, now });
  assert.equal(r.errors.length, 0);
  assert.equal(r.warnings.length, 1);
});
