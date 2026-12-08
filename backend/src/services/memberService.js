import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Assignment } from '../models/Assignment.js';
import { AppError } from '../utils/errors.js';
import { serializeEvent, serializeUser } from '../utils/serializers.js';
import { getOrCreateActiveEvent } from './eventService.js';

export async function getMySantaStatus(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('PROFILE_NOT_FOUND', 'Participant profile not found.', 404);
  }
  if (user.accountStatus !== 'active') {
    throw new AppError(
      'ACCOUNT_DISABLED',
      'Your account is currently disabled. Please contact the organizer.',
      403,
    );
  }
  if (user.role === 'admin') {
    throw new AppError(
      'ADMIN_NOT_ELIGIBLE',
      'Administrator accounts manage the event and do not participate in the Secret Santa draw.',
      403,
    );
  }

  const event = await getOrCreateActiveEvent();

  // NEVER select recipientId here
  const assignment = await Assignment.findOne({
    eventId: event._id,
    giverId: user._id,
  }).select('revealedAt -_id');

  const revealedAt = assignment?.revealedAt || null;

  return {
    profile: serializeUser(user),
    event: serializeEvent(event),
    has_assignment: Boolean(assignment),
    has_revealed: Boolean(revealedAt || user.hasRevealed),
    revealed_at: revealedAt,
  };
}

/**
 * Atomically reveals ONLY the authenticated member's own assigned recipient once.
 * Persists hasRevealed on User and revealedAt on Assignment inside a transaction.
 * Admin accounts are strictly excluded from participating or revealing.
 */
export async function revealMyAssignment(authenticatedUserId) {
  const session = await mongoose.startSession();
  let revealPayload;

  try {
    await session.withTransaction(async () => {
      const giver = await User.findById(authenticatedUserId).session(session);
      if (!giver) {
        throw new AppError('PROFILE_NOT_FOUND', 'Participant profile not found.', 404);
      }

      if (giver.accountStatus !== 'active') {
        throw new AppError(
          'ACCOUNT_DISABLED',
          'Your account is currently disabled. Please contact the organizer.',
          403,
        );
      }

      if (giver.role === 'admin') {
        throw new AppError(
          'ADMIN_NOT_ELIGIBLE',
          'Administrator accounts do not participate in the Secret Santa draw.',
          403,
        );
      }

      const event = await getOrCreateActiveEvent(session);
      if (event.drawStatus !== 'completed') {
        throw new AppError(
          'DRAW_NOT_READY',
          'The Secret Santa draw has not been generated yet. Check back soon!',
          400,
        );
      }

      if (giver.hasRevealed) {
        throw new AppError(
          'ALREADY_REVEALED',
          'You have already revealed your Secret Santa person. For security, it cannot be shown again.',
          409,
        );
      }

      const now = new Date();

      // Atomic conditional update prevents concurrent double-reveal race conditions
      const assignment = await Assignment.findOneAndUpdate(
        {
          eventId: event._id,
          giverId: giver._id,
          revealedAt: null,
        },
        { $set: { revealedAt: now } },
        { new: true, session },
      );

      if (!assignment) {
        const exists = await Assignment.exists({
          eventId: event._id,
          giverId: giver._id,
        }).session(session);

        if (exists) {
          throw new AppError(
            'ALREADY_REVEALED',
            'You have already revealed your Secret Santa person. For security, it cannot be shown again.',
            409,
          );
        }

        throw new AppError(
          'NO_ASSIGNMENT_FOUND',
          'No assignment was found for your account. Please contact the organizer.',
          404,
        );
      }

      const userUpdate = await User.updateOne(
        { _id: giver._id, hasRevealed: { $ne: true } },
        { $set: { hasRevealed: true } },
        { session },
      );

      if (userUpdate.modifiedCount !== 1) {
        throw new AppError(
          'ALREADY_REVEALED',
          'You have already revealed your Secret Santa person. For security, it cannot be shown again.',
          409,
        );
      }

      const recipient = await User.findById(assignment.recipientId)
        .select('fullName isChild role')
        .session(session);

      if (!recipient || recipient.role !== 'member') {
        throw new AppError('RECIPIENT_NOT_FOUND', 'Assigned recipient account is invalid.', 500);
      }

      revealPayload = {
        recipient_name: recipient.fullName,
        recipient_type: recipient.isChild ? 'child' : 'adult',
        revealed_at: assignment.revealedAt,
        gift_budget_min: event.giftBudgetMin,
        gift_budget_max: event.giftBudgetMax,
        currency: event.currency,
      };
    });
  } finally {
    await session.endSession();
  }

  return revealPayload;
}
