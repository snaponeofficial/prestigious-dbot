const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
} = require("discord.js");
const { TIERS, ASSETS } = require("./tiers");

function brandedEmbed(config, color = config.brand.color) {
  const icon = config.brand.iconUrl;
  return new EmbedBuilder()
    .setColor(color)
    .setAuthor({ name: config.brand.serverName, ...(icon ? { iconURL: icon } : {}) });
}

function footer(config, suffix) {
  return { text: suffix ? `${config.brand.footer}  •  ${suffix}` : config.brand.footer };
}

function panelView(config) {
  const embed = brandedEmbed(config)
    .setTitle("VIP Asset Update")
    .setDescription(
      `Manage your custom VIP media for **${config.brand.serverName}**. Your available uploads are based on your active subscription tier.`,
    )
    .addFields(
      {
        name: "Subscription tiers",
        value: [
          "`BRONZE`  Welcome GIF Banner",
          "`GOLD`  Welcome GIF Banner + Welcome Audio\n✧ 90-Second Respawn Time",
          "`PLATINUM`  Welcome and Deathcam media\n✧ 50-Second Respawn Time",
        ].join("\n"),
      },
      {
        name: "How it works",
        value: [
          "**1.** Select **Request Update** below.",
          "**2.** Upload your files in the private workspace.",
          "**3.** Submit the application for staff review.",
          "**4.** Approved Welcome assets update in-game automatically.",
        ].join("\n"),
      },
      {
        name: "Upload requirements",
        value: [
          "Banner: GIF, PNG, or JPG - maximum **12 MB**",
          "Audio: MP3 - maximum **5 MB**; playback follows the welcome card duration",
          "One open request at a time - **4 hour** approval cooldown",
        ].join("\n"),
      },
    )
    .setFooter(footer(config, "VIP Asset Management"))
    .setTimestamp();

  if (config.brand.iconUrl) embed.setThumbnail(config.brand.iconUrl);

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("vip:request")
          .setLabel("Request Update")
          .setEmoji("📨")
          .setStyle(ButtonStyle.Primary),
      ),
    ],
  };
}

function helpView(config) {
  const embed = brandedEmbed(config)
    .setTitle("VIP Staff Command Guide")
    .setDescription("Staff-only reference for managing VIP subscriptions, assets, renewals, and tickets.")
    .addFields(
      {
        name: "Membership commands",
        value: [
          "`/vip grant` - Create a new or restart an expired subscription.",
          "`/vip renew` - Add months while keeping the current tier and assets.",
          "`/vip upgrade` - Move an active member to a higher tier without changing expiry.",
          "`/vip expire` - End access immediately and remove VIP roles.",
          "`/vip revoke` - Permanently remove the subscription record and roles.",
          "`/vip status` - Check tier, expiry, grace status, and approved asset count.",
        ].join("\n"),
      },
      {
        name: "Asset and ticket commands",
        value: [
          "`/vip panel` - Post the member-facing VIP asset update panel.",
          "`/vip help` - Show this staff command guide.",
          "**Approve / Deny** - Review submitted assets inside a private ticket.",
          "**Close Ticket** - Permanently delete a completed ticket after confirmation.",
        ].join("\n"),
      },
      {
        name: "Announcements",
        value: "`/say` - Post a staff announcement as a normal message or branded embed in a selected channel.",
      },
      {
        name: "Recommended usage",
        value: [
          "New customer -> `/vip grant`",
          "Same tier payment -> `/vip renew`",
          "Higher tier purchase -> `/vip upgrade`, then `/vip renew` if months were also purchased",
          "Temporary end of access -> `/vip expire`",
          "Permanent removal -> `/vip revoke`",
        ].join("\n"),
      },
      {
        name: "Automatic behavior",
        value: [
          "Roles synchronize automatically on the configured interval.",
          "Renewal reminders are sent 7 days, 3 days, and 1 day before expiry.",
          "Natural expiry disables in-game assets immediately; role grace follows server configuration.",
          "Renewal preserves approved assets and restores the correct role.",
          "All subscription actions are recorded in the results channel and MySQL audit history.",
        ].join("\n"),
      },
    )
    .setFooter(footer(config, "Staff only"))
    .setTimestamp();

  if (config.brand.iconUrl) embed.setThumbnail(config.brand.iconUrl);
  return { embeds: [embed], flags: MessageFlags.Ephemeral };
}

