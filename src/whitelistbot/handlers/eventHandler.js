import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { walk } from '../utils/fs.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../events');

export async function loadEvents(client) {
  const files = (await walk(root)).filter((file) => file.endsWith('.event.js'));

  for (const file of files) {
    const module = await import(pathToFileURL(file).href);
    const event = module.default;

    if (event.once) {
      client.once(event.name, (...args) => event.execute(client, ...args));
      continue;
    }

    client.on(event.name, (...args) => event.execute(client, ...args));
  }
}
