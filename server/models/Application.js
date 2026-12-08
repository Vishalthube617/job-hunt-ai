import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
];

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: 150,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: 150,
    },
    jobDescription: {
      type: String,
      default: '',
      maxlength: 8000,
    },
    jobUrl: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2048,
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Wishlist',
    },
    appliedDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 5000,
    },
    coverLetter: {
      type: String,
      default: '',
    },
    interviewQuestions: {
      technical: { type: [String], default: [] },
      behavioral: { type: [String], default: [] },
      roleSpecific: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index({ user: 1, status: 1, createdAt: -1 });

const Application = mongoose.model('Application', applicationSchema);

export default Application;
