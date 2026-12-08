import mongoose from 'mongoose';

const resumeChunkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  text: {
    type: String,
    required: true,
  },
  embedding: {
    type: [Number],
    required: true,
  },
  chunkIndex: {
    type: Number,
    required: true,
  },
  sourceFileName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

resumeChunkSchema.index({ user: 1, chunkIndex: 1 });

const ResumeChunk = mongoose.model('ResumeChunk', resumeChunkSchema);

export default ResumeChunk;
