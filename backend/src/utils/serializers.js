export function serializeUser(user, revealedAt = undefined) {
  const result = {
    id: user._id.toString(),
    full_name: user.fullName,
    username: user.username,
    role: user.role,
    participant_type: user.isChild ? 'child' : 'adult',
    is_child: Boolean(user.isChild),
    account_status: user.accountStatus,
    has_revealed: Boolean(user.hasRevealed),
    created_at: user.createdAt,
  };

  if (revealedAt !== undefined) {
    result.revealed_at = revealedAt;
  }

  return result;
}

export function serializeEvent(event) {
  return {
    id: event._id.toString(),
    event_name: event.eventName,
    gift_budget_min: event.giftBudgetMin,
    gift_budget_max: event.giftBudgetMax,
    currency: event.currency,
    event_date: event.eventDate,
    venue: event.venue,
    target_participants: event.targetParticipants,
    draw_status: event.drawStatus,
    draw_generated_at: event.drawGeneratedAt,
  };
}

export function serializePublicEvent(event) {
  return {
    event_name: event.eventName,
    gift_budget_min: event.giftBudgetMin,
    gift_budget_max: event.giftBudgetMax,
    currency: event.currency,
    event_date: event.eventDate,
    venue: event.venue,
    target_participants: event.targetParticipants,
  };
}
