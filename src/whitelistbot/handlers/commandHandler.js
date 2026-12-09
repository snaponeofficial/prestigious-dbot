import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Collection } from 'discord.js';
import { walk } from '../utils/fs.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function loadCommands() {
  const commands = new Collection();
  const files = (await walk(root)).filter((file) => file.endsWith('.command.js'));

  for (const file of files) {
    const module = await import(pathToFileURL(file).href);
    const command = module.default;
    commands.set(command.data.name, command);
  }

  return commands;
}
