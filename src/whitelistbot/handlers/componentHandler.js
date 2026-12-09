import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Collection } from 'discord.js';
import { walk } from '../utils/fs.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function loadComponents() {
  const buttons = new Collection();
  const modals = new Collection();
  const selects = new Collection();
  const files = await walk(root);

  for (const file of files.filter((target) => target.endsWith('.button.js'))) {
    const module = await import(pathToFileURL(file).href);
    const component = module.default;
    buttons.set(component.id, component);
  }

  for (const file of files.filter((target) => target.endsWith('.modal.js'))) {
    const module = await import(pathToFileURL(file).href);
    const component = module.default;
    modals.set(component.id, component);
  }

  for (const file of files.filter((target) => target.endsWith('.select.js'))) {
    const module = await import(pathToFileURL(file).href);
    const component = module.default;
    selects.set(component.id, component);
  }

  return { buttons, modals, selects };
}
