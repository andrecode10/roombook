import { useState } from 'react';

// Копирует текст в буфер. Если браузер запретил доступ, показывает текст для ручного копирования.
export default function CopyButton({ text, label }) {
  const [state, setState] = useState('');

  const copy = () => {
    const done = () => {
      setState('ok');
      setTimeout(() => setState(''), 1800);
    };
    try {
      navigator.clipboard.writeText(text).then(done, () => setState('fail'));
    } catch {
      setState('fail');
    }
  };

  return (
    <>
      <button className="btn" onClick={copy}>
        {state === 'ok' ? 'Скопировано' : label}
      </button>
      {state === 'fail' && (
        <textarea
          className="ics"
          readOnly
          rows={6}
          value={text}
          aria-label="Текст для копирования"
          ref={el => el && el.select()}
        />
      )}
    </>
  );
}
