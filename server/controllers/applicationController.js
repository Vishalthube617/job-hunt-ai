import mongoose from 'mongoose';
import Application, { APPLICATION_STATUSES } from '../models/Application.js';
import {
  generateCoverLetterForApplication,
  generateInterviewQuestionsForApplication,
} from '../services/rag.js';

const ALLOWED_SORTS = new Set([
  '-createdAt',
  'createdAt',
  '-updatedAt',
  'updatedAt',
  '-appliedDate',
  'appliedDate',
  'company',
  '-company',
  'status',
]);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseApplicationPayload(body, { partial = false } = {}) {
  const errors = [];
  const data = {};

  if (!partial || body.company !== undefined) {
    if (typeof body.company !== 'string' || !body.company.trim()) {
      errors.push('Company is required.');
    } else if (body.company.trim().length > 150) {
      errors.push('Company must be 150 characters or fewer.');
    } else {
      data.company = body.company.trim();
    }
  }

  if (!partial || body.role !== undefined) {
    if (typeof body.role !== 'string' || !body.role.trim()) {
      errors.push('Role is required.');
    } else if (body.role.trim().length > 150) {
      errors.push('Role must be 150 characters or fewer.');
    } else {
      data.role = body.role.trim();
    }
  }

  if (body.jobDescription !== undefined) {
    if (typeof body.jobDescription !== 'string') {
      errors.push('Job description must be a string.');
    } else if (body.jobDescription.length > 8000) {
      errors.push('Job description must be 8,000 characters or fewer.');
    } else {
      data.jobDescription = body.jobDescription;
    }
  }

  if (body.jobUrl !== undefined) {
    if (typeof body.jobUrl !== 'string') {
      errors.push('Job URL must be a string.');
    } else {
      const trimmedUrl = body.jobUrl.trim();
      if (trimmedUrl.length > 2048) {
        errors.push('Job URL must be 2,048 characters or fewer.');
      } else if (!isValidHttpUrl(trimmedUrl)) {
        errors.push('Job URL must start with http:// or https://.');
      } else {
        data.jobUrl = trimmedUrl;
      }
    }
  }

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !APPLICATION_STATUSES.includes(body.status)) {
      errors.push(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`);
    } else {
      data.status = body.status;
    }
  }

  if (body.appliedDate !== undefined) {
    if (body.appliedDate === null || body.appliedDate === '') {
      data.appliedDate = null;
    } else if (typeof body.appliedDate === 'string' || body.appliedDate instanceof Date) {
      const parsedDate = new Date(body.appliedDate);
      if (Number.isNaN(parsedDate.getTime())) {
        errors.push('Applied date is invalid.');
      } else {
        data.appliedDate = parsedDate;
      }
    } else {
      errors.push('Applied date is invalid.');
    }
  }

  if (body.notes !== undefined) {
    if (typeof body.notes !== 'string') {
      errors.push('Notes must be a string.');
    } else if (body.notes.length > 5000) {
      errors.push('Notes must be 5,000 characters or fewer.');
    } else {
      data.notes = body.notes;
    }
  }

  return { errors, data };
}

export async function createApplication(req, res, next) {
  try {
    const { errors, data } = parseApplicationPayload(req.body ?? {});
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0] });
    }

    const application = await Application.create({
      ...data,
      user: req.user._id,
    });

    return res.status(201).json({ application });
  } catch (err) {
    next(err);
  }
}

export async function getApplications(req, res, next) {
  try {
    const { status, search, sort = '-createdAt' } = req.query;
    const filter = { user: req.user._id };

    if (status !== undefined && status !== '' && status !== 'All') {
      if (typeof status !== 'string' || !APPLICATION_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    if (search !== undefined && search !== '') {
      if (typeof search !== 'string') {
        return res.status(400).json({ error: 'Invalid search query.' });
      }
      const trimmedSearch = search.trim();
      if (trimmedSearch) {
        const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
        filter.$or = [{ company: regex }, { role: regex }];
      }
    }

    const sortOption = typeof sort === 'string' && ALLOWED_SORTS.has(sort) ? sort : '-createdAt';

    const [applications, summaryAgg] = await Promise.all([
      Application.find(filter).sort(sortOption),
      Application.aggregate([
        { $match: { user: req.user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const counts = {
      All: 0,
      Wishlist: 0,
      Applied: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };
    for (const row of summaryAgg) {
      if (row._id in counts) {
        counts[row._id] = row.count;
        counts.All += row.count;
      }
    }

    return res.status(200).json({ applications, counts });
  } catch (err) {
    next(err);
  }
}

export async function getApplicationById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const application = await Application.findOne({ _id: id, user: req.user._id });
    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    return res.status(200).json({ application });
  } catch (err) {
    next(err);
  }
}

export async function updateApplication(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const { errors, data } = parseApplicationPayload(req.body ?? {}, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0] });
    }

    const application = await Application.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    return res.status(200).json({ application });
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const { status } = req.body ?? {};
    if (typeof status !== 'string' || !APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`,
      });
    }

    const application = await Application.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    return res.status(200).json({ application });
  } catch (err) {
    next(err);
  }
}

export async function deleteApplication(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const application = await Application.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    return res.status(200).json({ message: 'Application deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function generateCoverLetter(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const application = await Application.findOne({ _id: id, user: req.user._id });
    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const { coverLetter, isGeneric } = await generateCoverLetterForApplication(
      req.user._id,
      application
    );

    application.coverLetter = coverLetter;
    await application.save();

    return res.status(200).json({ coverLetter, isGeneric, application });
  } catch (err) {
    next(err);
  }
}

export async function generateInterviewQuestions(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const application = await Application.findOne({ _id: id, user: req.user._id });
    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const { interviewQuestions, isGeneric } = await generateInterviewQuestionsForApplication(
      req.user._id,
      application
    );

    application.interviewQuestions = interviewQuestions;
    await application.save();

    return res.status(200).json({ interviewQuestions, isGeneric, application });
  } catch (err) {
    next(err);
  }
}
