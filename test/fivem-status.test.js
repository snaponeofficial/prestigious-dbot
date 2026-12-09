const test = require('node:test');
const assert = require('node:assert/strict');

test('converts legacy FiveM API URLs to the current host', async () => {
  const { normalizeFiveMStatusUrl } = await import('../src/whitelistbot/modules/status/fivemStatus.js');

  assert.equal(
    normalizeFiveMStatusUrl('https://servers-frontend.fivem.net/api/servers/single/abc123'),
    'https://frontend.cfx-services.net/api/servers/single/abc123',
  );
});

test('converts cfx.re join links into status API URLs', async () => {
  const { normalizeFiveMStatusUrl } = await import('../src/whitelistbot/modules/status/fivemStatus.js');

  assert.equal(
    normalizeFiveMStatusUrl('https://cfx.re/join/xmv9am'),
    'https://frontend.cfx-services.net/api/servers/single/xmv9am',
  );
});
