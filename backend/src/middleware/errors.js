import { AppError, errorResponse } from '../lib/errors.js';

export function notFound(req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', `No route matches ${req.method} ${req.originalUrl}.`));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error('Unhandled request error:', error.message);
  res.status(status).json(errorResponse(error, req.id));
}
