import { logger } from '../logger/index.js';
import { safeReply } from '../utils/respond.js';
import { AppError } from '../utils/errors.js';
import { parseCustomId } from '../modules/whitelist/utils/customIds.js';

async function handleCommand(client, interaction) {
  const command = client.container.commands.get(interaction.commandName);

  if (!command) {
    return safeReply(interaction, { content: 'This command is not registered in the runtime.' });
  }

  await command.execute({ client, interaction });
}

async function handleButton(client, interaction) {
  const parsed = parseCustomId(interaction.customId);
  const handler =
    client.container.components.buttons.get(interaction.customId) ||
    client.container.components.buttons.get(parsed.route);

  if (!handler) {
    return safeReply(interaction, { content: 'This button is no longer available.' });
  }

  await handler.execute({ client, interaction, parsed });
}

async function handleModal(client, interaction) {
  const parsed = parseCustomId(interaction.customId);
  const handler = client.container.components.modals.get(parsed.route);

  if (!handler) {
    return safeReply(interaction, { content: 'This form is no longer available.' });
  }

  await handler.execute({ client, interaction, parsed });
}

async function handleSelect(client, interaction) {
  const handler =
    client.container.components.selects.get(interaction.customId) ||
    client.container.components.selects.get(parseCustomId(interaction.customId).route);
  if (!handler) {
    return safeReply(interaction, { content: 'This menu is no longer available.' });
  }
  await handler.execute({ client, interaction });
}

export default {
  name: 'interactionCreate',
  async execute(client, interaction) {
    try {
      if (interaction.isChatInputCommand()) {
        await handleCommand(client, interaction);
        return;
      }

      if (interaction.isButton()) {
        await handleButton(client, interaction);
        return;
      }

      if (interaction.isModalSubmit()) {
        await handleModal(client, interaction);
        return;
      }

      if (interaction.isStringSelectMenu()) {
        await handleSelect(client, interaction);
      }
    } catch (error) {
      logger.error('interaction', 'Unhandled interaction error.', {
        error: error.message,
        stack: error.stack,
        customId: interaction.customId ?? null,
        commandName: interaction.commandName ?? null
      });

      const message =
        error instanceof AppError && error.expose
          ? error.message
          : 'Something went wrong while processing that interaction.';

      try {
        await safeReply(interaction, { content: message });
      } catch {
        /* swallow unknown/expired interaction errors */
      }
    }
  }
};
