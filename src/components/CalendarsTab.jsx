import { useState } from 'react';
import { sortByStart } from '../domain/booking.js';
import { addDays, pad, parseYmd, ymd } from '../domain/time.js';
import { buildIcs } from '../calendar/ics.js';
import { formatDateTime } from '../ui/helpers.js';
import CopyButton from './CopyButton.jsx';

// Пример файла .ics со «своими» событиями на сегодня и завтра, чтобы можно было попробовать импорт
function sampleIcs(today) {
  const at = (offset, h, m) => {
    const d = parseYmd(addDays(today, offset));
    d.setHours(h, m, 0, 0);
    return d;
  };
  const local = d =>
    d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  const event = (title, from, to) =>
    `BEGIN:VEVENT\r\nSUMMARY:${title}\r\nDTSTART:${local(from)}\r\nDTEND:${local(to)}\r\nEND:VEVENT`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    event('Стоматолог', at(0, 12, 0), at(0, 13, 0)),
    event('Созвон с командой', at(0, 14, 30), at(0, 15, 30)),
    event('Лекция', at(1, 10, 0), at(1, 11, 30)),
    'END:VCALENDAR'
  ].join('\r\n');
}

export default function CalendarsTab({ state, now, onImport, onClearImport }) {
  const [text, setText] = useState('');
  const [info, setInfo] = useState(null);
  const [working, setWorking] = useState(false);
  const today = ymd(now);
  const upcoming = sortByStart(state.bookings.filter(b => b.date >= today));
  const feed = buildIcs(upcoming, now);
  const imported = state.busy || [];

  const importText = async () => {
    setWorking(true);
    const r = await onImport(text);
    setWorking(false);
    if (!r.ok) return setInfo({ err: true, msg: r.error.messages.join(' ') });
    setInfo({
      msg: r.data.count
        ? `Загружено событий: ${r.data.count}. Они показаны на таймлайне штриховкой и учитываются при проверке брони.`
        : 'В тексте не найдено событий VEVENT. Проверьте, что вставлен файл .ics целиком.'
    });
  };

  const clear = async () => {
    const r = await onClearImport();
    setInfo(r.ok ? { msg: 'Импортированные события удалены.' } : { err: true, msg: r.error.messages.join(' ') });
  };

  return (
    <div className="cols">
      <div className="panel stack">
        <h2>Экспорт броней</h2>
        <p className="muted small" style={{ margin: 0 }}>
          Предстоящие брони ({upcoming.length}) в формате iCalendar. Для отдельной брони есть ссылки на Google
          Календарь и Outlook во вкладке «Брони».
        </p>
        <div>
          <CopyButton text={feed} label="Скопировать календарь .ics" />
        </div>
        <textarea
          id="feed"
          className="ics"
          readOnly
          rows={8}
          value={feed}
          aria-label="Содержимое файла iCalendar"
        />
      </div>

      <div className="panel stack">
        <h2>Импорт занятости</h2>
        <p className="muted small" style={{ margin: 0 }}>
          Вставьте содержимое файла .ics из своего календаря. Пересечения брони с вашими событиями покажутся
          предупреждением.
        </p>
        <textarea
          id="icsin"
          className="ics"
          rows={7}
          value={text}
          placeholder="BEGIN:VCALENDAR…"
          aria-label="Вставьте .ics"
          onChange={ev => setText(ev.target.value)}
        />
        <div className="bk-actions" style={{ marginTop: 0 }}>
          <button className="btn primary" onClick={importText} disabled={!text.trim() || working}>
            Загрузить
          </button>
          <button className="btn" onClick={() => setText(sampleIcs(today))}>
            Вставить пример
          </button>
          {imported.length > 0 && (
            <button className="btn" onClick={clear}>
              Очистить
            </button>
          )}
        </div>
        {info && (
          <div className={'msg ' + (info.err ? 'err' : 'warn')} role="status">
            {info.msg}
          </div>
        )}
        {imported.length > 0 && (
          <ul className="steps">
            {imported.slice(0, 8).map((ev, i) => (
              <li key={i}>
                {ev.title} — {formatDateTime(ev.start)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="panel" style={{ gridColumn: '1/-1' }}>
        <h2>Как интеграция устроена в сервисе</h2>
        <ol className="steps">
          <li>
            Создание брони: сервис проверяет пересечения и вместимость, затем формирует событие VEVENT с UID,
            временем в UTC и напоминанием за 15 минут.
          </li>
          <li>
            Передача в календарь: через ссылки Google и Outlook, файл .ics или, в боевой версии, через OAuth и
            API календаря (Google Calendar API, Microsoft Graph).
          </li>
          <li>
            Обратная связь: занятость пользователя импортируется из .ics и участвует в проверке. В боевой версии
            вместо ручного импорта подойдёт подписка на фид или webhook календаря.
          </li>
        </ol>
      </div>
    </div>
  );
}
