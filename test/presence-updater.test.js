const test = require('node:test');
const assert = require('node:assert/strict');

function mockClient() {
  const calls = [];
  return {
    calls,
    client: {
      user: {
        setPresence(payload) {
          calls.push(payload);
        },
      },
    },
  };
}

test('updates Discord presence without expecting a Promise from setPresence', async () => {
  const { updatePresence } = await import('../src/whitelistbot/modules/status/presenceUpdater.js');
  const { client, calls } = mockClient();

  const updated = await updatePresence(
    client,
    { fivemStatusUrl: 'https://status.example', fivemStatusName: 'Prestigious RP' },
    async () => ({ players: 12, maxPlayers: 64, hostname: 'FiveM' }),
  );

  assert.equal(updated, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].activities[0].name, '[12/64] on Prestigious RP');
});

test('uses a safe fallback presence when the FiveM status request fails', async () => {
  const { updatePresence } = await import('../src/whitelistbot/modules/status/presenceUpdater.js');
  const { client, calls } = mockClient();

  const updated = await updatePresence(
    client,
    { fivemStatusUrl: 'https://status.example', fivemStatusName: null },
    async () => { throw new Error('HTTP 404'); },
  );

  assert.equal(updated, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].activities[0].name, 'Loading server status…');
});
