import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime || !isPdfExt) {
      const err = new Error('Only PDF files are accepted.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

export function handlePdfUpload(req, res, next) {
  upload.single('resume')(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const sizeErr = new Error('Resume PDF must be 5 MB or smaller.');
        sizeErr.statusCode = 400;
        return next(sizeErr);
      }
      const uploadErr = new Error(err.message || 'File upload failed.');
      uploadErr.statusCode = 400;
      return next(uploadErr);
    }
    return next(err);
  });
}
