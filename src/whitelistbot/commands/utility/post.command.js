import { SlashCommandBuilder, EmbedBuilder, ChannelType } from 'discord.js';
import { safeReply } from '../../utils/respond.js';
import { withEmbedDefaults } from '../../utils/embeds.js';
import { assertStaff } from '../../modules/whitelist/utils/permissions.js';

export default {
  data: new SlashCommandBuilder()
    .setName('post')
    .setDescription('Post announcements or rules.')
    .addSubcommand((sub) =>
      sub
        .setName('embed')
        .setDescription('Post an embed announcement.')
        .addStringOption((opt) =>
          opt.setName('body').setDescription('Embed description/body').setRequired(true).setMaxLength(4000)
        )
        .addStringOption((opt) =>
          opt
            .setName('fields_json')
            .setDescription('Optional JSON array of fields: [{name,value,inline}]')
            .setRequired(false)
        )
        .addStringOption((opt) =>
          opt.setName('title').setDescription('Embed title').setRequired(false).setMaxLength(256)
        )
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Target channel (defaults to current)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('text')
        .setDescription('Post plain text.')
        .addStringOption((opt) =>
          opt.setName('body').setDescription('Text to send').setRequired(true).setMaxLength(4000)
        )
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Target channel (defaults to current)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        )
    ),

  async execute({ interaction }) {
    assertStaff(interaction.member);
    const sub = interaction.options.getSubcommand();
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;

    if (!channel?.isTextBased() || channel.isThread()) {
      return safeReply(interaction, { content: 'Select a text channel.', ephemeral: true });
    }

    if (sub === 'embed') {
      const title = interaction.options.getString('title');
      const body = interaction.options.getString('body', true);
       const fieldsJson = interaction.options.getString('fields_json');
      const embed = withEmbedDefaults(new EmbedBuilder());
      if (title) embed.setTitle(title);
      embed.setDescription(body);
      if (fieldsJson) {
        try {
          const parsed = JSON.parse(fieldsJson);
          if (Array.isArray(parsed)) {
            embed.addFields(
              parsed
                .filter((f) => f?.name && f?.value)
                .map((f) => ({
                  name: String(f.name),
                  value: String(f.value),
                  inline: Boolean(f.inline)
                }))
            );
          }
        } catch {
          return safeReply(interaction, { content: 'Invalid fields_json; must be valid JSON array.', ephemeral: true });
        }
      }
      await channel.send({ embeds: [embed] });
      return safeReply(interaction, { content: `Embed posted to ${channel}.`, ephemeral: true });
    }

    if (sub === 'text') {
      const body = interaction.options.getString('body', true);
      await channel.send({ content: body });
      return safeReply(interaction, { content: `Message posted to ${channel}.`, ephemeral: true });
    }
  }
};
