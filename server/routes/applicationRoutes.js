import { Router } from 'express';
import {
  createApplication,
  getApplications,
  getApplicationById,
  updateApplication,
  updateApplicationStatus,
  deleteApplication,
  generateCoverLetter,
  generateInterviewQuestions,
} from '../controllers/applicationController.js';
import { protect } from '../middleware/auth.js';
import { aiAndUploadLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  listApplicationsSchema,
  objectIdParamsSchema,
  updateApplicationSchema,
  updateStatusSchema,
} from '../utils/schemas.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .post(validate(createApplicationSchema), createApplication)
  .get(validate(listApplicationsSchema), getApplications);
router
  .route('/:id')
  .get(validate(objectIdParamsSchema), getApplicationById)
  .put(validate(updateApplicationSchema), updateApplication)
  .delete(validate(objectIdParamsSchema), deleteApplication);
router.patch('/:id/status', validate(updateStatusSchema), updateApplicationStatus);
router.post(
  '/:id/cover-letter',
  aiAndUploadLimiter,
  validate(objectIdParamsSchema),
  generateCoverLetter
);
router.post(
  '/:id/interview-questions',
  aiAndUploadLimiter,
  validate(objectIdParamsSchema),
  generateInterviewQuestions
);

export default router;
