import { z } from 'zod';
import { APPLICATION_STATUSES } from '../models/Application.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const SORT_OPTIONS = [
  '-createdAt',
  'createdAt',
  '-updatedAt',
  'updatedAt',
  '-appliedDate',
  'appliedDate',
  'company',
  '-company',
  'status',
];

function isValidOptionalHttpUrl(val) {
  if (!val) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidOptionalDate(val) {
  if (val === null || val === '') return true;
  const d = new Date(val);
  return !Number.isNaN(d.getTime());
}

export const registerSchema = {
  body: z.object({
    name: z
      .string({ error: 'Name is required.' })
      .trim()
      .min(1, 'Name is required.')
      .max(100, 'Name must be 100 characters or fewer.'),
    email: z
      .string({ error: 'Email is required.' })
      .trim()
      .email('Please provide a valid email address.')
      .max(254, 'Email must be 254 characters or fewer.'),
    password: z
      .string({ error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters.')
      .max(128, 'Password must be 128 characters or fewer.'),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z
      .string({ error: 'Email is required.' })
      .trim()
      .email('Please provide a valid email address.')
      .max(254, 'Email must be 254 characters or fewer.'),
    password: z
      .string({ error: 'Password is required.' })
      .min(1, 'Password is required.')
      .max(128, 'Password must be 128 characters or fewer.'),
  }),
};

export const objectIdParamsSchema = {
  params: z.object({
    id: z.string().regex(OBJECT_ID_REGEX, 'Invalid application ID.'),
  }),
};

const applicationFieldsSchema = {
  company: z
    .string({ error: 'Company is required.' })
    .trim()
    .min(1, 'Company is required.')
    .max(150, 'Company must be 150 characters or fewer.'),
  role: z
    .string({ error: 'Role is required.' })
    .trim()
    .min(1, 'Role is required.')
    .max(150, 'Role must be 150 characters or fewer.'),
  jobDescription: z
    .string()
    .max(8000, 'Job description must be 8,000 characters or fewer.')
    .optional(),
  jobUrl: z
    .string()
    .trim()
    .max(2048, 'Job URL must be 2,048 characters or fewer.')
    .refine(isValidOptionalHttpUrl, 'Job URL must start with http:// or https://.')
    .optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  appliedDate: z
    .union([z.string(), z.null()])
    .refine(isValidOptionalDate, 'Applied date is invalid.')
    .optional(),
  notes: z
    .string()
    .max(5000, 'Notes must be 5,000 characters or fewer.')
    .optional(),
};

export const createApplicationSchema = {
  body: z.object(applicationFieldsSchema),
};

export const updateApplicationSchema = {
  params: objectIdParamsSchema.params,
  body: z.object({
    company: applicationFieldsSchema.company.optional(),
    role: applicationFieldsSchema.role.optional(),
    jobDescription: applicationFieldsSchema.jobDescription,
    jobUrl: applicationFieldsSchema.jobUrl,
    status: applicationFieldsSchema.status,
    appliedDate: applicationFieldsSchema.appliedDate,
    notes: applicationFieldsSchema.notes,
  }),
};

export const updateStatusSchema = {
  params: objectIdParamsSchema.params,
  body: z.object({
    status: z.enum(APPLICATION_STATUSES, {
      error: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`,
    }),
  }),
};

export const listApplicationsSchema = {
  query: z.object({
    status: z.union([z.literal(''), z.enum(['All', ...APPLICATION_STATUSES])]).optional(),
    search: z.string().max(200, 'Search query is too long.').optional(),
    sort: z.enum(SORT_OPTIONS).optional(),
  }),
};
