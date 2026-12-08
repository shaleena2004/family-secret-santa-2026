import { Event } from '../models/Event.js';
import { AppError } from '../utils/errors.js';
import { serializeEvent, serializePublicEvent } from '../utils/serializers.js';

export async function getOrCreateActiveEvent(session = null) {
  let query = Event.findOne().sort({ createdAt: 1 });
  if (session) query = query.session(session);
  let event = await query;

  if (!event) {
    const [created] = await Event.create(
      [
        {
          eventName: 'Family Christmas Party 2026',
          giftBudgetMin: 1000,
          giftBudgetMax: 2000,
          currency: 'LKR',
          eventDate: new Date('2026-12-25T18:30:00+05:30'),
          venue: 'Colombo Family Home (Details to be updated)',
          targetParticipants: 32,
          drawStatus: 'pending',
        },
      ],
      session ? { session } : undefined,
    );
    event = created;
  }

  return event;
}

export async function getPublicEventInfo() {
  const event = await getOrCreateActiveEvent();
  return serializePublicEvent(event);
}

export async function updateEventSettings(updates) {
  const event = await getOrCreateActiveEvent();

  const updated = await Event.findByIdAndUpdate(
    event._id,
    {
      $set: {
        eventName: updates.eventName,
        giftBudgetMin: updates.giftBudgetMin,
        giftBudgetMax: updates.giftBudgetMax,
        eventDate: updates.eventDate,
        venue: updates.venue,
        targetParticipants: updates.targetParticipants,
      },
    },
    { new: true, runValidators: true },
  );

  if (!updated) {
    throw new AppError('EVENT_NOT_FOUND', 'Event configuration not found.', 404);
  }

  return serializeEvent(updated);
}
