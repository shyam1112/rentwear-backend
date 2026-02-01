export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

export const notFound = (resource = 'Resource') =>
  new AppError(`${resource} not found`, 404);

export const unauthorized = (msg = 'Unauthorized') =>
  new AppError(msg, 401);

export const forbidden = (msg = 'Forbidden') =>
  new AppError(msg, 403);

export const badRequest = (msg) =>
  new AppError(msg, 400);
