import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please wait a few minutes and try again.',
  },
});

export const aiAndUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 10,
  skipFailedRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator(req) {
    if (req.user && req.user._id) {
      return `user:${req.user._id.toString()}`;
    }
    return ipKeyGenerator(req.ip || '127.0.0.1');
  },
  message: {
    error: 'Hourly limit reached for AI generation and resume uploads (10 per hour). Please try again later.',
  },
});
