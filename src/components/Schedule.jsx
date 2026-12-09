import { useState } from 'react';
import { DAY_START, DAY_END, STEP, ROOMS } from '../domain/constants.js';
import { addDays, fmtT, pad, toDate, ymd } from '../domain/time.js';
import { fmtLong, roomIdx } from '../ui/helpers.js';
import BookingCard from './BookingCard.jsx';

const SPAN = DAY_END - DAY_START;
const pct = m => `${((m - DAY_START) / SPAN) * 100}%`;
const CAPACITY_OPTIONS = [0, 4, 6, 8, 12, 20];

export default function Schedule({ state, date, setDate, openForm, now, onCancel }) {
  const [minCap, setMinCap] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [calOpen, setCalOpen] = useState(false);

  const rooms = ROOMS.filter(r => r.cap >= minCap);
  const dayBookings = state.bookings.filter(b => b.date === date);
  const selected = state.bookings.find(b => b.id === selectedId);

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const showNow = date === ymd(now) && nowMin >= DAY_START && nowMin <= DAY_END;
  const nowLine = showNow ? <div className="now" style={{ left: pct(nowMin) }} /> : null;

  // События внешнего календаря, попавшие на выбранный день
  const dayStart = toDate(date, 0);
  const dayEnd = toDate(date, 24 * 60);
  const external = (state.busy || [])
    .filter(ev => new Date(ev.start) < dayEnd && new Date(ev.end) > dayStart)
    .map(ev => ({
      ...ev,
      from: Math.max(DAY_START, (new Date(ev.start) - dayStart) / 6e4),
      to: Math.min(DAY_END, (new Date(ev.end) - dayStart) / 6e4)
    }))
    .filter(ev => ev.to > ev.from);

  // Клик по свободному месту дорожки: начало брони округляется вниз до шага сетки
  const clickTrack = (room, ev) => {
    const box = ev.currentTarget.getBoundingClientRect();
    const raw = DAY_START + ((ev.clientX - box.left) / box.width) * SPAN;
    const start = Math.min(DAY_END - 60, Math.max(DAY_START, Math.floor(raw / STEP) * STEP));
    openForm({ room: room.id, date, start, end: start + 60 });
  };

  return (
    <>
      <div className="toolbar">
        <button className="btn" onClick={() => setDate(addDays(date, -1))} aria-label="Предыдущий день">
          ←
        </button>
        <input
          type="date"
          id="day"
          value={date}
          aria-label="Дата"
          onChange={ev => ev.target.value && setDate(ev.target.value)}
        />
        <button className="btn" onClick={() => setDate(addDays(date, 1))} aria-label="Следующий день">
          →
        </button>
        <button className="btn" onClick={() => setDate(ymd(now))}>
          Сегодня
        </button>
        <strong className="grow">{fmtLong(date)}</strong>
        <label htmlFor="mincap">
          <span className="muted small">Мест не менее</span>
          <select id="mincap" value={minCap} onChange={ev => setMinCap(Number(ev.target.value))}>
            {CAPACITY_OPTIONS.map(n => (
              <option key={n} value={n}>
                {n === 0 ? 'любое' : n}
              </option>
            ))}
          </select>
        </label>
        <button className="btn primary" onClick={() => openForm({ date })}>
          Новая бронь
        </button>
      </div>

      <div className="gridwrap">
        <div className="grid">
          <div className="row">
            <div className="rlabel">
              <span>Переговорная</span>
            </div>
            <div className="track head">
              {Array.from({ length: 13 }, (_, i) => (
                <i key={i} style={{ left: `${(i / 12) * 100}%` }}>
                  {pad(8 + i)}:00
                </i>
              ))}
            </div>
          </div>

          {external.length > 0 && (
            <div className="row">
              <div className="rlabel">
                <b>Мой календарь</b>
                <span>импортировано</span>
              </div>
              <div className="track busytrack">
                {external.map((ev, i) => (
                  <div
                    key={i}
                    className="bar ext"
                    title={ev.title}
                    style={{ left: pct(ev.from), width: `${((ev.to - ev.from) / SPAN) * 100}%` }}
                  >
                    <b>{ev.title}</b>
                  </div>
                ))}
                {nowLine}
              </div>
            </div>
          )}

          {rooms.length === 0 && <div className="empty">Нет переговорных с таким числом мест.</div>}

          {rooms.map(r => (
            <div className="row" key={r.id}>
              <div className="rlabel">
                <b>{r.name}</b>
                <span>
                  до {r.cap} чел · этаж {r.floor}
                </span>
                <span>{r.equip}</span>
              </div>
              <div
                className="track"
                onClick={ev => clickTrack(r, ev)}
                title="Нажмите на свободное время, чтобы забронировать"
              >
                {dayBookings
                  .filter(b => b.room === r.id)
                  .map(b => (
                    <button
                      key={b.id}
                      className="bar"
                      aria-pressed={selectedId === b.id}
                      style={{
                        '--c': `var(--r${roomIdx(r.id)})`,
                        left: pct(b.start),
                        width: `${((b.end - b.start) / SPAN) * 100}%`
                      }}
                      onClick={ev => {
                        ev.stopPropagation();
                        setSelectedId(selectedId === b.id ? null : b.id);
                        setCalOpen(false);
                      }}
                    >
                      <b>{b.title}</b>
                      <span>
                        {fmtT(b.start)}–{fmtT(b.end)}
                      </span>
                    </button>
                  ))}
                {nowLine}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="legend">
        {rooms.map(r => (
          <span key={r.id}>
            <i style={{ background: `var(--r${roomIdx(r.id)})` }} />
            {r.name}
          </span>
        ))}
        <span>Клик по свободному месту — новая бронь, по брони — подробности</span>
      </div>

      {selected && (
        <div style={{ marginTop: 14 }}>
          <BookingCard
            b={selected}
            now={now}
            open={calOpen}
            onToggle={() => setCalOpen(!calOpen)}
            onCancel={async id => {
              await onCancel(id);
              setSelectedId(null);
            }}
          />
        </div>
      )}
    </>
  );
}
