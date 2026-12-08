import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    giverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    revealedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

assignmentSchema.index({ eventId: 1, giverId: 1 }, { unique: true });
assignmentSchema.index({ eventId: 1, recipientId: 1 }, { unique: true });
assignmentSchema.index({ eventId: 1, revealedAt: 1 });

assignmentSchema.pre('validate', function preventSelfAssignment(next) {
  if (
    this.giverId &&
    this.recipientId &&
    this.giverId.toString() === this.recipientId.toString()
  ) {
    this.invalidate('recipientId', 'A participant cannot be assigned to themselves.');
  }
  next();
});

export const Assignment =
  mongoose.models.Assignment || mongoose.model('Assignment', assignmentSchema);
