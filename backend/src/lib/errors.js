export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorResponse(error, requestId) {
  return {
    error: {
      code: error.code ?? 'INTERNAL_ERROR',
      message: error.status ? error.message : 'An unexpected error occurred.',
      ...(error.details ? { details: error.details } : {}),
      requestId,
    },
  };
}
