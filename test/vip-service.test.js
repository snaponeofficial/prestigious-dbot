const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { JsonStore } = require("../src/core/store");
const { VipService } = require("../src/features/vip/service");

async function fixture(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "prestigious-vip-"));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const store = new JsonStore(path.join(directory, "store.json"));
  await store.load();
  return {
    store,
    service: new VipService(store, {
      api: { publicBaseUrl: "https://vip.example.test" },
      paths: { uploads: path.join(directory, "uploads") },
    }),
  };
}

test("grants the correct tier and publishes approved welcome assets", async (t) => {
  const { store, service } = await fixture(t);
  const subscription = await service.grant("123456789012345678", "gold", 1, "staff-id");
  assert.equal(subscription.tier, "gold");
  assert.equal(service.canOpenSession(subscription.discordId).ok, true);

  const session = await service.createSession("channel-id", subscription.discordId, "gold");
  assert.match(session.applicationId, /^[0-9a-f-]{36}$/);
  session.assets.welcomeBanner = {
    url: "https://vip.example.test/media/banner.gif",
    originalName: "banner.gif",
  };
  await store.save();
  await service.submit("channel-id");
  await service.approve("channel-id", "staff-id");

  assert.deepEqual(service.getWelcomeData(subscription.discordId), {
    discordId: subscription.discordId,
    tier: "gold",
    expiresAt: subscription.expiresAt,
    bannerUrl: "https://vip.example.test/media/banner.gif",
    audioUrl: null,
  });
  assert.equal(service.canOpenSession(subscription.discordId).ok, false, "approval starts the cooldown");
});

test("rejects users without an active membership", async (t) => {
  const { service } = await fixture(t);
  assert.equal(service.canOpenSession("123456789012345678").ok, false);
  assert.equal(service.getWelcomeData("123456789012345678"), null);
});

test("rebuilds media URLs after the public host changes", async (t) => {
  const { service } = await fixture(t);
  const url = service.getAssetUrl({
    path: "C:\\old-install\\uploads\\123456789012345678\\channel-id\\welcome.gif",
    url: "https://old.example.test/media/stale.gif",
  });
  assert.equal(
    url,
    "https://vip.example.test/media/123456789012345678/channel-id/welcome.gif",
  );
});
