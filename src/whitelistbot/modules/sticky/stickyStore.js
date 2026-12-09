const stickies = new Map();

export function setSticky(channelId, payload) {
  stickies.set(channelId, { ...payload, lastMessageId: null });
}

export function clearSticky(channelId) {
  stickies.delete(channelId);
}

export function getSticky(channelId) {
  return stickies.get(channelId) || null;
}

export function updateLastMessage(channelId, messageId) {
  const existing = stickies.get(channelId);
  if (!existing) return;
  stickies.set(channelId, { ...existing, lastMessageId: messageId });
}
