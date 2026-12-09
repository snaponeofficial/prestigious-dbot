import axios from 'axios';

export async function fetchFiveMStatus(url) {
  if (!url) return null;
  const { data } = await axios.get(url, { timeout: 5000 });
  const info = data?.Data;
  if (!info) return null;
  const players = info.players?.length ?? 0;
  const maxPlayers = info?.sv_maxclients ?? 0;
  const hostname = info?.hostname ?? 'FiveM Server';
  return { players, maxPlayers, hostname };
}
