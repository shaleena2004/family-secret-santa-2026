import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [1, 'Full name must be at least 1 character'],
      maxlength: [80, 'Full name cannot exceed 80 characters'],
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9_]{3,32}$/,
        'Username must be 3-32 lowercase letters, numbers, or underscores',
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
      required: true,
    },
    accountStatus: {
      type: String,
      enum: ['active', 'disabled'],
      default: 'active',
      required: true,
    },
    isChild: {
      type: Boolean,
      default: false,
      required: true,
    },
    hasRevealed: {
      type: Boolean,
      default: false,
      required: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

userSchema.index({ role: 1 });
userSchema.index({ accountStatus: 1 });
userSchema.index({ accountStatus: 1, role: 1 });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
