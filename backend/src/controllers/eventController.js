import { getPublicEventInfo } from '../services/eventService.js';

export async function getPublicEvent(_req, res, next) {
  try {
    const event = await getPublicEventInfo();
    return res.status(200).json(event);
  } catch (err) {
    return next(err);
  }
}
