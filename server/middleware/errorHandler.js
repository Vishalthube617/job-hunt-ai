import { ZodError } from 'zod';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Route not found.' });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const firstIssue = err.issues?.[0];
    return res.status(400).json({
      error: firstIssue?.message || 'Validation failed.',
    });
  }

  if (err?.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message;
    return res.status(400).json({
      error: firstMsg || 'Validation failed.',
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier format.' });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ error: 'Duplicate value already exists.' });
  }

  const status = err?.statusCode || err?.status || 500;
  const message =
    status >= 500 && !err?.exposeMessage
      ? 'Internal server error.'
      : err.message || 'Request failed.';

  if (status >= 500) {
    console.error(err?.message || err);
  }

  return res.status(status).json({ error: message });
}
