export async function safeReply(interaction, payload) {
  const options = { ...payload, flags: payload?.ephemeral ? undefined : undefined, ephemeral: true };
  if (interaction.deferred || interaction.replied) {
    return interaction.followUp(options);
  }

  return interaction.reply(options);
}
