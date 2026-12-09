import { EmbedBuilder } from 'discord.js';
import { config } from '../config/index.js';

export function withEmbedDefaults(embed) {
  if (!embed) embed = new EmbedBuilder();
  const defaults = config.embeds;
  if (defaults.color) embed.setColor(defaults.color);
  if (defaults.footerText) {
    embed.setFooter({
      text: defaults.footerText,
      iconURL: defaults.footerIcon || undefined
    });
  }
  if (defaults.authorName) {
    embed.setAuthor({
      name: defaults.authorName,
      iconURL: defaults.authorIcon || undefined
    });
  }
  return embed;
}
