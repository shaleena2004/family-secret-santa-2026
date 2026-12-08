import { getMySantaStatus, revealMyAssignment } from '../services/memberService.js';

export async function getStatus(req, res, next) {
  try {
    const status = await getMySantaStatus(req.user._id);
    return res.status(200).json(status);
  } catch (err) {
    return next(err);
  }
}

export async function revealAssignment(req, res, next) {
  try {
    // Derive giverId strictly from verified JWT user, NEVER from request body/params
    const result = await revealMyAssignment(req.user._id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}
