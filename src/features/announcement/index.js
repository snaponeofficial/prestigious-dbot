const {
  ChannelType,
  EmbedBuilder,
  Events,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} = require("discord.js");

const COLOR_NAMES = {
  bronze: 0xcd7f32,
  gold: 0xffc107,
  platinum: 0xe5e4e2,
};

const command = new SlashCommandBuilder()
  .setName("say")
  .setDescription("Post a staff announcement as text or an embed")
  .addStringOption((option) =>
    option
      .setName("style")
      .setDescription("Announcement appearance")
      .setRequired(true)
      .addChoices(
        { name: "Plain message", value: "plain" },
        { name: "Embed", value: "embed" },
      ),
  )
  .addStringOption((option) =>
    option.setName("message").setDescription("Announcement content").setMaxLength(4000).setRequired(true),
  )
  .addChannelOption((option) =>
    option
      .setName("channel")
      .setDescription("Destination; defaults to the current channel")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
  )
  .addStringOption((option) =>
    option.setName("title").setDescription("Embed title").setMaxLength(256),
  )
  .addStringOption((option) =>
    option.setName("color").setDescription("Embed color: bronze, gold, platinum, or a hex value"),
  )
  .addStringOption((option) =>
    option.setName("image_url").setDescription("Optional HTTPS image or GIF URL for an embed"),
  )
  .addAttachmentOption((option) =>
    option.setName("image").setDescription("Optional uploaded image or GIF"),
  )
  .addStringOption((option) =>
    option.setName("footer").setDescription("Optional embed footer").setMaxLength(2048),
  )
  .addBooleanOption((option) =>
    option.setName("allow_mentions").setDescription("Allow @user, @role, and @everyone mentions"),
  );

function isStaff(member, config) {
  return member.permissions.has(PermissionFlagsBits.ManageMessages)
    || member.permissions.has(PermissionFlagsBits.Administrator)
    || member.roles.cache.has(config.discord.staffRoleId);
}

function parseColor(value, fallback) {
  if (!value) return fallback;
  const normalized = value.trim().toLowerCase();
  if (COLOR_NAMES[normalized]) return COLOR_NAMES[normalized];
  if (!/^#?[0-9a-f]{6}$/i.test(normalized)) {
    throw new Error("Color must be bronze, gold, platinum, or a six-digit hex value such as #9B22D3.");
  }
  return Number.parseInt(normalized.replace("#", ""), 16);
}

function validImageUrl(value) {
  if (!value) return null;
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("The image URL must be a complete HTTPS URL.");
  }
  if (parsed.protocol !== "https:") throw new Error("The image URL must use HTTPS.");
  return parsed.toString();
}

function buildAnnouncementPayload(options, config) {
  const allowedMentions = options.allowMentions
    ? { parse: ["users", "roles", "everyone"] }
    : { parse: [] };

  if (options.style === "plain") {
    const imageUrl = validImageUrl(options.imageUrl);
    const content = imageUrl ? `${options.message}\n${imageUrl}` : options.message;
    if (content.length > 2000) throw new Error("Plain announcements cannot exceed 2,000 characters including an image URL. Use the embed style for longer text.");
    return {
      content,
      allowedMentions,
      ...(options.attachment ? { files: [{ attachment: options.attachment.url, name: options.attachment.name }] } : {}),
    };
  }

  if (options.attachment?.contentType && !options.attachment.contentType.startsWith("image/")) {
    throw new Error("The embed attachment must be an image or GIF.");
  }
  const image = options.attachment?.url || validImageUrl(options.imageUrl);
  const embed = new EmbedBuilder()
    .setColor(parseColor(options.color, config.brand.color))
    .setTitle(options.title || "Announcement")
    .setDescription(options.message)
    .setFooter({ text: options.footer || `${config.brand.serverName} • Announcement` })
    .setTimestamp();
  if (image) embed.setImage(image);
  if (config.brand.iconUrl) embed.setThumbnail(config.brand.iconUrl);
  return { embeds: [embed], allowedMentions };
}

function installAnnouncementFeature(client, config) {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand() || interaction.commandName !== "say") return;

    try {
      if (!isStaff(interaction.member, config)) {
        return interaction.reply({ content: "Staff access is required.", flags: MessageFlags.Ephemeral });
      }

      const channel = interaction.options.getChannel("channel") || interaction.channel;
      if (!channel || ![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type) || typeof channel.send !== "function") {
        return interaction.reply({ content: "Choose a text or announcement channel.", flags: MessageFlags.Ephemeral });
      }

      const payload = buildAnnouncementPayload({
        style: interaction.options.getString("style", true),
        message: interaction.options.getString("message", true),
        title: interaction.options.getString("title"),
        color: interaction.options.getString("color"),
        imageUrl: interaction.options.getString("image_url"),
        attachment: interaction.options.getAttachment("image"),
        footer: interaction.options.getString("footer"),
        allowMentions: interaction.options.getBoolean("allow_mentions") === true,
      }, config);

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const announcement = await channel.send(payload);
      await interaction.editReply(`Announcement posted in ${channel}: ${announcement.url}`);
    } catch (error) {
      const message = error?.message || "The announcement could not be posted.";
      if (interaction.deferred || interaction.replied) await interaction.editReply({ content: message }).catch(() => {});
      else await interaction.reply({ content: message, flags: MessageFlags.Ephemeral }).catch(() => {});
    }
  });
}

module.exports = { command, installAnnouncementFeature, buildAnnouncementPayload, parseColor };
