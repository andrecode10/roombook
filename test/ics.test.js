import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIcs, parseIcs } from '../src/calendar/ics.js';
import { googleUrl, outlookUrl } from '../src/calendar/links.js';
import { roomById } from '../src/domain/booking.js';
import { seed } from '../src/data/seed.js';
import { ymd } from '../src/domain/time.js';

const now = new Date(2026, 10, 25, 9, 0);
const booking = { ...seed(ymd(now))[0], emails: ['anna@example.com'] };

test('.ics содержит событие, участников, напоминание и CRLF', () => {
  const ics = buildIcs([booking], now);
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /ATTENDEE;ROLE=REQ-PARTICIPANT:mailto:anna@example.com/);
  assert.match(ics, /TRIGGER:-PT15M/);
  assert.ok(ics.endsWith('\r\n'));
});

test('строки .ics не длиннее 75 символов', () => {
  const long = { ...booking, title: 'Очень длинное название встречи '.repeat(6) };
  assert.ok(buildIcs([long], now).split('\r\n').every(l => l.length <= 75));
});

test('экспорт и разбор возвращают то же время начала', () => {
  const [ev] = parseIcs(buildIcs([booking], now));
  assert.equal(new Date(ev.start).getTime(), new Date(2026, 10, 25, 9, 0).getTime());
  assert.equal(ev.title, booking.title);
});

test('разбор событий на весь день и без DTEND', () => {
  const [ev] = parseIcs('BEGIN:VEVENT\nSUMMARY:Отпуск\nDTSTART;VALUE=DATE:20261201\nEND:VEVENT');
  assert.equal(new Date(ev.end) - new Date(ev.start), 864e5);
});

test('ссылки на Google и Outlook содержат название и место', () => {
  const room = roomById(booking.room);
  assert.match(googleUrl(booking, room), /calendar\.google\.com.*text=/);
  assert.match(outlookUrl(booking, room), /outlook\.live\.com.*subject=/);
  assert.ok(googleUrl(booking, room).includes(encodeURIComponent(room.name)));
});
