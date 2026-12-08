import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Assignment } from '../models/Assignment.js';
import { AppError } from '../utils/errors.js';
import { serializeEvent, serializeUser } from '../utils/serializers.js';
import { getOrCreateActiveEvent } from './eventService.js';
import { hashPassword } from './authService.js';

async function assertMemberCapacityAvailable(event, excludeUserId = null) {
  const capacity = event.targetParticipants || 32;
  const query = { role: 'member', accountStatus: 'active' };
  if (excludeUserId) {
    query._id = { $ne: excludeUserId };
  }
  const activeMemberCount = await User.countDocuments(query);
  if (activeMemberCount >= capacity) {
    throw new AppError(
      'MEMBER_CAPACITY_REACHED',
      `Maximum capacity of ${capacity} active family members (excluding the organizer) has been reached.`,
      409,
    );
  }
}

async function assertSingleOrganizerLimit(excludeUserId = null) {
  const query = { role: 'admin', accountStatus: 'active' };
  if (excludeUserId) {
    query._id = { $ne: excludeUserId };
  }
  const existingAdmin = await User.countDocuments(query);
  if (existingAdmin >= 1) {
    throw new AppError(
      'ORGANIZER_ALREADY_EXISTS',
      'Only 1 active organizer account is allowed. Add family members with the "member" role.',
      409,
    );
  }
}

export async function getDashboardSummary() {
  const event = await getOrCreateActiveEvent();

  const [
    activeFamilyMembers,
    disabledFamilyMembers,
    totalFamilyMembers,
    familyAdultCount,
    familyChildCount,
    activeOrganizers,
    revealedCount,
  ] = await Promise.all([
    User.countDocuments({ role: 'member', accountStatus: 'active' }),
    User.countDocuments({ role: 'member', accountStatus: 'disabled' }),
    User.countDocuments({ role: 'member' }),
    User.countDocuments({ role: 'member', accountStatus: 'active', isChild: false }),
    User.countDocuments({ role: 'member', accountStatus: 'active', isChild: true }),
    User.countDocuments({ role: 'admin', accountStatus: 'active' }),
    Assignment.countDocuments({
      eventId: event._id,
      revealedAt: { $ne: null },
    }),
  ]);

  const familyMemberCapacity = event.targetParticipants || 32;

  return {
    event: serializeEvent(event),
    stats: {
      family_members_count: activeFamilyMembers,
      total_family_members: totalFamilyMembers,
      disabled_family_members: disabledFamilyMembers,
      family_member_capacity: familyMemberCapacity,
      organizer_count: activeOrganizers,
      organizer_excluded: true,
      total_draw_participants: activeFamilyMembers,
      target_draw_participants: familyMemberCapacity,
      family_adult_count: familyAdultCount,
      family_child_count: familyChildCount,
      total_participants: activeFamilyMembers,
      active_participants: activeFamilyMembers,
      disabled_participants: disabledFamilyMembers,
      adult_count: familyAdultCount,
      child_count: familyChildCount,
      revealed_count: revealedCount,
    },
  };
}

export async function getParticipants() {
  const event = await getOrCreateActiveEvent();

  // Admin must NEVER be included in the Secret Santa participant list.
  // Select ONLY giverId and revealedAt — never expose assigned target fields.
  const [members, revealRecords] = await Promise.all([
    User.find({ role: 'member' }).sort({ createdAt: 1 }),
    Assignment.find({ eventId: event._id }).select('giverId revealedAt -_id'),
  ]);

  const revealedAtByGiver = new Map(
    revealRecords.map((record) => [record.giverId.toString(), record.revealedAt || null]),
  );

  return members.map((user) => {
    const revealedAt = revealedAtByGiver.get(user._id.toString()) ?? null;
    return serializeUser(user, revealedAt);
  });
}

