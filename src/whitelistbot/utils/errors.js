export class AppError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'AppError';
    this.code = options.code ?? 'APP_ERROR';
    this.status = options.status ?? 400;
    this.expose = options.expose ?? true;
    this.meta = options.meta ?? null;
  }
}

export class PermissionError extends AppError {
  constructor(message = 'You do not have permission to do that.', options = {}) {
    super(message, { ...options, code: 'PERMISSION_DENIED', status: 403 });
    this.name = 'PermissionError';
  }
}

export class ValidationError extends AppError {
  constructor(message, options = {}) {
    super(message, { ...options, code: 'VALIDATION_ERROR', status: 400 });
    this.name = 'ValidationError';
  }
}
