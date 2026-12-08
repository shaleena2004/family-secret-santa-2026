import { AppError } from '../utils/errors.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return next(
        new AppError(
          'INVALID_INPUT',
          firstIssue?.message || 'Invalid request payload.',
          400,
        ),
      );
    }
    req.validatedBody = parsed.data;
    return next();
  };
}
