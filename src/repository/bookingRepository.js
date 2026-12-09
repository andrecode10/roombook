// Асинхронный доступ к хранилищу. Любой сбой превращается в StorageError.
import { StorageError } from '../domain/errors.js';

// Любой сбой хранилища превращается в StorageError, наружу не уходит «сырое» исключение.
export function createRepository(storage, key) {
  return {
    async load() {
      let raw;
      try { raw = storage.getItem(key); } catch (cause) { throw new StorageError('Хранилище браузера недоступно.', cause); }
      if (raw == null) return null;
      let parsed;
      try { parsed = JSON.parse(raw); } catch (cause) { throw new StorageError('Сохранённые данные повреждены.', cause); }
      if (!parsed || !Array.isArray(parsed.bookings)) throw new StorageError('Сохранённые данные повреждены.');
      return { busy: [], organizer: '', ...parsed };
    },
    async save(state) {
      try { storage.setItem(key, JSON.stringify(state)); } catch (cause) { throw new StorageError('Не удалось сохранить данные: хранилище переполнено или закрыто.', cause); }
    }
  };
}