export async function createParticipant({ fullName, username, password, isChild, role }) {
  const event = await getOrCreateActiveEvent();
  if (event.drawStatus === 'completed') {
    throw new AppError(
      'DRAW_COMPLETED',
      'Cannot add new participants after the Secret Santa draw has been generated.',
      409,
    );
  }

  if (role === 'admin') {
    await assertSingleOrganizerLimit();
  } else {
    await assertMemberCapacityAvailable(event);
  }

  const existing = await User.exists({ username });
  if (existing) {
    throw new AppError('DUPLICATE_USERNAME', `Username "${username}" is already taken.`, 409);
  }

  const passwordHash = await hashPassword(password);
  const created = await User.create({
    fullName,
    username,
    passwordHash,
    role,
    isChild: Boolean(isChild),
    accountStatus: 'active',
    hasRevealed: false,
  });

  return serializeUser(created, null);
}

export async function updateParticipant(targetId, { fullName, username, isChild, role }, actorId) {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new AppError('INVALID_INPUT', 'Invalid participant ID.', 400);
  }

  if (targetId === actorId.toString() && role !== 'admin') {
    throw new AppError('CANNOT_DEMOTE_SELF', 'You cannot remove your own organizer role.', 400);
  }

  const target = await User.findById(targetId);
  if (!target) {
    throw new AppError('NOT_FOUND', 'Participant not found.', 404);
  }

  if (target.role !== role && target.accountStatus === 'active') {
    if (role === 'admin') {
      await assertSingleOrganizerLimit(targetId);
    } else {
      const event = await getOrCreateActiveEvent();
      await assertMemberCapacityAvailable(event, targetId);
    }
  }

  if (target.username !== username) {
    const duplicate = await User.exists({ username, _id: { $ne: targetId } });
    if (duplicate) {
      throw new AppError('DUPLICATE_USERNAME', `Username "${username}" is already taken.`, 409);
    }
  }

  target.fullName = fullName;
  target.username = username;
  target.isChild = Boolean(isChild);
  target.role = role;
  await target.save();

  return serializeUser(target);
}

export async function deleteParticipant(targetId, actorId) {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new AppError('INVALID_INPUT', 'Invalid participant ID.', 400);
  }

  const event = await getOrCreateActiveEvent();
  if (event.drawStatus === 'completed') {
    throw new AppError(
      'DRAW_COMPLETED',
      'Participants cannot be removed after the Secret Santa draw has been generated.',
      409,
    );
  }

  if (targetId === actorId.toString()) {
    throw new AppError(
      'CANNOT_DELETE_SELF',
      'You cannot delete your own organizer account.',
      400,
    );
  }

  const deleted = await User.findByIdAndDelete(targetId);
  if (!deleted) {
    throw new AppError('NOT_FOUND', 'Participant not found.', 404);
  }

  return { success: true, deleted_id: targetId };
}

export async function resetParticipantPassword(targetId, newPassword) {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new AppError('INVALID_INPUT', 'Invalid participant ID.', 400);
  }

  const passwordHash = await hashPassword(newPassword);

  const updated = await User.findByIdAndUpdate(
    targetId,
    {
      $set: { passwordHash },
      $inc: { tokenVersion: 1 },
    },
    { new: true },
  );

  if (!updated) {
    throw new AppError('NOT_FOUND', 'Participant not found.', 404);
  }

  return { success: true };
}

export async function toggleParticipantStatus(targetId, accountStatus, actorId) {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new AppError('INVALID_INPUT', 'Invalid participant ID.', 400);
  }

  if (targetId === actorId.toString() && accountStatus === 'disabled') {
    throw new AppError(
      'CANNOT_DISABLE_SELF',
      'You cannot deactivate your own organizer account.',
      400,
    );
  }

  const target = await User.findById(targetId);
  if (!target) {
    throw new AppError('NOT_FOUND', 'Participant not found.', 404);
  }

  if (accountStatus === 'active' && target.accountStatus !== 'active') {
    if (target.role === 'admin') {
      await assertSingleOrganizerLimit(targetId);
    } else {
      const event = await getOrCreateActiveEvent();
      await assertMemberCapacityAvailable(event, targetId);
    }
  }

  target.accountStatus = accountStatus;
  await target.save();

  return serializeUser(target);
}
