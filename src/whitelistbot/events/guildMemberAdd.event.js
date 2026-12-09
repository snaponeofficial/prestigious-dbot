import { AttachmentBuilder } from 'discord.js';
import { config } from '../config/index.js';
import { buildWelcomeCard } from '../modules/welcome/welcomeCard.js';
import { logger } from '../logger/index.js';

export default {
  name: 'guildMemberAdd',
  async execute(client, member) {
    try {
      if (!config.welcome.channelId) return;
      const channel = await member.guild.channels.fetch(config.welcome.channelId).catch(() => null);
      if (!channel?.isTextBased()) return;

      const buffer = await buildWelcomeCard({
        guildName: member.guild.name,
        member,
        imageUrl: config.welcome.imageUrl
      });

      const file = new AttachmentBuilder(buffer, { name: 'welcome.png' });
      await channel.send({
        content: `Welcome <@${member.id}>!`,
        files: [file]
      });

      // DM instructions
      const applyLink =
        config.welcome.applyMessageUrl ||
        'Head to the 📌┃ᴡʜɪᴛᴇʟɪsᴛ channel to start your whitelist application.';

      const dmMessage = [
        `👋 Hey ${member.user.username}!`,
        `Welcome to **${member.guild.name}** – we’re excited to have you.`,
        '',
        `🟢 **Next step:** Apply for whitelist so you can unlock the full Discord and hop into the FiveM server.`,
        `➡️ Start here: ${applyLink}`,
        '',
        `_Tip: Have your in-game name and voucher ready; it speeds things up._`
      ].join('\n');

      await member.send({ content: dmMessage }).catch(() => null);
    } catch (error) {
      logger.error('welcome', 'Failed to send welcome message.', { error: error.message });
    }
  }
};
