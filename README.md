# Prestigious Discord Bot

A single modular Discord bot combining VIP asset management, whitelist applications, tickets, welcome cards, FiveM status, moderation, utilities, and announcements. All features use the same Discord token, application, guild, login, and slash-command registration.

## Included workflow

- Vouch-first whitelist applications with staff review, notes, approval, denial, logs, and role assignment.
- Ticket panels, claiming, closing reasons, and transcripts.
- Welcome cards and direct-message application instructions.
- FiveM status presence and staff status broadcasts.
- Moderation and utility commands, including bot/server information.
- Bronze, Gold, and Platinum subscriptions with separate Discord roles.
- `/vip panel` posts the **Request Update** panel.
- `/vip help` staff command guide plus `/vip grant`, `/vip renew`, `/vip upgrade`, `/vip expire`, `/vip revoke`, and `/vip status` administration commands.
- One private upload workspace per member.
- Banner validation: GIF, PNG, or JPG, up to 12 MB.
- Audio validation: MP3 up to 5 MB. Longer tracks are cut off when the in-game welcome card closes.
- Staff approval/denial and a four-hour post-approval cooldown.
- Permanent approval/denial audit embeds in a configured results channel.
- MySQL-backed subscriptions and application history for production deployments.
- Immediate tier-role updates plus automatic role reconciliation every minute.
- Seven-day, three-day, and one-day renewal reminders with private renewal tickets.
- Permanent subscription-event auditing for grants, renewals, upgrades, expirations, and revocations.
- Draft expiration metadata (one hour) with persistent storage in the unified MySQL database.
- Authenticated API consumed by `niprosoft-welcomer`.
- Platinum-only deathcam background and audio API consumed by `niprosoft-deathcam`.
- Existing Lua entries remain available if the bot API is offline or a member has no approved API asset.

Discord does not support file inputs inside its modal dialogs. The bot therefore uses the closest native flow: buttons select the asset slot and the member sends the file attachment inside their private channel.

## Requirements

- Node.js 22 or newer
- A Discord application and bot
- A public HTTPS URL or reverse proxy that can reach the bot's `/media` route
- FiveM server outbound HTTP access to that URL

## Bot setup

1. Copy `.env.example` to `.env` and fill every Discord ID and secret.
2. Generate `API_KEY` as a long random secret. Do not reuse the Discord token.
3. Install and start:

   ```powershell
   npm install
   npm start
   ```

4. Enable the **Server Members Intent** and **Message Content Intent** in the Discord developer portal. These are needed for welcome/role features and upload attachments.
5. Invite the bot with these permissions: View Channels, Send Messages, Read Message History, Attach Files, Manage Channels, and Manage Roles. Put the bot role above all three VIP roles.
6. Run `/vip panel` in the desired public channel.
7. Grant a membership, for example `/vip grant member:@Member tier:Gold VIP months:1`.

Create a staff-visible text channel such as `VIP-UPDATE-RESULTS`, copy its channel ID, and set `VIP_RESULTS_CHANNEL_ID` in `.env`. The bot needs View Channel, Send Messages, Embed Links, and Attach Files permissions there. Each review posts its application ID, member, tier, reviewer, asset links, decision, and banner preview.

Set `BRAND_FOOTER=NextGenRP` (or your preferred network name) to control the small footer shown at the bottom of VIP embeds. Completed ticket summaries include a pinned **Close Ticket** button. The requester or staff must confirm before the bot permanently deletes the ticket channel; approved media remains stored and active.

Guild slash commands are registered automatically at startup, so they normally appear within seconds.

The whitelist feature reuses `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, and `DISCORD_GUILD_ID`; do not create a second Discord application or token. VIP subscriptions, VIP sessions, subscription audits, and whitelist applications all use the single MySQL database configured by `DB_*` and the same connection pool. Add the `WHITELIST_*`, ticket, welcome, status, and embed-design values documented in `.env.example`.

## MySQL installation and role synchronization

OneSync is not required for Discord role synchronization. The Discord bot owns role changes, while one MySQL database stores subscriptions, expiry dates, approved assets, VIP ticket history, subscription audits, and whitelist applications durably.

1. Import `db/install.sql` into MySQL or MariaDB.
2. Create a dedicated database user using the commented commands at the top of that file, with a strong password.
3. Configure `.env`:

   ```env
   STORAGE_DRIVER=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=prestigious_vip
   DB_PASSWORD=your-strong-database-password
   DB_NAME=prestigious_vip
   DB_CONNECTION_LIMIT=5
   VIP_SYNC_INTERVAL_SECONDS=60
   VIP_REMINDER_INTERVAL_MINUTES=60
   VIP_GRACE_PERIOD_HOURS=24
   ```

4. If you already used JSON storage, migrate it before starting the bot in MySQL mode:

   ```powershell
   npm run migrate:mysql
   ```

5. Start the bot normally with `npm start`.

Grants, tier changes, renewals, and revocations update Discord immediately. The reconciliation loop runs every 60 seconds by default: active members receive the correct single tier role, members beyond the configured expiry grace period lose every VIP tier role, and a subscription renewed before or after expiry keeps or restores the correct role. Approved FiveM asset metadata remains attached to the subscription when it is renewed.

Use `/vip grant` only for a new or previously expired membership, `/vip renew` to add months without changing the tier, and `/vip upgrade` to move an active member to a higher tier without changing their expiration date. `/vip expire` ends access immediately; `/vip revoke` removes the subscription record entirely.

Members receive DM reminders seven, three, and one day before expiry. **Request Renewal** opens a private ticket where staff can confirm a one-, three-, or six-month renewal. Natural expiry disables FiveM asset access immediately while the Discord role remains during the configurable grace period. Renewing during or after expiry restores the correct role and preserves all approved assets. Re-run `db/install.sql` after upgrading an existing installation so the `vip_subscription_events` audit table is created.

## Same-host FiveM setup

When the FiveM server and Discord bot run on the same machine, use two different addresses:

- `vip_api_url` is `http://127.0.0.1:3100`. Both FiveM VIP resources use it.
- `PUBLIC_BASE_URL` is a public HTTPS origin such as `https://vip.example.com`. Player NUI browsers use it for banners and audio.

