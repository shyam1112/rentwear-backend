import { AppError } from '../utils/errors.js';

// Zod validation middleware factory
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const messages = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
      return next(new AppError(messages, 400));
    }
    req.body = result.data;
    next();
  };
}