function workspaceView(session, config) {
  const permitted = TIERS[session.tier].assets;
  const lines = permitted.map((key) => {
    const asset = session.assets[key];
    return `${asset ? "✅" : "⬜"} **${ASSETS[key].label}**${asset ? ` - ${asset.originalName}` : ""}`;
  });
  const embed = brandedEmbed(config)
    .setTitle("VIP Upload Workspace")
    .setDescription(
      `**Application:** \`${session.applicationId}\`\n**Subscription:** ${TIERS[session.tier].label}\n\n${lines.join("\n")}\n\nSelect an upload button, then attach the requested file in this channel.`,
    )
    .setFooter(footer(config, "Draft expires after one hour of inactivity"));

  const uploadRows = [];
  for (let index = 0; index < permitted.length; index += 2) {
    const row = new ActionRowBuilder();
    for (const key of permitted.slice(index, index + 2)) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`vip:upload:${key}`)
          .setLabel(`Upload ${ASSETS[key].label}`)
          .setStyle(ButtonStyle.Secondary),
      );
      if (session.assets[key]) {
        row.addComponents(
          new ButtonBuilder()
            .setCustomId(`vip:remove:${key}`)
            .setLabel(`Remove ${ASSETS[key].label}`)
            .setStyle(ButtonStyle.Danger),
        );
      }
    }
    uploadRows.push(row);
  }
  uploadRows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("vip:submit")
        .setLabel("Submit for Approval")
        .setEmoji("✅")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("vip:cancel")
        .setLabel("Cancel Request")
        .setStyle(ButtonStyle.Danger),
    ),
  );
  return { embeds: [embed], components: uploadRows.slice(0, 5) };
}

function reviewView(session, config) {
  const assets = Object.entries(session.assets).map(
    ([key, asset]) => `- **${ASSETS[key].label}:** [${asset.originalName}](${asset.url})`,
  );
  return {
    embeds: [
      brandedEmbed(config, 0xf2c94c)
        .setTitle("VIP Application Awaiting Review")
        .setDescription(
          `**Application:** \`${session.applicationId}\`\n**Requester:** <@${session.discordId}>\n**Subscription:** ${TIERS[session.tier].label}`,
        )
        .addFields({ name: "Submitted assets", value: assets.join("\n") })
        .setFooter(footer(config, "Staff review required"))
        .setTimestamp(),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("vip:approve").setLabel("Approve").setEmoji("✅").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("vip:deny").setLabel("Deny").setEmoji("✖️").setStyle(ButtonStyle.Danger),
      ),
    ],
  };
}

function applicationEmbed(session, status, reviewerId, config, includePreview) {
  const approved = status === "approved";
  const statusLabel = approved ? "Approved" : status === "denied" ? "Denied" : "Cancelled";
  const changes = Object.entries(session.assets).map(
    ([key, asset]) => `**${ASSETS[key].label}:** Uploaded - [${asset.originalName}](${asset.url})`,
  );
  const banner = session.assets.welcomeBanner || session.assets.deathcamBanner;

  const embed = brandedEmbed(config, approved ? 0x57f287 : 0xed4245)
    .setTitle("VIP Update Application")
    .setDescription(
      approved
        ? "This VIP asset update was approved and applied to the player subscription."
        : `This VIP asset update was **${statusLabel.toLowerCase()}** and was not applied to the player subscription.`,
    )
    .addFields(
      {
        name: "Application details",
        value: [
          `**Application ID:** \`${session.applicationId}\``,
          `**Requester:** <@${session.discordId}>`,
          `**Subscription:** ${TIERS[session.tier].label}`,
          `**Discord ID:** \`${session.discordId}\``,
          `**Reviewer:** <@${reviewerId}>`,
          `**Status:** ${statusLabel}`,
        ].join("\n"),
      },
      {
        name: "Requested changes",
        value: changes.join("\n") || "No assets were included.",
      },
    )
    .setFooter(footer(config, `Application ${session.applicationId}`))
    .setTimestamp();

  if (includePreview && banner?.url) embed.setImage(banner.url);
  if (config.brand.iconUrl) embed.setThumbnail(config.brand.iconUrl);
  return embed;
}

function resultView(session, status, reviewerId, config) {
  return { embeds: [applicationEmbed(session, status, reviewerId, config, true)] };
}

function completedTicketView(session, status, reviewerId, config) {
  return {
    content: `<@${session.discordId}> Your VIP application is complete. Use **Close Ticket** when you no longer need this channel.`,
    embeds: [applicationEmbed(session, status, reviewerId, config, false)],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("vip:close")
          .setLabel("Close Ticket")
          .setEmoji("🔒")
          .setStyle(ButtonStyle.Secondary),
      ),
    ],
  };
}

function deleteConfirmationView() {
  return {
    content: "This permanently deletes the ticket channel. Approved media remains active. Continue?",
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("vip:delete-confirm")
          .setLabel("Delete Channel")
          .setEmoji("🗑️")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("vip:delete-cancel")
          .setLabel("Keep Channel")
          .setStyle(ButtonStyle.Secondary),
      ),
    ],
    flags: MessageFlags.Ephemeral,
  };
}

