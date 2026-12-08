import path from 'path';
import ResumeChunk from '../models/ResumeChunk.js';
import { indexUserResume } from '../services/rag.js';

export async function uploadResume(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Please attach a PDF file in the "resume" field.' });
    }

    const header = req.file.buffer.subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      return res.status(400).json({ error: 'Uploaded file is not a valid PDF document.' });
    }

    const safeName = path.basename(req.file.originalname || 'resume.pdf').slice(0, 255);
    const metadata = await indexUserResume(req.user._id, req.file.buffer, safeName);

    return res.status(201).json({ resume: metadata });
  } catch (err) {
    next(err);
  }
}

export async function getResumeMetadata(req, res, next) {
  try {
    const [latestChunk, chunkCount] = await Promise.all([
      ResumeChunk.findOne({ user: req.user._id })
        .sort({ createdAt: -1 })
        .select('sourceFileName createdAt'),
      ResumeChunk.countDocuments({ user: req.user._id }),
    ]);

    if (!latestChunk || chunkCount === 0) {
      return res.status(200).json({ resume: null });
    }

    return res.status(200).json({
      resume: {
        fileName: latestChunk.sourceFileName,
        chunkCount,
        uploadedAt: latestChunk.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteResume(req, res, next) {
  try {
    await ResumeChunk.deleteMany({ user: req.user._id });
    return res.status(200).json({ message: 'Resume deleted.' });
  } catch (err) {
    next(err);
  }
}
