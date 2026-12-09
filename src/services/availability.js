// Бизнес-правила, которым нужны данные: пересечения с бронями и занятость во внешнем календаре.
import { issue, validateBookingInput } from '../validation/bookingValidation.js';
import { fmtT, toDate } from '../domain/time.js';
import { roomById, expand, occTag, findConflicts } from '../domain/booking.js';

export function checkAvailability(form, { bookings, busy }) {
  const errors = [], warnings = [];
  if (!roomById(form.room) || !(form.start < form.end) || !form.date) return { errors, warnings };
  const series = expand(form), multi = series.length > 1;
  series.forEach(occ => {
    const tag = occTag(occ, multi);
    findConflicts(bookings, { ...occ, id: '__new' }).forEach(c =>
      errors.push(issue('slot', `${tag}занято: «${c.title}», ${fmtT(c.start)}–${fmtT(c.end)}.`)));
    const s = toDate(occ.date, occ.start), en = toDate(occ.date, occ.end);
    (busy || []).forEach(ev => {
      if (new Date(ev.start) < en && s < new Date(ev.end))
        warnings.push(issue('slot', `${tag}пересекается с событием вашего календаря «${ev.title}».`));
    });
  });
  return { errors, warnings };
}
// Синхронная проверка для подсказок в форме: те же правила, что в сервисе
export function evaluateBooking(form, { bookings, busy, now }) {
  const av = checkAvailability(form, { bookings, busy });
  return { errors: [...validateBookingInput(form, now), ...av.errors], warnings: av.warnings };
}
