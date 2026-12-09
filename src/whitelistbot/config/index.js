import { env } from './env.js';
import { logger } from '../logger/index.js';

const csvToArray = (value = '') =>
  String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
const jsonOr = (value, fallback) => {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};
const defaultTicketCategories = [
  { id: 'gang', label: 'Gang Application', emoji: '😈', categoryId: null, description: 'Apply as a gang or faction.' },
  { id: 'family', label: 'Familia Application', emoji: '👥', categoryId: null, description: 'Family / group applications.' },
  { id: 'pov', label: 'PoV Check', emoji: '🎥', categoryId: null, description: 'Submit POV for review.' },
  { id: 'appeal', label: 'Ban Appeal', emoji: '⚖️', categoryId: null, description: 'Appeal a ban or punishment.' },
  { id: 'tech', label: 'Technical Issue', emoji: '🛠️', categoryId: null, description: 'Report bugs or technical problems.' },
  { id: 'rp', label: 'Role Play Ticket', emoji: '🎭', categoryId: null, description: 'Role play related issues or reports.' },
  { id: 'exclusive', label: 'Exclusive Inquiry', emoji: '💎', categoryId: null, description: 'Special access or exclusive requests.' },
  { id: 'business', label: 'Business Exclusive', emoji: '💼', categoryId: null, description: 'Business-related inquiries.' },
  { id: 'streamer', label: 'Streamer Appeal', emoji: '📹', categoryId: null, description: 'Requests/appeals from streamers.' },
  { id: 'partnership', label: 'Partnership', emoji: '🤝', categoryId: null, description: 'Partnership requests or collaborations.' }
];

function parseCategories(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return defaultTicketCategories;
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch (error) {
    logger.warn('config', `Failed to parse TICKET_CATEGORIES; using defaults. ${error.message}`);
  }
  return defaultTicketCategories;
}

export const config = {
  app: {
    env: env.NODE_ENV,
    guildId: env.GUILD_ID,
    clientId: env.CLIENT_ID
  },
  database: {
    host: env.MYSQL_HOST,
    port: env.MYSQL_PORT,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
    connectionLimit: env.MYSQL_CONNECTION_LIMIT
  },
  whitelist: {
    channelId: env.WHITELIST_CHANNEL_ID,
    whitelistRoleId: env.WHITELIST_ROLE_ID,
    unverifiedRoleId: env.UNVERIFIED_ROLE_ID || null,
    logChannelId: env.LOG_CHANNEL_ID || null,
    staffRoleIds: env.STAFF_ROLE_IDS,
    voucherRoleIds: env.VOUCHER_ROLE_IDS,
    allowSelfVouch: env.ALLOW_SELF_VOUCH,
    requireVoucherRole: env.REQUIRE_VOUCHER_ROLE,
    preventBotVoucher: env.PREVENT_BOT_VOUCHER,
    preventDuplicateVouches: env.PREVENT_DUPLICATE_VOUCHES,
    enableApplicantDMs: env.ENABLE_APPLICANT_DMS
  },
  welcome: {
    channelId: env.WELCOME_CHANNEL_ID || null,
    imageUrl: env.WELCOME_IMAGE_URL || null,
    applyMessageUrl: env.WHITELIST_MESSAGE_URL || null
  },
  status: {
    fivemStatusUrl: env.FIVEM_STATUS_URL || null,
    fivemStatusName: env.FIVEM_STATUS_NAME || null,
    broadcastChannels: csvToArray(env.STATUS_BROADCAST_CHANNEL_IDS)
  },
  embeds: {
    color: env.EMBED_COLOR || '#0ea5e9',
    footerText: env.EMBED_FOOTER_TEXT || null,
    footerIcon: env.EMBED_FOOTER_ICON || null,
    authorName: env.EMBED_AUTHOR_NAME || null,
    authorIcon: env.EMBED_AUTHOR_ICON || null,
    logoUrl: env.EMBED_LOGO_URL || null
  },
  tickets: {
    categories: parseCategories(env.TICKET_CATEGORIES),
    logChannelId: env.TICKET_LOG_CHANNEL_ID || null
  }
};
