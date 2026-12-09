import { useState } from 'react';
import { ROOMS } from '../domain/constants.js';
import { sortByStart } from '../domain/booking.js';
import { ymd } from '../domain/time.js';
import BookingCard from './BookingCard.jsx';

export default function BookingsTab({ state, now, onCancel, expanded, setExpanded }) {
  const [room, setRoom] = useState('all');
  const [showPast, setShowPast] = useState(false);
  const today = ymd(now);
  const list = sortByStart(
    state.bookings.filter(b => (room === 'all' || b.room === room) && (showPast || b.date >= today))
  );

  return (
    <>
      <div className="toolbar">
        <label htmlFor="froom">
          <span className="muted small">Переговорная</span>
          <select id="froom" value={room} onChange={ev => setRoom(ev.target.value)}>
            <option value="all">Все</option>
            {ROOMS.map(r => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            id="fpast"
            checked={showPast}
            onChange={ev => setShowPast(ev.target.checked)}
          />
          Показать прошедшие
        </label>
        <span className="grow muted small" style={{ textAlign: 'right' }}>
          Броней: {list.length}
        </span>
      </div>

      {list.length === 0 ? (
        <div className="panel empty">Броней нет. Создайте первую на вкладке «Расписание».</div>
      ) : (
        <div className="stack">
          {list.map(b => (
            <BookingCard
              key={b.id}
              b={b}
              now={now}
              onCancel={onCancel}
              open={expanded === b.id}
              onToggle={() => setExpanded(expanded === b.id ? null : b.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}
