import { useCallback, useEffect, useState } from 'react';
import { ROOMS } from './domain/constants.js';
import { ymd } from './domain/time.js';
import { controller } from './container.js';
import Schedule from './components/Schedule.jsx';
import BookingsTab from './components/BookingsTab.jsx';
import CalendarsTab from './components/CalendarsTab.jsx';
import BookingModal from './components/BookingModal.jsx';



const TABS = [
  ['schedule', 'Расписание'],
  ['bookings', 'Брони'],
  ['calendars', 'Календари']
];
const tabFromHash = () => (TABS.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : 'schedule');

export default function App() {
  const [now, setNow] = useState(() => new Date());
  const [state, setState] = useState(null); // null, пока идёт загрузка
  const [toast, setToast] = useState(null);
  const [tab, setTabState] = useState(tabFromHash);
  const [date, setDate] = useState(() => ymd(new Date()));
  const [form, setForm] = useState(null);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 9000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    let alive = true;
    controller.bootstrap().then(r => {
      if (!alive) return;
      setState(r.state);
      if (r.degraded) setToast({ err: true, msg: r.degraded });
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onHash = () => setTabState(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setTab = t => {
    setTabState(t);
    location.hash = t;
  };

  // Общий разбор результата контроллера: успех обновляет состояние, ошибка показывается уведомлением
  const settle = (r, onOk) => {
    if (r.ok) {
      if (r.data.state) setState(r.data.state);
      if (onOk) onOk(r.data);
    } else {
      setToast({ err: true, msg: r.error.messages.join(' ') });
    }
    return r;
  };

  const openForm = preset => {
    setAttempted(false);
    setServerErrors([]);
    setForm({
      title: '',
      organizer: state.organizer || '',
      room: ROOMS[0].id,
      date: ymd(now),
      start: 10 * 60,
      end: 11 * 60,
      people: 2,
      emails: '',
      repeat: 'none',
      count: 4,
      ...preset
    });
  };
  const closeForm = useCallback(() => setForm(null), []);

  const onSave = async f => {
    setSaving(true);
    setServerErrors([]);
    const r = await controller.submitBooking(f);
    setSaving(false);
    if (!r.ok) return setServerErrors(r.error.messages);
    setState(r.data.state);
    setForm(null);
    setDate(f.date);
    const n = r.data.created.length;
    setToast({ id: r.data.created[0].id, msg: n > 1 ? `Создано броней: ${n}.` : 'Бронь создана.' });
  };

  const onCancel = async id => settle(await controller.cancelBooking(id), () => setToast({ msg: 'Бронь отменена.' }));
  const onImport = async text => settle(await controller.importBusy(text));
  const onClearImport = async () => settle(await controller.clearBusy());
  const resetDemo = async () =>
    settle(await controller.resetDemo(), () => setToast({ msg: 'Демо-данные восстановлены.' }));

  return (
    <>
      <header className="top">
        <div>
          <h1>Бронирование переговорных</h1>
          <div className="muted small">Рабочие часы 08:00–20:00 · данные хранятся в этом браузере</div>
        </div>
        <nav className="tabs" aria-label="Разделы">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              className="tab"
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
          <button className="tab" onClick={resetDemo} disabled={!state} title="Вернуть исходные примеры броней">
            Сбросить данные
          </button>
        </nav>
      </header>

      {!state ? (
        <div className="empty" role="status">
          Загрузка…
        </div>
      ) : (
        <main>
          {tab === 'schedule' && (
            <Schedule
              state={state}
              date={date}
              setDate={setDate}
              openForm={openForm}
              now={now}
              onCancel={onCancel}
            />
          )}
          {tab === 'bookings' && (
            <BookingsTab
              state={state}
              now={now}
              onCancel={onCancel}
              expanded={expanded}
              setExpanded={setExpanded}
            />
          )}
          {tab === 'calendars' && (
            <CalendarsTab state={state} now={now} onImport={onImport} onClearImport={onClearImport} />
          )}
        </main>
      )}

      {form && state && (
        <BookingModal
          form={form}
          setForm={setForm}
          attempted={attempted}
          setAttempted={setAttempted}
          serverErrors={serverErrors}
          saving={saving}
          ctx={{ bookings: state.bookings, busy: state.busy, now }}
          onSave={onSave}
          onClose={closeForm}
        />
      )}

      {toast && (
        <div className={'toast' + (toast.err ? ' err' : '')} role="status">
          <span>{toast.msg}</span>
          {toast.id && (
            <button
              onClick={() => {
                setExpanded(toast.id);
                setTab('bookings');
                setToast(null);
              }}
            >
              Добавить в календарь
            </button>
          )}
        </div>
      )}
    </>
  );
}
