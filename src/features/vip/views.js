const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");
const { TIERS, ASSETS } = require("./tiers");

function panelView(config) {
  const icon = config.brand.iconUrl;
  const embed = new EmbedBuilder()
    .setColor(config.brand.color)
    .setAuthor({ name: config.brand.serverName, ...(icon ? { iconURL: icon } : {}) })
    .setTitle("VIP Asset Update")
    .setDescription(
      `Manage your VIP assets for **${config.brand.serverName}**. Update welcome and death-cam media based on your active subscription tier.`,
    )
    .addFields(
      {
        name: "Subscription tiers",
        value: "• **Bronze** — Welcome Banner\n• **Gold** — Welcome Banner + Welcome Music\n• **Platinum** — All four assets",
      },
      {
        name: "How it works",
        value: [
          "1. Click **Request Update** — your Discord must be linked to an active VIP subscription.",
          "2. A private channel opens with your upload workspace.",
          "3. Preview, replace, or remove uploads, then submit for staff approval.",
          "4. Once approved, your in-game VIP assets update automatically.",
        ].join("\n"),
      },
      {
        name: "Rules",
        value: [
          "• Updates are limited to once every **4 hours** after approval.",
          "• Draft sessions expire after **1 hour** without action.",
          "• Only one pending request or draft session is allowed at a time.",
          "• GIF, PNG, or JPG banners: max **12 MB**.",
          "• MP3 audio: **5 seconds or shorter**, max **5 MB**.",
        ].join("\n"),
      },
    )
    .setFooter({ text: "Use the button below to open a private workspace." })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("vip:request").setLabel("Request Update").setStyle(ButtonStyle.Primary),
  );
  return { embeds: [embed], components: [row] };
}

function workspaceView(session) {
  const permitted = TIERS[session.tier].assets;
  const lines = permitted.map((key) => {
    const asset = session.assets[key];
    return `${asset ? "✅" : "⬜"} **${ASSETS[key].label}**${asset ? ` — ${asset.originalName}` : ""}`;
  });
  const embed = new EmbedBuilder()
    .setColor(0x9b22d3)
    .setTitle(`${TIERS[session.tier].label} Upload Workspace`)
    .setDescription(
      `${lines.join("\n")}\n\nClick an asset button, then send the file as an attachment in this channel. A new upload replaces the draft copy.`,
    )
    .setFooter({ text: "Draft expires after one hour." });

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
      new ButtonBuilder().setCustomId("vip:submit").setLabel("Submit for Approval").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("vip:cancel").setLabel("Cancel Request").setStyle(ButtonStyle.Danger),
    ),
  );
  return { embeds: [embed], components: uploadRows.slice(0, 5) };
}

function reviewView(session) {
  const assets = Object.entries(session.assets).map(
    ([key, asset]) => `• **${ASSETS[key].label}:** [open file](${asset.url})`,
  );
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(0xf2c94c)
        .setTitle("VIP Update Awaiting Review")
        .setDescription(`<@${session.discordId}> submitted:\n${assets.join("\n")}`)
        .setTimestamp(),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("vip:approve").setLabel("Approve").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("vip:deny").setLabel("Deny").setStyle(ButtonStyle.Danger),
      ),
    ],
  };
}

function resultView(session, status, reviewerId, config) {
  const approved = status === "approved";
  const changes = Object.entries(session.assets).map(
    ([key, asset]) => `**${ASSETS[key].label}:** Uploaded — [${asset.originalName}](${asset.url})`,
  );
  const banner = session.assets.welcomeBanner || session.assets.deathcamBanner;
  const icon = config.brand.iconUrl;
  const embed = new EmbedBuilder()
    .setColor(approved ? 0x57f287 : 0xed4245)
    .setAuthor({ name: config.brand.serverName, ...(icon ? { iconURL: icon } : {}) })
    .setTitle("VIP Update Application")
    .setDescription(
      approved
        ? "This VIP asset update was approved and applied to the player subscription metadata."
        : "This VIP asset update was denied and was not applied to the player subscription metadata.",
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
          `**Status:** ${approved ? "Approved" : "Denied"}`,
        ].join("\n"),
      },
      {
        name: "Requested changes",
        value: changes.join("\n") || "No assets were included.",
      },
    )
    .setFooter({ text: `Application ${session.applicationId}` })
    .setTimestamp();

  if (banner?.url) embed.setImage(banner.url);
  return { embeds: [embed] };
}

module.exports = { panelView, workspaceView, reviewView, resultView };
