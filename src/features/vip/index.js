const {
  ChannelType,
  EmbedBuilder,
  Events,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} = require("discord.js");
const { TIERS, ASSETS } = require("./tiers");
const {
  panelView,
  helpView,
  workspaceView,
  reviewView,
  resultView,
  completedTicketView,
  deleteConfirmationView,
  renewalReminderView,
  renewalTicketView,
  subscriptionEventView,
  renewalConfirmationView,
  renewalCompletedTicketView,
} = require("./views");

const command = new SlashCommandBuilder()
  .setName("vip")
  .setDescription("Manage VIP memberships and assets")
  .addSubcommand((sub) => sub.setName("help").setDescription("Show the staff VIP command guide"))
  .addSubcommand((sub) => sub.setName("panel").setDescription("Post the VIP asset update panel"))
  .addSubcommand((sub) =>
    sub
      .setName("grant")
      .setDescription("Grant or extend a VIP membership")
      .addUserOption((option) => option.setName("member").setDescription("VIP member").setRequired(true))
      .addStringOption((option) =>
        option
          .setName("tier")
          .setDescription("Membership tier")
          .setRequired(true)
          .addChoices(
            { name: "Bronze VIP", value: "bronze" },
            { name: "Gold VIP", value: "gold" },
            { name: "Platinum VIP", value: "platinum" },
          ),
      )
      .addIntegerOption((option) =>
        option.setName("months").setDescription("Number of months").setMinValue(1).setMaxValue(24).setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("renew")
      .setDescription("Extend a member's existing VIP subscription")
      .addUserOption((option) => option.setName("member").setDescription("VIP member").setRequired(true))
      .addIntegerOption((option) =>
        option.setName("months").setDescription("Months to add").setMinValue(1).setMaxValue(24).setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("upgrade")
      .setDescription("Upgrade an active VIP subscription without changing its expiration")
      .addUserOption((option) => option.setName("member").setDescription("VIP member").setRequired(true))
      .addStringOption((option) =>
        option
          .setName("tier")
          .setDescription("Higher membership tier")
          .setRequired(true)
          .addChoices(
            { name: "Gold VIP", value: "gold" },
            { name: "Platinum VIP", value: "platinum" },
          ),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("expire")
      .setDescription("Expire a VIP subscription immediately")
      .addUserOption((option) => option.setName("member").setDescription("VIP member").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("revoke")
      .setDescription("Revoke a VIP membership")
      .addUserOption((option) => option.setName("member").setDescription("VIP member").setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName("status")
      .setDescription("Show a VIP membership")
      .addUserOption((option) => option.setName("member").setDescription("VIP member").setRequired(true)),
  );

function isStaff(member, config) {
  return member.permissions.has(PermissionFlagsBits.ManageRoles) || member.roles.cache.has(config.discord.staffRoleId);
}

async function getTicketCategoryId(guild, config) {
  if (!config.discord.categoryId) return null;
  const category = guild.channels.cache.get(config.discord.categoryId)
    || await guild.channels.fetch(config.discord.categoryId).catch(() => null);
  if (!category || category.type !== ChannelType.GuildCategory) {
    throw new Error(`VIP_CATEGORY_ID (${config.discord.categoryId}) must reference a Discord category.`);
  }
  return category.id;
}

async function syncTierRole(member, tier, config) {
  const allRoles = Object.values(config.discord.roleIds);
  const remove = allRoles.filter((roleId) => roleId !== config.discord.roleIds[tier] && member.roles.cache.has(roleId));
  if (remove.length) await member.roles.remove(remove, "VIP tier changed");
  const expectedRole = config.discord.roleIds[tier];
  if (expectedRole && !member.roles.cache.has(expectedRole)) {
    await member.roles.add(expectedRole, "VIP membership synchronized");
  }
}

async function removeVipRoles(member, config, reason) {
  const roles = Object.values(config.discord.roleIds).filter((id) => member.roles.cache.has(id));
  if (roles.length) await member.roles.remove(roles, reason);
}

function installVipFeature(client, service, config) {
  async function postSubscriptionEvent(event, subscription = null) {
    if (!event) return;
    const channel = await client.channels.fetch(config.discord.resultsChannelId).catch(() => null);
    if (channel?.isTextBased()) {
      await channel.send(subscriptionEventView(event, subscription, config)).catch(console.error);
    }
  }

  async function notifyRenewal(userId, subscription, months) {
    const user = await client.users.fetch(userId).catch(() => null);
    if (user) await user.send(renewalConfirmationView(subscription, months, config)).catch(() => {});
  }

  async function reconcileVipRoles() {
    const guild = await client.guilds.fetch(config.discord.guildId);
    for (const subscription of Object.values(service.store.data.subscriptions)) {
      if (new Date(subscription.expiresAt) <= new Date()) {
        const event = await service.recordAutomaticExpiration(subscription.discordId, client.user.id);
        if (event) await postSubscriptionEvent(event, subscription);
      }
      const member = guild.members.cache.get(subscription.discordId)
        || await guild.members.fetch(subscription.discordId).catch(() => null);
      if (!member) continue;
      if (service.isRoleEntitled(subscription)) {
        await syncTierRole(member, subscription.tier, config).catch(console.error);
      } else {
        await removeVipRoles(member, config, "VIP membership and grace period expired").catch(console.error);
      }
    }
  }

  async function sendRenewalReminders() {
    const thresholds = [1, 3, 7];
    for (const subscription of Object.values(service.store.data.subscriptions)) {
      const remainingMs = new Date(subscription.expiresAt).getTime() - Date.now();
      if (remainingMs <= 0) continue;
      const remainingDays = remainingMs / (24 * 60 * 60 * 1000);
      const state = subscription.reminderState?.expiry === subscription.expiresAt
        ? subscription.reminderState
        : { expiry: subscription.expiresAt, sent: [] };
      const threshold = thresholds.find((days) => remainingDays <= days && !state.sent.includes(days));
      if (!threshold) continue;
      const user = await client.users.fetch(subscription.discordId).catch(() => null);
      const sent = user && await user.send(renewalReminderView(subscription, config, threshold)).then(() => true).catch(() => false);
      if (sent) {
        for (const days of thresholds.filter((days) => days >= threshold)) {
          if (!state.sent.includes(days)) state.sent.push(days);
        }
        subscription.reminderState = state;
        await service.store.save();
      }
    }
  }

  async function expireInactiveDrafts() {
    let changed = false;
    for (const session of Object.values(service.store.data.sessions)) {
      if (!["draft", "renewal_pending"].includes(session.status) || new Date(session.expiresAt) > new Date()) continue;
      session.status = "expired";
      changed = true;
      const channel = await client.channels.fetch(session.channelId).catch(() => null);
      if (!channel?.isTextBased()) continue;
      const label = session.kind === "renewal" ? "renewal request" : "VIP draft";
      await channel.send(`<@${session.discordId}> This ${label} expired due to inactivity.`).catch(() => {});
      await channel.permissionOverwrites?.edit(session.discordId, { SendMessages: false }).catch(() => {});
      await channel.setName(`expired-${channel.name}`.slice(0, 100)).catch(() => {});
    }
    if (changed) await service.store.save();
  }

  async function ensureCompletedTicketControls() {
    let changed = false;
    for (const session of Object.values(service.store.data.sessions)) {
      if (!["approved", "denied", "cancelled", "renewed", "renewal_denied"].includes(session.status) || session.closeControlMessageId) continue;
      const channel = await client.channels.fetch(session.channelId).catch(() => null);
      if (!channel?.isTextBased()) continue;
      const reviewerId = session.reviewedBy || session.discordId;
      const view = session.kind === "renewal"
        ? renewalCompletedTicketView(
          session,
          service.getStoredSubscription(session.discordId),
          reviewerId,
          config,
          session.status === "renewed",
          session.renewalMonths || 0,
        )
        : completedTicketView(session, session.status, reviewerId, config);
      const message = await channel.send(view).catch(() => null);
      if (!message) continue;
      await message.pin("VIP ticket close control").catch(() => {});
      session.closeControlMessageId = message.id;
      changed = true;
    }
    if (changed) await service.store.save();
  }

  client.once(Events.ClientReady, () => {
    reconcileVipRoles().catch(console.error);
    sendRenewalReminders().catch(console.error);
    expireInactiveDrafts().catch(console.error);
    ensureCompletedTicketControls().catch(console.error);
    setInterval(() => reconcileVipRoles().catch(console.error), config.discord.syncIntervalMs).unref();
    setInterval(() => sendRenewalReminders().catch(console.error), config.discord.reminderIntervalMs).unref();
    setInterval(() => expireInactiveDrafts().catch(console.error), 60 * 1000).unref();
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isChatInputCommand() && interaction.commandName === "vip") {
        if (!isStaff(interaction.member, config)) return interaction.reply({ content: "Staff access is required.", flags: MessageFlags.Ephemeral });
        const action = interaction.options.getSubcommand();
        if (action === "help") return interaction.reply(helpView(config));
        if (action === "panel") return interaction.reply(panelView(config));

        const user = interaction.options.getUser("member", true);
        const member = await interaction.guild.members.fetch(user.id);
        if (action === "grant") {
          const tier = interaction.options.getString("tier", true);
          const months = interaction.options.getInteger("months", true);
          const subscription = await service.grant(user.id, tier, months, interaction.user.id);
          await syncTierRole(member, tier, config);
          await interaction.reply({
            content: `Granted **${TIERS[tier].label}** to ${user}. Expires <t:${Math.floor(new Date(subscription.expiresAt).getTime() / 1000)}:F>.`,
            flags: MessageFlags.Ephemeral,
          });
          await postSubscriptionEvent(service.store.data.subscriptionEvents[subscription.lastEventId], subscription);
          return;
        }
        if (action === "renew") {
          const months = interaction.options.getInteger("months", true);
          const subscription = await service.renew(user.id, months, interaction.user.id);
          await syncTierRole(member, subscription.tier, config);
          await interaction.reply({
            content: `Renewed ${user}'s **${TIERS[subscription.tier].label}** for **${months} month${months === 1 ? "" : "s"}**. New expiration: <t:${Math.floor(new Date(subscription.expiresAt).getTime() / 1000)}:F>.`,
            flags: MessageFlags.Ephemeral,
          });
          await notifyRenewal(user.id, subscription, months);
          await postSubscriptionEvent(service.store.data.subscriptionEvents[subscription.lastEventId], subscription);
          return;
        }
        if (action === "upgrade") {
          const tier = interaction.options.getString("tier", true);
          const subscription = await service.upgrade(user.id, tier, interaction.user.id);
          await syncTierRole(member, tier, config);
          await interaction.reply({
            content: `Upgraded ${user} to **${TIERS[tier].label}**. Their expiration date is unchanged.`,
            flags: MessageFlags.Ephemeral,
          });
          await postSubscriptionEvent(service.store.data.subscriptionEvents[subscription.lastEventId], subscription);
          return;
        }
        if (action === "expire") {
          const subscription = await service.expire(user.id, interaction.user.id);
          await removeVipRoles(member, config, "VIP subscription manually expired");
          await interaction.reply({ content: `Expired ${user}'s VIP subscription and removed their VIP roles.`, flags: MessageFlags.Ephemeral });
          await postSubscriptionEvent(service.store.data.subscriptionEvents[subscription.lastEventId], subscription);
          return;
        }
        if (action === "revoke") {
          const event = await service.revoke(user.id, interaction.user.id);
          await removeVipRoles(member, config, "VIP membership revoked");
          await interaction.reply({ content: `Revoked VIP access from ${user}.`, flags: MessageFlags.Ephemeral });
          await postSubscriptionEvent(event, null);
          return;
        }
        const subscription = service.getStoredSubscription(user.id);
        const active = service.getSubscription(user.id);
        const roleGrace = !active && service.isRoleEntitled(subscription);
        return interaction.reply({
          content: subscription
            ? `${user}: **${TIERS[subscription.tier].label}**, ${active ? "active" : roleGrace ? "expired (role grace active)" : "expired"}, expires <t:${Math.floor(new Date(subscription.expiresAt).getTime() / 1000)}:F>, **x${(active ? TIERS[subscription.tier].itemMultiplier : 1).toFixed(2)} current item rewards**, ${Object.keys(subscription.assets || {}).length} approved asset(s).`
            : `${user} has no active VIP membership.`,
          flags: MessageFlags.Ephemeral,
        });
      }

      if (!interaction.isButton() || !interaction.customId.startsWith("vip:")) return;
      const [, action, assetType] = interaction.customId.split(":");

      if (action === "renew-request") {
        const subscription = service.getStoredSubscription(interaction.user.id);
        if (!subscription) return interaction.reply({ content: "No VIP subscription was found for your Discord account.", flags: MessageFlags.Ephemeral });
        const existing = service.getOpenRenewalSession(interaction.user.id);
        if (existing) return interaction.reply({ content: `You already have an open renewal request in <#${existing.channelId}>.`, flags: MessageFlags.Ephemeral });
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const guild = await client.guilds.fetch(config.discord.guildId);
        const categoryId = await getTicketCategoryId(guild, config);
        const channel = await guild.channels.create({
          name: `renew-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 90),
          type: ChannelType.GuildText,
          ...(categoryId ? { parent: categoryId } : {}),
          permissionOverwrites: [
            { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
            { id: config.discord.staffRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
            { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ReadMessageHistory] },
          ],
          reason: `VIP renewal request by ${interaction.user.tag}`,
        });
        const session = await service.createRenewalSession(channel.id, interaction.user.id);
        await channel.send(renewalTicketView(session, subscription, config));
        return interaction.editReply(`Your renewal ticket is ready: ${channel}`);
      }

      if (action === "request") {
        const check = service.canOpenSession(interaction.user.id);
        if (!check.ok) return interaction.reply({ content: check.reason, flags: MessageFlags.Ephemeral });
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const categoryId = await getTicketCategoryId(interaction.guild, config);
        const channel = await interaction.guild.channels.create({
          name: `vip-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 90),
          type: ChannelType.GuildText,
          ...(categoryId ? { parent: categoryId } : {}),
          permissionOverwrites: [
            { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
            { id: config.discord.staffRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
            { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ReadMessageHistory] },
          ],
          reason: `VIP asset request by ${interaction.user.tag}`,
        });
        const session = await service.createSession(channel.id, interaction.user.id, check.subscription.tier);
        await channel.send({ content: `<@${interaction.user.id}>`, ...workspaceView(session, config) });
        return interaction.editReply(`Your private workspace is ready: ${channel}`);
      }

      const session = service.getSessionByChannel(interaction.channelId);
      if (!session) return interaction.reply({ content: "This VIP session no longer exists.", flags: MessageFlags.Ephemeral });
      const ownsSession = session.discordId === interaction.user.id;
      const canCloseTicket = ownsSession || isStaff(interaction.member, config);

      if (action === "renew" && session.kind === "renewal") {
        if (!isStaff(interaction.member, config)) return interaction.reply({ content: "Staff access is required.", flags: MessageFlags.Ephemeral });
        const months = Number(assetType);
        if (![1, 3, 6].includes(months)) return interaction.reply({ content: "Invalid renewal period.", flags: MessageFlags.Ephemeral });
        const subscription = await service.renew(session.discordId, months, interaction.user.id);
        const member = await interaction.guild.members.fetch(session.discordId).catch(() => null);
        if (member) await syncTierRole(member, subscription.tier, config);
        session.status = "renewed";
        session.reviewedBy = interaction.user.id;
        session.reviewedAt = new Date().toISOString();
        session.renewalMonths = months;
        await interaction.update(renewalCompletedTicketView(session, subscription, interaction.user.id, config, true, months));
        await interaction.message.pin("VIP renewal close control").catch(() => {});
        session.closeControlMessageId = interaction.message.id;
        await service.store.save();
        await interaction.channel.permissionOverwrites.edit(session.discordId, { SendMessages: false });
        await interaction.channel.setName(`renewed-${interaction.channel.name}`.slice(0, 100));
        await notifyRenewal(session.discordId, subscription, months);
        await postSubscriptionEvent(service.store.data.subscriptionEvents[subscription.lastEventId], subscription);
        return;
      }

      if (action === "renew-deny" && session.kind === "renewal") {
        if (!isStaff(interaction.member, config)) return interaction.reply({ content: "Staff access is required.", flags: MessageFlags.Ephemeral });
        session.status = "renewal_denied";
        session.reviewedBy = interaction.user.id;
        session.reviewedAt = new Date().toISOString();
        const subscription = service.getStoredSubscription(session.discordId);
        await interaction.update(renewalCompletedTicketView(session, subscription, interaction.user.id, config, false));
        await interaction.message.pin("VIP renewal close control").catch(() => {});
        session.closeControlMessageId = interaction.message.id;
        await service.store.save();
        await interaction.channel.permissionOverwrites.edit(session.discordId, { SendMessages: false });
        await interaction.channel.setName(`denied-${interaction.channel.name}`.slice(0, 100));
        return;
      }

      if (action === "close") {
        if (!canCloseTicket) return interaction.reply({ content: "Only the requester or staff can close this ticket.", flags: MessageFlags.Ephemeral });
        if (!["approved", "denied", "cancelled", "expired", "renewed", "renewal_denied"].includes(session.status)) {
          return interaction.reply({ content: "This ticket must be completed before it can be closed.", flags: MessageFlags.Ephemeral });
        }
        return interaction.reply(deleteConfirmationView());
      }
      if (action === "delete-cancel") {
        if (!canCloseTicket) return interaction.reply({ content: "You cannot manage this ticket.", flags: MessageFlags.Ephemeral });
        return interaction.update({ content: "Ticket deletion cancelled.", components: [] });
      }
      if (action === "delete-confirm") {
        if (!canCloseTicket) return interaction.reply({ content: "You cannot manage this ticket.", flags: MessageFlags.Ephemeral });
        if (!["approved", "denied", "cancelled", "expired", "renewed", "renewal_denied"].includes(session.status)) {
          return interaction.reply({ content: "This ticket is not ready to close.", flags: MessageFlags.Ephemeral });
        }
        session.channelClosedAt = new Date().toISOString();
        session.channelClosedBy = interaction.user.id;
        await service.store.save();
        await interaction.update({ content: "Deleting this ticket channel...", components: [] });
        setTimeout(() => {
          interaction.channel.delete(`VIP ticket closed by ${interaction.user.tag}`).catch(console.error);
        }, 1500);
        return;
      }

      if (["upload", "remove", "submit", "cancel"].includes(action) && !ownsSession) {
        return interaction.reply({ content: "Only the request owner can edit this draft.", flags: MessageFlags.Ephemeral });
      }
      if (action === "upload") {
        await service.expectAsset(interaction.channelId, assetType);
        return interaction.reply({ content: `Now attach your **${ASSETS[assetType].label}** in this channel.`, flags: MessageFlags.Ephemeral });
      }
      if (action === "remove") {
        await service.removeAsset(interaction.channelId, assetType);
        await interaction.update(workspaceView(session, config));
        return;
      }
      if (action === "submit") {
        const submitted = await service.submit(interaction.channelId);
        await interaction.update(reviewView(submitted, config));
        await interaction.channel.send(`<@&${config.discord.staffRoleId}> A VIP asset request is ready for review.`);
        return;
      }
      if (action === "cancel") {
        session.status = "cancelled";
        await service.store.save();
        await interaction.update(completedTicketView(session, "cancelled", interaction.user.id, config));
        await interaction.message.pin("VIP ticket close control").catch(() => {});
        session.closeControlMessageId = interaction.message.id;
        await service.store.save();
        await interaction.channel.permissionOverwrites.edit(session.discordId, { SendMessages: false });
        return;
      }
      if (["approve", "deny"].includes(action)) {
        if (!isStaff(interaction.member, config)) return interaction.reply({ content: "Staff access is required.", flags: MessageFlags.Ephemeral });
        const result = action === "approve"
          ? await service.approve(interaction.channelId, interaction.user.id)
          : await service.deny(interaction.channelId, interaction.user.id);
        await interaction.update(completedTicketView(result, result.status, interaction.user.id, config));
        await interaction.message.pin("VIP ticket close control").catch(() => {});
        result.closeControlMessageId = interaction.message.id;
        await service.store.save();
        const resultsChannel = await client.channels.fetch(config.discord.resultsChannelId).catch(() => null);
        if (resultsChannel?.isTextBased()) {
          await resultsChannel.send(resultView(result, result.status, interaction.user.id, config)).catch((error) => {
            console.error("Could not post VIP result log:", error);
          });
        } else {
          console.error(`VIP results channel ${config.discord.resultsChannelId} was not found or is not text-based.`);
        }
        await interaction.channel.permissionOverwrites.edit(result.discordId, { SendMessages: false });
        await interaction.channel.setName(`${action === "approve" ? "approved" : "denied"}-${interaction.channel.name}`.slice(0, 100));
      }
    } catch (error) {
      console.error(error);
      const response = { content: `Could not complete that action: ${error.message}`, flags: MessageFlags.Ephemeral };
      if (interaction.deferred || interaction.replied) await interaction.followUp(response).catch(() => {});
      else await interaction.reply(response).catch(() => {});
    }
  });

  client.on("messageCreate", async (message) => {
    if (message.author.bot || !message.guild || !message.attachments.size) return;
    const session = service.getSessionByChannel(message.channelId);
    if (!session || session.discordId !== message.author.id || session.status !== "draft") return;
    try {
      const saved = await service.saveAttachment(session, message.attachments.first());
      await message.reply(`Saved **${ASSETS[saved.assetType].label}**. Use the buttons above to upload another asset or submit.`);
      const workspaceMessage = (await message.channel.messages.fetch({ limit: 100 })).find(
        (candidate) => candidate.author.id === client.user.id && candidate.components.length,
      );
      if (workspaceMessage) await workspaceMessage.edit(workspaceView(session, config));
    } catch (error) {
      await message.reply(`Upload rejected: ${error.message}`);
    }
  });
}

module.exports = { command, installVipFeature };
