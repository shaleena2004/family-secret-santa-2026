import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Assignment } from '../models/Assignment.js';
import { AppError } from '../utils/errors.js';
import { generateDerangementPairs } from '../utils/derangement.js';
import { getOrCreateActiveEvent } from './eventService.js';

/**
 * Generates the Secret Santa draw once inside an atomic MongoDB transaction
 * for all active family members (role: 'member').
 * Administrator/organizer accounts are strictly excluded.
 * NEVER returns assignment pairs or recipient details.
 */
export async function generateSecretSantaDraw(adminUserId) {
  const session = await mongoose.startSession();
  let responsePayload;

  try {
    await session.withTransaction(async () => {
      const admin = await User.findById(adminUserId).session(session);
      if (!admin || admin.role !== 'admin' || admin.accountStatus !== 'active') {
        throw new AppError(
          'FORBIDDEN',
          'Only an active organizer can generate the Secret Santa draw.',
          403,
        );
      }

      const activeEvent = await getOrCreateActiveEvent(session);
      const now = new Date();

      const lockedEvent = await Event.findOneAndUpdate(
        {
          _id: activeEvent._id,
          drawStatus: { $in: ['pending', null] },
        },
        {
          $set: {
            drawStatus: 'completed',
            drawGeneratedAt: now,
          },
        },
        { new: true, session },
      );

      if (!lockedEvent) {
        throw new AppError(
          'DRAW_ALREADY_COMPLETED',
          'The Secret Santa draw has already been generated and cannot be changed.',
          409,
        );
      }

      const existingAssignmentsCount = await Assignment.countDocuments({
        eventId: lockedEvent._id,
      }).session(session);

      if (existingAssignmentsCount > 0) {
        throw new AppError(
          'DRAW_ALREADY_COMPLETED',
          'Assignments already exist for this event.',
          409,
        );
      }

      const eligibleMembers = await User.find({
        role: 'member',
        accountStatus: 'active',
      })
        .sort({ _id: 1 })
        .select('_id')
        .session(session);

      const requiredCount = lockedEvent.targetParticipants || 32;

      if (eligibleMembers.length > requiredCount) {
        throw new AppError(
          'MEMBER_CAPACITY_EXCEEDED',
          `Active family members (${eligibleMembers.length}) exceed the configured capacity of ${requiredCount}.`,
          409,
        );
      }

      if (eligibleMembers.length !== requiredCount) {
        throw new AppError(
          'INSUFFICIENT_PARTICIPANTS',
          `Exactly ${requiredCount} active family members are required to generate the draw (currently ${eligibleMembers.length} active, excluding organizer).`,
          400,
        );
      }

      const participantIds = eligibleMembers.map((u) => u._id.toString());
      const pairs = generateDerangementPairs(participantIds);

      await Assignment.insertMany(
        pairs.map((pair) => ({
          eventId: lockedEvent._id,
          giverId: pair.giverId,
          recipientId: pair.recipientId,
          revealedAt: null,
        })),
        { session },
      );

      responsePayload = {
        success: true,
        message: 'Secret Santa draw successfully generated!',
        family_members_count: participantIds.length,
        total_participants: participantIds.length,
        draw_status: lockedEvent.drawStatus,
        draw_generated_at: lockedEvent.drawGeneratedAt,
      };
    });
  } finally {
    await session.endSession();
  }

  return responsePayload;
}
