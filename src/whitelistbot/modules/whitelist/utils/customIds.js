export function createCustomId(route, ...params) {
  return ['whitelist', route, ...params].join(':');
}

export function parseCustomId(customId) {
  const parts = String(customId).split(':');
  const namespace = parts[0];
  const route = parts[1] || parts[0];
  const params = parts.slice(2);
  return { namespace, route, params };
}
