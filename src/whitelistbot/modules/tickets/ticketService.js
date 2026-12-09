import { ChannelType, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { config } from '../../config/index.js';
import { withEmbedDefaults } from '../../utils/embeds.js';

function findCategory(categoryId) {
  return config.tickets.categories.find((c) => c.id === categoryId);
}

export function parseTicketTopic(topic = '') {
  const categoryMatch = topic.match(/Ticket category:\s*(.+?)\s*\|/i);
  const category = categoryMatch ? categoryMatch[1] : 'Unknown';
  const openerId = topic.match(/(\d{17,20})/)?.[1] ?? null;
  return { category, openerId };
}

export async function createTicketChannel(guild, categoryId, opener) {
  const categoryConfig = findCategory(categoryId);
  if (!categoryConfig) throw new Error('Ticket category not configured.');

  let parent = null;
  if (categoryConfig.categoryId) {
    parent = await guild.channels.fetch(categoryConfig.categoryId).catch(() => null);
  }
  if (!parent) {
    const existing = guild.channels.cache.find(
      (c) => c.type === ChannelType.GuildCategory && c.name === `${categoryConfig.label} Tickets`
    );
    parent =
      existing ||
      (await guild.channels
        .create({
          name: `${categoryConfig.label} Tickets`,
          type: ChannelType.GuildCategory
        })
        .catch(() => null));
  }

  const channel = await guild.channels.create({
    name: `ticket-${opener.user.username}-${Date.now().toString(36).slice(-4)}`,
    type: ChannelType.GuildText,
    parent: parent?.id ?? null,
    permissionOverwrites: [
      { id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] },
      {
        id: opener.id,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
      },
      {
        id: guild.members.me.id,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
      },
      ...(config.whitelist.staffRoleIds || []).map((roleId) => ({
        id: roleId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageMessages
        ]
      }))
    ],
    topic: `Ticket category: ${categoryConfig.label} | Opened by ${opener.user.tag} (${opener.id})`
  });

  return { channel, categoryConfig };
}

export async function postTicketWelcome(channel, opener, categoryLabel) {
  const embed = withEmbedDefaults(new EmbedBuilder())
    .setTitle(`Ticket: ${categoryLabel}`)
    .setDescription(
      `Thanks for opening a ticket, ${opener}. Please describe your issue and wait for staff to respond.\n\n` +
      'Use the buttons below to close or generate a transcript.'
    );

  return channel.send({ content: `${opener}`, embeds: [embed] });
}

export async function buildTranscript(channel) {
  return null;
}

export async function buildTranscriptHtml(channel) {
  try {
    const fetchChunk = async (before) => channel.messages.fetch({ limit: 100, before }).catch(() => null);
    let before;
    const collected = [];
    for (let i = 0; i < 5; i++) {
      const batch = await fetchChunk(before);
      if (!batch || batch.size === 0) break;
      const arr = [...batch.values()];
      collected.push(...arr);
      before = arr[arr.length - 1].id;
      if (collected.length >= 500) break;
    }
    const sorted = collected.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
    const rows = sorted
      .map((m) => {
        const content =
          (m.cleanContent || '')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '<br>') || '';

        const attachments = m.attachments?.size
          ? `<div class="atts">${[...m.attachments.values()]
              .map(
                (a) =>
                  `<div class="att"><a href="${a.url}" target="_blank">${a.name || 'attachment'}</a>${
                    a.contentType?.startsWith('image/')
                      ? `<br><img src="${a.url}" class="att-img">`
                      : ''
                  }</div>`
              )
              .join('')}</div>`
          : '';

        const body =
          content || attachments
            ? `${content ? `<div class="body">${content}</div>` : ''}${attachments}`
            : '<div class="body">&lt;empty&gt;</div>';

        return `<div class="msg"><div class="meta"><span class="user">${m.author.tag}</span><span class="time">${new Date(
          m.createdTimestamp
        ).toLocaleString()}</span></div>${body}</div>`;
      })
      .join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{font-family:Arial, sans-serif; background:#0f172a; color:#e2e8f0; padding:16px;}
      .msg{border:1px solid #1f2937; padding:10px; margin-bottom:8px; border-radius:6px; background:#111827;}
      .meta{font-size:12px; color:#94a3b8; margin-bottom:4px;}
      .user{font-weight:700;}
      .time{float:right;}
      .body{font-size:13px; color:#e5e7eb;}
      .atts{margin-top:6px;}
      .att{font-size:12px; margin-bottom:4px;}
      .att a{color:#93c5fd;}
      .att-img{max-width:480px; max-height:320px; border:1px solid #1f2937; margin-top:4px;}
    </style></head><body>
    <h2>Transcript for #${channel.name}</h2>
    ${rows || '<p>No messages captured.</p>'}
    </body></html>`;
    return Buffer.from(html, 'utf-8');
  } catch (error) {
    return Buffer.from(`Transcript unavailable (failed to fetch messages: ${error.message}).`, 'utf-8');
  }
}
