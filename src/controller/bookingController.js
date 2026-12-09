// Контроллер: единая точка обработки ошибок. Методы не бросают исключения, а возвращают {ok, data|error}.
import { AppError, ValidationError, ConflictError, StorageError } from '../domain/errors.js';

// Каждый метод возвращает {ok:true,data} или {ok:false,error:{code,messages}} и никогда не бросает исключение.
export function toUserMessages(err) {
  if (err instanceof ValidationError || err instanceof ConflictError) return err.details.map(d => d.msg);
  if (err instanceof AppError) return [err.message];
  return ['Непредвиденная ошибка. Попробуйте ещё раз.'];
}
export function createController(service, log = console) {
  const run = async action => {
    try { return { ok: true, data: await action() }; }
    catch (err) {
      if (!(err instanceof AppError) || err instanceof StorageError) log.error(err);
      return { ok: false, error: { code: (err && err.code) || 'UNKNOWN', messages: toUserMessages(err) } };
    }
  };
  return {
    async bootstrap() {
      try { return { state: await service.load(), degraded: null }; }
      catch (err) {
        log.error(err);
        return { state: service.freshState(), degraded: toUserMessages(err).join(' ') + ' Работаем с демо-данными, изменения не сохранятся.' };
      }
    },
    submitBooking: form => run(() => service.createBooking(form)),
    cancelBooking: id => run(() => service.cancelBooking(id)),
    importBusy: text => run(() => service.importBusy(text)),
    clearBusy: () => run(() => service.clearBusy()),
    resetDemo: () => run(() => service.resetDemo())
  };
}
