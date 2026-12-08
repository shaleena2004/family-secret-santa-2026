import * as adminService from '../services/adminService.js';
import { updateEventSettings } from '../services/eventService.js';
import { generateSecretSantaDraw } from '../services/drawService.js';

export async function getSummary(_req, res, next) {
  try {
    const summary = await adminService.getDashboardSummary();
    return res.status(200).json(summary);
  } catch (err) {
    return next(err);
  }
}

export async function listParticipants(_req, res, next) {
  try {
    const participants = await adminService.getParticipants();
    return res.status(200).json({ participants });
  } catch (err) {
    return next(err);
  }
}

export async function createParticipant(req, res, next) {
  try {
    const participant = await adminService.createParticipant(req.validatedBody);
    return res.status(201).json({ participant });
  } catch (err) {
    return next(err);
  }
}

export async function updateParticipant(req, res, next) {
  try {
    const participant = await adminService.updateParticipant(
      req.params.id,
      req.validatedBody,
      req.user._id,
    );
    return res.status(200).json({ participant });
  } catch (err) {
    return next(err);
  }
}

export async function deleteParticipant(req, res, next) {
  try {
    const result = await adminService.deleteParticipant(req.params.id, req.user._id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const result = await adminService.resetParticipantPassword(
      req.params.id,
      req.validatedBody.newPassword,
    );
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function toggleStatus(req, res, next) {
  try {
    const participant = await adminService.toggleParticipantStatus(
      req.params.id,
      req.validatedBody.accountStatus,
      req.user._id,
    );
    return res.status(200).json({ participant });
  } catch (err) {
    return next(err);
  }
}

export async function updateEvent(req, res, next) {
  try {
    const event = await updateEventSettings(req.validatedBody);
    return res.status(200).json({ event });
  } catch (err) {
    return next(err);
  }
}

export async function generateDraw(req, res, next) {
  try {
    const result = await generateSecretSantaDraw(req.user._id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}
