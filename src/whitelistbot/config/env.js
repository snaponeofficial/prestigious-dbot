import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const csvToArray = (value) =>
  String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DISCORD_TOKEN: z.string().min(1),
  CLIENT_ID: z.string().min(1),
  GUILD_ID: z.string().min(1),
  MYSQL_HOST: z.string().min(1),
  MYSQL_PORT: z.coerce.number().int().positive().default(3306),
  MYSQL_USER: z.string().min(1),
  MYSQL_PASSWORD: z.string().default(''),
  MYSQL_DATABASE: z.string().min(1),
  MYSQL_CONNECTION_LIMIT: z.coerce.number().int().positive().default(10),
  WHITELIST_CHANNEL_ID: z.string().min(1),
  WHITELIST_ROLE_ID: z.string().min(1),
  UNVERIFIED_ROLE_ID: z.string().optional(),
  LOG_CHANNEL_ID: z.string().optional(),
  WELCOME_CHANNEL_ID: z.string().optional(),
  WELCOME_IMAGE_URL: z.string().optional(),
  WHITELIST_MESSAGE_URL: z.string().optional(),
  FIVEM_STATUS_URL: z.string().optional(),
  FIVEM_STATUS_NAME: z.string().optional(),
  EMBED_COLOR: z.string().optional(),
  EMBED_FOOTER_TEXT: z.string().optional(),
  EMBED_FOOTER_ICON: z.string().optional(),
  EMBED_AUTHOR_NAME: z.string().optional(),
  EMBED_AUTHOR_ICON: z.string().optional(),
  EMBED_LOGO_URL: z.string().optional(),
  STATUS_BROADCAST_CHANNEL_IDS: z.string().default(''),
  TICKET_CATEGORIES: z.string().default('[]'),
  TICKET_LOG_CHANNEL_ID: z.string().optional(),
  STAFF_ROLE_IDS: z.string().default(''),
  VOUCHER_ROLE_IDS: z.string().default(''),
  ALLOW_SELF_VOUCH: z.string().default('false'),
  REQUIRE_VOUCHER_ROLE: z.string().default('false'),
  PREVENT_BOT_VOUCHER: z.string().default('true'),
  PREVENT_DUPLICATE_VOUCHES: z.string().default('false'),
  ENABLE_APPLICANT_DMS: z.string().default('true')
});

// Accept the main bot's established Discord/DB names as aliases so both
// feature sets are configured from one .env file.
const source = {
  ...process.env,
  CLIENT_ID: process.env.CLIENT_ID || process.env.DISCORD_CLIENT_ID,
  GUILD_ID: process.env.GUILD_ID || process.env.DISCORD_GUILD_ID,
  MYSQL_HOST: process.env.DB_HOST || process.env.MYSQL_HOST || '127.0.0.1',
  MYSQL_PORT: process.env.DB_PORT || process.env.MYSQL_PORT || '3306',
  MYSQL_USER: process.env.DB_USER || process.env.MYSQL_USER,
  MYSQL_PASSWORD: process.env.DB_PASSWORD ?? process.env.MYSQL_PASSWORD ?? '',
  MYSQL_DATABASE: process.env.DB_NAME || process.env.MYSQL_DATABASE,
  MYSQL_CONNECTION_LIMIT:
    process.env.DB_CONNECTION_LIMIT || process.env.MYSQL_CONNECTION_LIMIT || '10'
};

const parsed = schema.safeParse(source);

if (!parsed.success) {
  console.error('Environment validation failed.');
  console.error(parsed.error.flatten().fieldErrors);
  throw new Error('Whitelist configuration is incomplete. See .env.example.');
}

const raw = parsed.data;

export const env = {
  ...raw,
  STAFF_ROLE_IDS: csvToArray(raw.STAFF_ROLE_IDS),
  VOUCHER_ROLE_IDS: csvToArray(raw.VOUCHER_ROLE_IDS),
  ALLOW_SELF_VOUCH: raw.ALLOW_SELF_VOUCH === 'true',
  REQUIRE_VOUCHER_ROLE: raw.REQUIRE_VOUCHER_ROLE === 'true',
  PREVENT_BOT_VOUCHER: raw.PREVENT_BOT_VOUCHER === 'true',
  PREVENT_DUPLICATE_VOUCHES: raw.PREVENT_DUPLICATE_VOUCHES === 'true',
  ENABLE_APPLICANT_DMS: raw.ENABLE_APPLICANT_DMS === 'true'
};
