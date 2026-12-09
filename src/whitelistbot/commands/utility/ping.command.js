import { SlashCommandBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder().setName('ping').setDescription('Check bot latency.'),
  async execute({ client, interaction }) {
    await interaction.reply({
      content: `Pong. Gateway heartbeat: ${client.ws.ping}ms`,
      ephemeral: true
    });
  }
};
