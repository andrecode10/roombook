// Типизированные ошибки приложения. Контроллер по классу решает, что показать пользователю.

export class AppError extends Error {
  constructor(message, { code = 'APP_ERROR', details = [], cause } = {}) {
    super(message);
    this.name = new.target.name; this.code = code; this.details = details;
    if (cause) this.cause = cause;
  }
}
export class ValidationError extends AppError { constructor(details) { super('Проверьте заполнение формы.', { code: 'VALIDATION', details }); } }
export class ConflictError extends AppError { constructor(details) { super('Выбранное время недоступно.', { code: 'CONFLICT', details }); } }
export class NotFoundError extends AppError { constructor(what) { super(`${what} не найдена.`, { code: 'NOT_FOUND' }); } }
export class StorageError extends AppError { constructor(message, cause) { super(message, { code: 'STORAGE', cause }); } }
