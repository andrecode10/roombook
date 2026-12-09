import test from 'node:test';
import assert from 'node:assert/strict';
import { createRepository } from '../src/repository/bookingRepository.js';
import { createBookingService } from '../src/services/bookingService.js';
import { createController } from '../src/controller/bookingController.js';
import { ymd } from '../src/domain/time.js';

const now = new Date(2026, 10, 25, 9, 0);
const today = ymd(now);
const silent = { error() {} };
const base = {
  title: 'Встреча', organizer: 'Я', room: 'as', date: today,
  start: 11 * 60, end: 12 * 60, people: 2, emails: 'a@b.co', repeat: 'none', count: 4
};

const memoryStorage = () => {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
};
function setup(storage = memoryStorage()) {
  const service = createBookingService({ repo: createRepository(storage, 'k'), clock: () => now });
  return { service, controller: createController(service, silent), storage };
}

test('создание брони сохраняется в хранилище', async () => {
  const { controller, storage } = setup();
  const r = await controller.submitBooking(base);
  assert.ok(r.ok);
  assert.equal(r.data.created.length, 1);
  assert.ok(JSON.parse(storage.getItem('k')).bookings.some(b => b.title === 'Встреча'));
});

test('конфликт возвращается результатом, а не исключением', async () => {
  const { controller } = setup();
  await controller.submitBooking(base);
  const r = await controller.submitBooking(base);
  assert.equal(r.ok, false);
  assert.equal(r.error.code, 'CONFLICT');
  assert.match(r.error.messages[0], /занято/);
});

test('ошибки валидации собираются списком', async () => {
  const { controller } = setup();
  const r = await controller.submitBooking({ ...base, title: '', people: 50 });
  assert.equal(r.error.code, 'VALIDATION');
  assert.ok(r.error.messages.length >= 2);
});

test('серия создаёт несколько броней', async () => {
  const { service } = setup();
  const r = await service.createBooking({ ...base, repeat: 'weekly', count: 3 });
  assert.equal(r.created.length, 3);
});

test('отмена: успех и несуществующая бронь', async () => {
  const { service, controller } = setup();
  const { created } = await service.createBooking(base);
  const ok = await controller.cancelBooking(created[0].id);
  assert.ok(ok.ok);
  assert.ok(!ok.data.state.bookings.some(b => b.id === created[0].id));
  const missing = await controller.cancelBooking('nope');
  assert.equal(missing.error.code, 'NOT_FOUND');
});

test('импорт и очистка календаря', async () => {
  const { controller } = setup();
  const ics = 'BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:X\nDTSTART:20261125T120000\nEND:VEVENT\nEND:VCALENDAR';
  const r = await controller.importBusy(ics);
  assert.equal(r.data.count, 1);
  const c = await controller.clearBusy();
  assert.equal(c.data.state.busy.length, 0);
});

test('сбой записи превращается в StorageError', async () => {
  const broken = { getItem: () => null, setItem() { throw new Error('quota'); } };
  const { controller } = setup(broken);
  const r = await controller.submitBooking(base);
  assert.equal(r.error.code, 'STORAGE');
  assert.match(r.error.messages[0], /Не удалось сохранить/);
});

test('повреждённые данные: запуск на демо-данных с предупреждением', async () => {
  const { controller } = setup({ getItem: () => '{oops', setItem() {} });
  const r = await controller.bootstrap();
  assert.ok(r.degraded);
  assert.ok(r.state.bookings.length > 0);
});

test('неожиданная ошибка не раскрывает подробности', async () => {
  const repo = { load: async () => { throw new TypeError('internal'); }, save: async () => {} };
  const controller = createController(createBookingService({ repo, clock: () => now }), silent);
  const r = await controller.cancelBooking('1');
  assert.equal(r.error.code, 'UNKNOWN');
  assert.match(r.error.messages[0], /Непредвиденная/);
});
