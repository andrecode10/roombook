// Бизнес-логика: валидация → правила → запись. Сервис не знает про React и localStorage.
import { NotFoundError, ConflictError, ValidationError } from '../domain/errors.js';
import { validateBookingInput } from '../validation/bookingValidation.js';
import { checkAvailability } from './availability.js';
import { expand, parseEmails } from '../domain/booking.js';
import { parseIcs } from '../calendar/ics.js';
import { seed } from '../data/seed.js';
import { ymd } from '../domain/time.js';

let _idCounter = 0;
export const defaultId = p => `${p}${Date.now().toString(36)}${(_idCounter++).toString(36)}`;
export function createBookingService({ repo, clock = () => new Date(), makeId = defaultId }) {
  const fresh = () => ({ bookings: seed(ymd(clock())), busy: [], organizer: '' });
  // Читаем свежее состояние перед каждой записью: изменения из другой вкладки не затираются
  const mutate = async change => {
    const current = (await repo.load()) || fresh();
    const next = change(current);
    await repo.save(next);
    return next;
  };
  return {
    freshState: fresh,
    async load() { return (await repo.load()) || fresh(); },
    async createBooking(form) {
      const issues = validateBookingInput(form, clock());
      if (issues.length) throw new ValidationError(issues);
      let created = [], warnings = [];
      const state = await mutate(cur => {
        const av = checkAvailability(form, cur);
        if (av.errors.length) throw new ConflictError(av.errors);
        warnings = av.warnings;
        const sid = makeId('s');
        created = expand(form).map((occ, i) => ({
          id: `${sid}-${i}`, room: occ.room, date: occ.date, start: occ.start, end: occ.end,
          title: occ.title.trim(), organizer: occ.organizer.trim(), people: Number(occ.people), emails: parseEmails(occ.emails)
        }));
        return { ...cur, bookings: [...cur.bookings, ...created], organizer: form.organizer.trim() };
      });
      return { state, created, warnings };
    },
    async cancelBooking(id) {
      let removed;
      const state = await mutate(cur => {
        removed = cur.bookings.find(b => b.id === id);
        if (!removed) throw new NotFoundError('Бронь');
        return { ...cur, bookings: cur.bookings.filter(b => b.id !== id) };
      });
      return { state, removed };
    },
    async importBusy(text) {
      const events = parseIcs(text);
      const state = await mutate(cur => ({ ...cur, busy: events }));
      return { state, count: events.length };
    },
    async clearBusy() { return { state: await mutate(cur => ({ ...cur, busy: [] })) }; },
    async resetDemo() {
      let organizer = '';
      try { organizer = ((await repo.load()) || {}).organizer || ''; } catch (_) { /* повреждённые данные заменяем целиком */ }
      const state = { ...fresh(), organizer };
      await repo.save(state);
      return { state };
    }
  };
}
