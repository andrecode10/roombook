// Формат iCalendar (RFC 5545): экспорт броней и разбор чужого .ics.
import { pad, toDate } from '../domain/time.js';
import { roomById } from '../domain/booking.js';

export const icsDate = d => d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' +
  pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
export const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
export function fold(line) {
  const out = []; let rest = line;
  while (rest.length > 73) { out.push(rest.slice(0, 73)); rest = ' ' + rest.slice(73); }
  out.push(rest); return out.join('\r\n');
}
export const describe = b => `Организатор: ${b.organizer}. Участников: ${b.people}.`;
export const placeOf = r => `${r.name}, этаж ${r.floor}`;
export function buildIcs(list, now) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RoomBook//Переговорные//RU', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  list.forEach(b => {
    const r = roomById(b.room);
    L.push('BEGIN:VEVENT', `UID:${b.id}@roombook.local`, 'DTSTAMP:' + icsDate(now),
      'DTSTART:' + icsDate(toDate(b.date, b.start)), 'DTEND:' + icsDate(toDate(b.date, b.end)),
      'SUMMARY:' + icsEsc(b.title), 'LOCATION:' + icsEsc(placeOf(r)), 'DESCRIPTION:' + icsEsc(describe(b)));
    (b.emails || []).forEach(m => L.push('ATTENDEE;ROLE=REQ-PARTICIPANT:mailto:' + m));
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Встреча скоро начнётся', 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
export function parseIcsValue(v) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v.trim());
  if (!m) return null;
  const [, Y, M, D, h = '0', mi = '0', s = '0', z] = m;
  return z ? new Date(Date.UTC(+Y, +M - 1, +D, +h, +mi, +s)) : new Date(+Y, +M - 1, +D, +h, +mi, +s);
}
export function parseIcs(text) {
  const lines = String(text).replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const events = []; let cur = null;
  lines.forEach(line => {
    if (line.startsWith('BEGIN:VEVENT')) cur = {};
    else if (line.startsWith('END:VEVENT')) {
      if (cur && cur.start) {
        if (!cur.end) cur.end = new Date(cur.start.getTime() + (cur.allDay ? 864e5 : 36e5));
        events.push({ title: cur.title || 'Занято', start: cur.start.toISOString(), end: cur.end.toISOString() });
      }
      cur = null;
    } else if (cur) {
      const i = line.indexOf(':'); if (i < 0) return;
      const key = line.slice(0, i), val = line.slice(i + 1), name = key.split(';')[0].toUpperCase();
      if (name === 'SUMMARY') cur.title = val.replace(/\\n/g, ' ').replace(/\\([,;\\])/g, '$1');
      if (name === 'DTSTART') { cur.start = parseIcsValue(val); cur.allDay = /VALUE=DATE(?!-)/i.test(key); }
      if (name === 'DTEND') cur.end = parseIcsValue(val);
    }
  });
  return events;
}
