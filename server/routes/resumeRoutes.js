import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { handlePdfUpload } from '../middleware/upload.js';
import { aiAndUploadLimiter } from '../middleware/rateLimiters.js';
import {
  uploadResume,
  getResumeMetadata,
  deleteResume,
} from '../controllers/resumeController.js';

const router = Router();

router.use(protect);

router.post('/upload', aiAndUploadLimiter, handlePdfUpload, uploadResume);
router.get('/', getResumeMetadata);
router.delete('/', deleteResume);

export default router;
