import { useEffect } from 'react';
import { DAY_END, ROOMS } from '../domain/constants.js';
import { fmtT } from '../domain/time.js';
import { evaluateBooking } from '../services/availability.js';
import { TIMES } from '../ui/helpers.js';

function Field({ label, id, wide, children }) {
  return (
    <label className={'f' + (wide ? ' wide' : '')} htmlFor={id}>
      <span>{label}</span>
      {children}
    </label>
  );
}

const toNumber = v => (v === '' ? '' : Number(v));

export default function BookingModal({
  form,
  setForm,
  ctx,
  attempted,
  setAttempted,
  serverErrors,
  saving,
  onSave,
  onClose
}) {
  // Живая проверка использует те же правила, что и сервис. Ошибки заполнения показываем после первой попытки.
  const result = evaluateBooking(form, ctx);
  const live = result.errors.filter(x => attempted || x.kind === 'slot').map(x => x.msg);
  const errors = [...new Set([...live, ...serverErrors])];

  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const setStart = start =>
    setForm(f => ({ ...f, start, end: f.end <= start ? Math.min(DAY_END, start + 60) : f.end }));

  useEffect(() => {
    const onKey = ev => ev.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = ev => {
    ev.preventDefault();
    setAttempted(true);
    if (!saving) onSave(form);
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Новая бронь">
      <form className="modal" onSubmit={submit} noValidate>
        <h2>Новая бронь</h2>
        <div className="fgrid">
          <Field label="Тема встречи" id="f-title" wide>
            <input id="f-title" type="text" value={form.title} autoFocus onChange={ev => set('title', ev.target.value)} />
          </Field>
          <Field label="Организатор" id="f-org">
            <input id="f-org" type="text" value={form.organizer} onChange={ev => set('organizer', ev.target.value)} />
          </Field>
          <Field label="Участников" id="f-people">
            <input
              id="f-people"
              type="number"
              min={1}
              value={form.people}
              onChange={ev => set('people', toNumber(ev.target.value))}
            />
          </Field>
          <Field label="Переговорная" id="f-room">
            <select id="f-room" value={form.room} onChange={ev => set('room', ev.target.value)}>
              {ROOMS.map(r => (
                <option key={r.id} value={r.id}>
                  {r.name} (до {r.cap})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Дата" id="f-date">
            <input id="f-date" type="date" value={form.date} onChange={ev => set('date', ev.target.value)} />
          </Field>
          <Field label="Начало" id="f-start">
            <select id="f-start" value={form.start} onChange={ev => setStart(Number(ev.target.value))}>
              {TIMES.slice(0, -1).map(m => (
                <option key={m} value={m}>
                  {fmtT(m)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Окончание" id="f-end">
            <select id="f-end" value={form.end} onChange={ev => set('end', Number(ev.target.value))}>
              {TIMES.slice(1).map(m => (
                <option key={m} value={m}>
                  {fmtT(m)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="E-mail участников (через запятую)" id="f-emails" wide>
            <input
              id="f-emails"
              type="text"
              value={form.emails}
              placeholder="ivan@example.com, olga@example.com"
              onChange={ev => set('emails', ev.target.value)}
            />
          </Field>
          <Field label="Повтор" id="f-rep">
            <select id="f-rep" value={form.repeat} onChange={ev => set('repeat', ev.target.value)}>
              <option value="none">Не повторять</option>
              <option value="weekly">Каждую неделю</option>
            </select>
          </Field>
          {form.repeat === 'weekly' && (
            <Field label="Всего встреч" id="f-cnt">
              <input
                id="f-cnt"
                type="number"
                min={2}
                max={12}
                value={form.count}
                onChange={ev => set('count', toNumber(ev.target.value))}
              />
            </Field>
          )}
        </div>

        {(errors.length > 0 || result.warnings.length > 0) && (
          <div className="msgs" role="status">
            {errors.map((m, i) => (
              <div key={'e' + i} className="msg err">
                {m}
              </div>
            ))}
            {result.warnings.map((x, i) => (
              <div key={'w' + i} className="msg warn">
                {x.msg}
              </div>
            ))}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? 'Сохраняю…' : form.repeat === 'weekly' ? 'Забронировать серию' : 'Забронировать'}
          </button>
        </div>
      </form>
    </div>
  );
}
