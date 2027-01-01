import { AppError } from '../lib/errors.js';

export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Check the highlighted fields.', result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))));
      return;
    }
    req[target] = result.data;
    next();
  };
}
