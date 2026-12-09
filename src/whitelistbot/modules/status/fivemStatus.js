import axios from 'axios';

export function normalizeFiveMStatusUrl(value) {
  const url = new URL(value);
  const parts = url.pathname.split('/').filter(Boolean);

  if (url.hostname === 'cfx.re' && parts[0] === 'join' && parts[1]) {
    return `https://frontend.cfx-services.net/api/servers/single/${encodeURIComponent(parts[1])}`;
  }

  if (url.hostname === 'servers-frontend.fivem.net') {
    url.hostname = 'frontend.cfx-services.net';
  }

  return url.toString();
}

export async function fetchFiveMStatus(url) {
  if (!url) return null;
  const { data } = await axios.get(normalizeFiveMStatusUrl(url), { timeout: 5000 });
  const info = data?.Data;
  if (!info) return null;
  const players = info.players?.length ?? 0;
  const maxPlayers = info?.sv_maxclients ?? 0;
  const hostname = info?.hostname ?? 'FiveM Server';
  return { players, maxPlayers, hostname };
}
