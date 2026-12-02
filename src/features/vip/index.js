const {
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
} = require("discord.js");
const { TIERS, ASSETS } = require("./tiers");
const {
  panelView,
  workspaceView,
  reviewView,
  resultView,
  completedTicketView,
  deleteConfirmationView,
} = require("./views");

const command = new SlashCommandBuilder()
  .setName("vip")
  .setDescription("Manage VIP memberships and assets")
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

async function syncTierRole(member, tier, config) {
  const allRoles = Object.values(config.discord.roleIds);
  const remove = allRoles.filter((roleId) => roleId !== config.discord.roleIds[tier] && member.roles.cache.has(roleId));
  if (remove.length) await member.roles.remove(remove, "VIP tier changed");
  const expectedRole = config.discord.roleIds[tier];
  if (expectedRole && !member.roles.cache.has(expectedRole)) {
    await member.roles.add(expectedRole, "VIP membership synchronized");
  }
}

function installVipFeature(client, service, config) {
  async function reconcileVipRoles() {
    const guild = await client.guilds.fetch(config.discord.guildId);
    for (const subscription of Object.values(service.store.data.subscriptions)) {
      const member = guild.members.cache.get(subscription.discordId)
        || await guild.members.fetch(subscription.discordId).catch(() => null);
      if (!member) continue;
      if (new Date(subscription.expiresAt) > new Date()) {
        await syncTierRole(member, subscription.tier, config).catch(console.error);
      } else {
        const vipRoles = Object.values(config.discord.roleIds).filter((id) => member.roles.cache.has(id));
        if (vipRoles.length) await member.roles.remove(vipRoles, "VIP membership expired").catch(console.error);
      }
    }
  }

  async function expireInactiveDrafts() {
    let changed = false;
    for (const session of Object.values(service.store.data.sessions)) {
      if (session.status !== "draft" || new Date(session.expiresAt) > new Date()) continue;
      session.status = "expired";
      changed = true;
      const channel = await client.channels.fetch(session.channelId).catch(() => null);
      if (!channel?.isTextBased()) continue;
      await channel.send(`<@${session.discordId}> This VIP draft expired after one hour of inactivity.`).catch(() => {});
      await channel.permissionOverwrites?.edit(session.discordId, { SendMessages: false }).catch(() => {});
      await channel.setName(`expired-${channel.name}`.slice(0, 100)).catch(() => {});
    }
    if (changed) await service.store.save();
  }

  async function ensureCompletedTicketControls() {
    let changed = false;
    for (const session of Object.values(service.store.data.sessions)) {
      if (!["approved", "denied", "cancelled"].includes(session.status) || session.closeControlMessageId) continue;
      const channel = await client.channels.fetch(session.channelId).catch(() => null);
      if (!channel?.isTextBased()) continue;
      const reviewerId = session.reviewedBy || session.discordId;
      const message = await channel
        .send(completedTicketView(session, session.status, reviewerId, config))
        .catch(() => null);
      if (!message) continue;
      await message.pin("VIP ticket close control").catch(() => {});
      session.closeControlMessageId = message.id;
      changed = true;
    }
    if (changed) await service.store.save();
  }

  client.once("ready", () => {
    reconcileVipRoles().catch(console.error);
    expireInactiveDrafts().catch(console.error);
    ensureCompletedTicketControls().catch(console.error);
    setInterval(() => reconcileVipRoles().catch(console.error), config.discord.syncIntervalMs).unref();
    setInterval(() => expireInactiveDrafts().catch(console.error), 60 * 1000).unref();
  });

  client.on("interactionCreate", async (interaction) => {
    try {
      if (interaction.isChatInputCommand() && interaction.commandName === "vip") {
        if (!isStaff(interaction.member, config)) return interaction.reply({ content: "Staff access is required.", ephemeral: true });
        const action = interaction.options.getSubcommand();
        if (action === "panel") return interaction.reply(panelView(config));

        const user = interaction.options.getUser("member", true);
        const member = await interaction.guild.members.fetch(user.id);
        if (action === "grant") {
          const tier = interaction.options.getString("tier", true);
          const months = interaction.options.getInteger("months", true);
          const subscription = await service.grant(user.id, tier, months, interaction.user.id);
          await syncTierRole(member, tier, config);
          return interaction.reply({
            content: `Granted **${TIERS[tier].label}** to ${user}. Expires <t:${Math.floor(new Date(subscription.expiresAt).getTime() / 1000)}:F>.`,
            ephemeral: true,
          });
        }
        if (action === "revoke") {
          await service.revoke(user.id);
          const roles = Object.values(config.discord.roleIds).filter((id) => member.roles.cache.has(id));
          if (roles.length) await member.roles.remove(roles, "VIP membership revoked");
          return interaction.reply({ content: `Revoked VIP access from ${user}.`, ephemeral: true });
        }
        const subscription = service.getSubscription(user.id);
        return interaction.reply({
          content: subscription
            ? `${user}: **${TIERS[subscription.tier].label}**, expires <t:${Math.floor(new Date(subscription.expiresAt).getTime() / 1000)}:F>, ${Object.keys(subscription.assets).length} approved asset(s).`
            : `${user} has no active VIP membership.`,
          ephemeral: true,
        });
      }

      if (!interaction.isButton() || !interaction.customId.startsWith("vip:")) return;
      const [, action, assetType] = interaction.customId.split(":");

      if (action === "request") {
        const check = service.canOpenSession(interaction.user.id);
        if (!check.ok) return interaction.reply({ content: check.reason, ephemeral: true });
        await interaction.deferReply({ ephemeral: true });
        const channel = await interaction.guild.channels.create({
          name: `vip-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 90),
          type: ChannelType.GuildText,
          ...(config.discord.categoryId ? { parent: config.discord.categoryId } : {}),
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
      if (!session) return interaction.reply({ content: "This VIP session no longer exists.", ephemeral: true });
      const ownsSession = session.discordId === interaction.user.id;
      const canCloseTicket = ownsSession || isStaff(interaction.member, config);

      if (action === "close") {
        if (!canCloseTicket) return interaction.reply({ content: "Only the requester or staff can close this ticket.", ephemeral: true });
        if (!["approved", "denied", "cancelled", "expired"].includes(session.status)) {
          return interaction.reply({ content: "This ticket must be completed before it can be closed.", ephemeral: true });
        }
        return interaction.reply(deleteConfirmationView());
      }
      if (action === "delete-cancel") {
        if (!canCloseTicket) return interaction.reply({ content: "You cannot manage this ticket.", ephemeral: true });
        return interaction.update({ content: "Ticket deletion cancelled.", components: [] });
      }
      if (action === "delete-confirm") {
        if (!canCloseTicket) return interaction.reply({ content: "You cannot manage this ticket.", ephemeral: true });
        if (!["approved", "denied", "cancelled", "expired"].includes(session.status)) {
          return interaction.reply({ content: "This ticket is not ready to close.", ephemeral: true });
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
        return interaction.reply({ content: "Only the request owner can edit this draft.", ephemeral: true });
      }
      if (action === "upload") {
        await service.expectAsset(interaction.channelId, assetType);
        return interaction.reply({ content: `Now attach your **${ASSETS[assetType].label}** in this channel.`, ephemeral: true });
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
        if (!isStaff(interaction.member, config)) return interaction.reply({ content: "Staff access is required.", ephemeral: true });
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
      const response = { content: `Could not complete that action: ${error.message}`, ephemeral: true };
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
