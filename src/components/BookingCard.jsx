import { useState } from 'react';
import { roomById } from '../domain/booking.js';
import { fmtT } from '../domain/time.js';
import { buildIcs } from '../calendar/ics.js';
import { googleUrl, outlookUrl } from '../calendar/links.js';
import { fmtLong, roomIdx } from '../ui/helpers.js';
import CopyButton from './CopyButton.jsx';

export default function BookingCard({ b, now, open, onToggle, onCancel }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const room = roomById(b.room);

  const cancel = async () => {
    setBusy(true);
    await onCancel(b.id);
    setBusy(false);
    setConfirming(false);
  };

  return (
    <div className="bk">
      <div className="bk-head">
        <h3>{b.title}</h3>
        <span className="tag" style={{ borderColor: `var(--r${roomIdx(b.room)})` }}>
          {room.name}
        </span>
      </div>
      <div className="bk-meta">
        <span>{fmtLong(b.date)}</span>
        <span className="mono">
          {fmtT(b.start)}–{fmtT(b.end)}
        </span>
        <span>Организатор: {b.organizer}</span>
        <span>Участников: {b.people}</span>
        <span>Этаж {room.floor}</span>
      </div>
      {(b.emails || []).length > 0 && <div className="bk-meta">Приглашены: {b.emails.join(', ')}</div>}

      <div className="bk-actions">
        <button className="btn" onClick={onToggle} aria-expanded={!!open}>
          {open ? 'Скрыть календари' : 'Добавить в календарь'}
        </button>
        {confirming ? (
          <>
            <button className="btn danger" onClick={cancel} disabled={busy}>
              Да, отменить бронь
            </button>
            <button className="btn" onClick={() => setConfirming(false)} disabled={busy}>
              Оставить
            </button>
          </>
        ) : (
          <button className="btn" onClick={() => setConfirming(true)}>
            Отменить бронь
          </button>
        )}
      </div>

      {open && (
        <div className="cal">
          <div className="cal-links">
            <a className="btn" href={googleUrl(b, room)} target="_blank" rel="noopener noreferrer">
              Google Календарь
            </a>
            <a className="btn" href={outlookUrl(b, room)} target="_blank" rel="noopener noreferrer">
              Outlook
            </a>
            <CopyButton text={buildIcs([b], now)} label="Скопировать .ics (Apple, Thunderbird)" />
          </div>
          <span className="small muted">
            Ссылки открывают форму создания события с заполненными полями. Текст .ics можно сохранить в файл
            с расширением .ics и открыть в любом календаре.
          </span>
        </div>
      )}
    </div>
  );
}