function renewalReminderView(subscription, config, daysRemaining) {
  const expiresUnix = Math.floor(new Date(subscription.expiresAt).getTime() / 1000);
  return {
    embeds: [
      brandedEmbed(config, 0xf2c94c)
        .setTitle("VIP Subscription Renewal Reminder")
        .setDescription(
          `Your **${TIERS[subscription.tier].label}** subscription expires <t:${expiresUnix}:R> (<t:${expiresUnix}:F>).\n\nYour approved media will be preserved. Renew to keep your Discord role and in-game VIP access active.`,
        )
        .setFooter(footer(config, `${daysRemaining}-day renewal reminder`)),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("vip:renew-request")
          .setLabel("Request Renewal")
          .setEmoji("🔄")
          .setStyle(ButtonStyle.Primary),
      ),
    ],
  };
}

function renewalTicketView(session, subscription, config) {
  const expiresUnix = Math.floor(new Date(subscription.expiresAt).getTime() / 1000);
  return {
    content: `<@${session.discordId}> <@&${config.discord.staffRoleId}>`,
    embeds: [
      brandedEmbed(config, 0xf2c94c)
        .setTitle("VIP Renewal Request")
        .setDescription(
          `**Application:** \`${session.applicationId}\`\n**Member:** <@${session.discordId}>\n**Current tier:** ${TIERS[subscription.tier].label}\n**Current expiration:** <t:${expiresUnix}:F>\n\nAfter confirming payment, staff can select the purchased renewal period below.`,
        )
        .setFooter(footer(config, "Staff confirmation required"))
        .setTimestamp(),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("vip:renew:1").setLabel("Renew 1 Month").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("vip:renew:3").setLabel("Renew 3 Months").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("vip:renew:6").setLabel("Renew 6 Months").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("vip:renew-deny").setLabel("Deny").setStyle(ButtonStyle.Danger),
      ),
    ],
  };
}

function subscriptionEventView(event, subscription, config) {
  const labels = {
    grant: "Subscription Granted",
    renew: "Subscription Renewed",
    upgrade: "Subscription Upgraded",
    expire: "Subscription Expired",
    revoke: "Subscription Revoked",
  };
  const activeTier = subscription?.tier || event.tierTo || event.tierFrom;
  const expiry = event.newExpiresAt
    ? `<t:${Math.floor(new Date(event.newExpiresAt).getTime() / 1000)}:F>`
    : "No active expiration";
  return {
    embeds: [
      brandedEmbed(config, event.type === "revoke" || event.type === "expire" ? 0xed4245 : 0x57f287)
        .setTitle(labels[event.type] || "VIP Subscription Updated")
        .setDescription(
          [
            `**Member:** <@${event.discordId}>`,
            `**Action:** ${event.type.toUpperCase()}`,
            `**Tier:** ${activeTier ? TIERS[activeTier].label : "None"}`,
            event.tierFrom && event.tierTo && event.tierFrom !== event.tierTo
              ? `**Tier change:** ${TIERS[event.tierFrom].label} → ${TIERS[event.tierTo].label}`
              : null,
            `**Expiration:** ${expiry}`,
            `**Staff:** <@${event.actorId}>`,
            `**Event ID:** \`${event.eventId}\``,
          ].filter(Boolean).join("\n"),
        )
        .setFooter(footer(config, "VIP Subscription Audit"))
        .setTimestamp(new Date(event.createdAt)),
    ],
  };
}

function renewalConfirmationView(subscription, months, config) {
  const expiresUnix = Math.floor(new Date(subscription.expiresAt).getTime() / 1000);
  return {
    embeds: [
      brandedEmbed(config, 0x57f287)
        .setTitle("VIP Subscription Renewed")
        .setDescription(
          `Your **${TIERS[subscription.tier].label}** subscription was renewed for **${months} month${months === 1 ? "" : "s"}**.\n\nNew expiration: <t:${expiresUnix}:F>`,
        )
        .setFooter(footer(config, "Thank you for renewing"))
        .setTimestamp(),
    ],
  };
}

function renewalCompletedTicketView(session, subscription, staffId, config, approved, months = 0) {
  const expiresUnix = subscription ? Math.floor(new Date(subscription.expiresAt).getTime() / 1000) : null;
  const tier = subscription?.tier || session.tier;
  return {
    content: `<@${session.discordId}> Your renewal request was **${approved ? "approved" : "denied"}** by <@${staffId}>.`,
    embeds: [
      brandedEmbed(config, approved ? 0x57f287 : 0xed4245)
        .setTitle(approved ? "VIP Renewal Completed" : "VIP Renewal Denied")
        .setDescription(
          approved
            ? `**Subscription:** ${TIERS[tier].label}\n**Renewal period:** ${months} month${months === 1 ? "" : "s"}\n**New expiration:** ${expiresUnix ? `<t:${expiresUnix}:F>` : "Subscription record unavailable"}`
            : "No subscription changes were applied.",
        )
        .setFooter(footer(config, `Application ${session.applicationId}`))
        .setTimestamp(),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("vip:close").setLabel("Close Ticket").setEmoji("🔒").setStyle(ButtonStyle.Secondary),
      ),
    ],
  };
}

module.exports = {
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
};
