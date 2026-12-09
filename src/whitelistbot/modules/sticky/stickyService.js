import { EmbedBuilder } from 'discord.js';
import { getSticky, setSticky, clearSticky, updateLastMessage } from './stickyStore.js';

function buildStickyMessage(payload) {
  if (payload.snapshot) {
    return {
      content: payload.snapshot.content ?? '',
      embeds: payload.snapshot.embeds ?? [],
      components: payload.snapshot.components ?? []
    };
  }

  // If no snapshot, prefer plain content to avoid mixing with other bot embeds.
  if (!payload.title) {
    return { content: payload.content ?? '' };
  }

  const embed = new EmbedBuilder()
    .setColor(payload.color ?? 0x0ea5e9)
    .setTitle(payload.title)
    .setDescription(payload.content ?? '')
    .setFooter({ text: 'Stickied Message' });

  return { embeds: [embed] };
}

export async function postSticky(channel, payload) {
  setSticky(channel.id, payload);
  return bumpSticky(channel);
}

export async function bumpSticky(channel) {
  const sticky = getSticky(channel.id);
  if (!sticky) return null;

  if (sticky.lastMessageId) {
    const old = await channel.messages.fetch(sticky.lastMessageId).catch(() => null);
    if (old) {
      const deleted = await old.delete().then(() => true).catch(() => false);
      if (!deleted) {
        // Fallback: try to edit in place to avoid piling up duplicates.
        const edited = await old.edit(buildStickyMessage(sticky)).then(() => true).catch(() => false);
        if (edited) {
          return old;
        }
        // If neither delete nor edit works, abort to prevent stacking messages.
        return null;
      }
    }
  }

  const message = await channel.send(buildStickyMessage(sticky));
  updateLastMessage(channel.id, message.id);
  return message;
}

export function removeSticky(channelId) {
  clearSticky(channelId);
}