Keep `API_LOCAL_ONLY=true`. This rejects external requests to `/api` even if port 3100 is reachable, while `/media` remains available to players. The recommended deployment is an HTTPS reverse proxy that exposes `/media` and forwards it to `127.0.0.1:3100`. If the proxy supports path rules, do not publish `/api` at all.

The public media address cannot be `127.0.0.1`: inside a player's NUI browser that address means the player's own computer, not the FiveM host.

Add the following to `server.cfg`. These are server-only convars; never put the API key in a shared/client Lua file.

```cfg
set vip_api_url "http://127.0.0.1:3100"
set vip_api_key "the-same-long-value-as-API_KEY"
set vip_discord_bot_token "your-rotated-discord-token"

ensure niprosoft-welcomer
ensure niprosoft-deathcam
```

Example bot values for this layout:

```env
API_KEY=use-a-long-random-value
API_LOCAL_ONLY=true
PUBLIC_BASE_URL=https://vip.example.com
PORT=3100
```

The FiveM NUI loads approved banner/audio files from `/media/...` on `PUBLIC_BASE_URL`.

The bot endpoint can be checked with `GET /health`. Player data is returned from `GET /api/v1/players/:discordId/welcome` only when the request includes `Authorization: Bearer <API_KEY>`.

## Platinum deathcam setup

The `niprosoft-deathcam` integration looks up the killer's active subscription. Approved Deathcam Banner and Deathcam Audio are returned only for active Platinum members. Everyone else uses the configured legacy/default background without custom audio.

Both VIP resources use the single shared configuration block shown above. The deathcam uses `vip_api_url` and `vip_api_key` to retrieve approved media and `vip_discord_bot_token` to retrieve the killer's Discord avatar.

Keep all three values server-only. The legacy `welcomer_*` and `deathcam_*` convar names remain supported for existing installations, but new installations only need the shared `vip_*` names.

Deathcam audio follows `Config.duration` and stops when the deathcam closes. Both custom media URLs must use the public HTTPS `PUBLIC_BASE_URL`. API results are cached for ten seconds, so newly approved Platinum media becomes available quickly without restarting FiveM.

## VIP autofarm item multipliers

The `cfx-cs-autofarm` integration applies the active Discord VIP tier only to collected item quantities:

- Bronze VIP: x1.25 items
- Gold VIP: x1.75 items
- Platinum VIP: x2.25 items
- No active VIP: x1.00 items

It does not add or modify EXP. The multiplier is resolved server-side through the protected `vip_api_url` and `vip_api_key`, cached for ten seconds, rounded to the nearest whole item, and included in the inventory-capacity check. Add `ensure cfx-cs-autofarm` after ESX, ox_lib, and ox_inventory.

## Project layout

```text
src/
  core/store.js          persistent storage boundary
  features/vip/          commands, Discord views, tiers, and business rules
  api.js                 FiveM HTTP bridge
  config.js              environment configuration
  index.js               small application bootstrap
scripttoworkon/
  niprosoft-welcomer/    updated FiveM welcome resource
  niprosoft-deathcam/    Platinum deathcam background/audio integration
  cfx-cs-autofarm/       VIP item reward multiplier integration
```

Each future bot function should be a separate folder under `src/features` and install its own interaction/event handlers from `src/index.js`.

## Staff announcements

Use `/say` to publish an announcement in the current channel or another selected text/announcement channel. Staff can choose a plain message or a branded embed and optionally provide a title, bronze/gold/platinum or hex color, HTTPS image URL, uploaded image/GIF, and footer.

Mentions are disabled by default so pasted text cannot unexpectedly ping members. Set `allow_mentions` to `True` only when the announcement should notify users, roles, or everyone. The bot requires permission to view and send messages in the selected channel.

## Security note

The original deathcam resource configuration contained a Discord bot token. It has been removed. Reset that token in the Discord developer portal before using this project; deleting it from the current file does not invalidate the exposed credential or erase it from older copies/history.

