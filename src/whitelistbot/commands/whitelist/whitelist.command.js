import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { ValidationError } from '../../utils/errors.js';

export default {
  data: new SlashCommandBuilder()
    .setName('whitelist')
    .setDescription('Submit a whitelist application (voucher required).')
    .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages)
    .addStringOption((option) =>
      option
        .setName('in_game_name')
        .setDescription('Your in-game name')
        .setRequired(true)
        .setMaxLength(32)
    )
    .addStringOption((option) =>
      option
        .setName('voucher')
        .setDescription('Voucher mention or ID (you can provide multiple, separated by space/comma)')
        .setRequired(true)
        .setMaxLength(400)
    )
    .addStringOption((option) =>
      option
        .setName('extra_info')
        .setDescription('Anything else staff should know')
        .setRequired(false)
        .setMaxLength(1000)
    ),
  async execute({ client, interaction }) {
    const service = client.container.services.whitelistService;
    const inGameName = interaction.options.getString('in_game_name', true);
    const voucherInput = interaction.options.getString('voucher', true);
    const extraInfo = interaction.options.getString('extra_info') ?? '';

    try {
      await service.createApplication({
        guild: interaction.guild,
        applicant: interaction.user,
        inGameName,
        extraInfo,
        voucherInput
      });
      await interaction.reply({
        content: `Application submitted for **${inGameName}**. Voucher(s): ${voucherInput}`,
        ephemeral: true
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        await interaction.reply({ content: error.message, ephemeral: true });
      } else {
        await interaction.reply({ content: 'Something went wrong submitting your application.', ephemeral: true });
        throw error;
      }
    }
  }
};
