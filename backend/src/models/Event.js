import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    eventName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
      default: 'Family Christmas Party 2026',
    },
    giftBudgetMin: {
      type: Number,
      required: true,
      min: 0,
      default: 1000,
    },
    giftBudgetMax: {
      type: Number,
      required: true,
      min: 0,
      default: 2000,
    },
    currency: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 10,
      default: 'LKR',
    },
    eventDate: {
      type: Date,
      default: () => new Date('2026-12-25T18:30:00+05:30'),
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
      default: 'Colombo Family Home (Details to be updated)',
    },
    targetParticipants: {
      type: Number,
      required: true,
      min: 2,
      max: 500,
      default: 32,
    },
    drawStatus: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
      required: true,
    },
    drawGeneratedAt: {
      type: Date,
      default: null,
    },
    adminBootstrapped: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

eventSchema.pre('validate', function validateBudget(next) {
  if (this.giftBudgetMax < this.giftBudgetMin) {
    this.invalidate(
      'giftBudgetMax',
      'Maximum gift budget must be greater than or equal to minimum budget.',
    );
  }
  next();
});

export const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
