const mongoose = require('mongoose');

const markSchema = new mongoose.Schema(
  {
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    examName: {
      type: String,
      required: [true, 'Exam name is required'],
      trim: true,
    },
    scoreObtained: {
      type: Number,
      required: true,
    },
    totalScore: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

markSchema.index({ student: 1, section: 1, examName: 1 }, { unique: true });

module.exports = mongoose.model('Mark', markSchema);
