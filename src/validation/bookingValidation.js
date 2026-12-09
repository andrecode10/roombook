// Валидация входных данных формы. Чистые функции: не читают и не меняют брони.
import { DAY_START, DAY_END, MAX_DURATION, EMAIL_RE } from '../domain/constants.js';
import { fmtT, ymd } from '../domain/time.js';
import { roomById, parseEmails, expand, occTag } from '../domain/booking.js';

// kind: 'field' — ошибка заполнения, 'slot' — ошибка времени или места
export const issue = (kind, msg) => ({ kind, msg });
export function validateBookingInput(form, now) {
  const errors = [];
  const room = roomById(form.room);
  if (!String(form.title || '').trim()) errors.push(issue('field', 'Укажите тему встречи.'));
  if (!String(form.organizer || '').trim()) errors.push(issue('field', 'Укажите организатора.'));
  if (!room) errors.push(issue('field', 'Выберите переговорную.'));
  const people = Number(form.people);
  if (!Number.isInteger(people) || people < 1) errors.push(issue('field', 'Количество участников должно быть целым числом от 1.'));
  else if (room && people > room.cap) errors.push(issue('slot', `В «${room.name}» помещается до ${room.cap} человек, указано ${people}.`));
  const bad = parseEmails(form.emails).filter(x => !EMAIL_RE.test(x));
  if (bad.length) errors.push(issue('field', 'Некорректный e-mail: ' + bad.join(', ') + '.'));
  if (!(form.start < form.end)) errors.push(issue('slot', 'Время окончания должно быть позже начала.'));
  else {
    if (form.start < DAY_START || form.end > DAY_END) errors.push(issue('slot', `Бронирование доступно с ${fmtT(DAY_START)} до ${fmtT(DAY_END)}.`));
    if (form.end - form.start > MAX_DURATION) errors.push(issue('slot', 'Максимальная длительность брони — 4 часа.'));
  }
  if (!form.date) { errors.push(issue('field', 'Укажите дату.')); return errors; }
  if (form.repeat === 'weekly') {
    const c = Number(form.count);
    if (!Number.isInteger(c) || c < 2 || c > 12) errors.push(issue('field', 'Число повторов — от 2 до 12.'));
  }
  const series = expand(form), multi = series.length > 1;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  series.forEach(occ => {
    if (occ.date < ymd(now)) errors.push(issue('slot', occTag(occ, multi) + 'дата уже в прошлом.'));
    else if (occ.date === ymd(now) && occ.start < nowMin) errors.push(issue('slot', occTag(occ, multi) + 'время начала уже прошло.'));
  });
  return errors;
}
