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
      discord: { roleGraceMs: 24 * 60 * 60 * 1000 },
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
  assert.equal(service.getVipData("123456789012345678"), null);
});

test("publishes item multipliers for active VIP tiers only", async (t) => {
  const { service } = await fixture(t);
  const discordId = "123456789012345678";
  const subscription = await service.grant(discordId, "bronze", 1, "staff-id");

  assert.deepEqual(service.getVipData(discordId), {
    discordId,
    tier: "bronze",
    expiresAt: subscription.expiresAt,
    itemMultiplier: 1.25,
    respawnSeconds: null,
  });

  await service.upgrade(discordId, "gold", "staff-id");
  assert.equal(service.getVipData(discordId).itemMultiplier, 1.75);
  assert.equal(service.getVipData(discordId).respawnSeconds, 90);
  await service.upgrade(discordId, "platinum", "staff-id");
  assert.equal(service.getVipData(discordId).itemMultiplier, 2.25);
  assert.equal(service.getVipData(discordId).respawnSeconds, 50);

  await service.expire(discordId, "staff-id");
  assert.equal(service.getVipData(discordId), null);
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

test("renews, upgrades, expires, and audits a subscription without losing assets", async (t) => {
  const { store, service } = await fixture(t);
  const discordId = "123456789012345678";
  const granted = await service.grant(discordId, "bronze", 1, "staff-id");
  granted.assets.welcomeBanner = { url: "https://vip.example.test/media/banner.gif" };
  await store.save();

  await assert.rejects(() => service.grant(discordId, "bronze", 1, "staff-id"), /already has an active/);
  const renewed = await service.renew(discordId, 2, "staff-id");
  assert.equal(renewed.tier, "bronze");
  assert.ok(renewed.assets.welcomeBanner);

  const upgraded = await service.upgrade(discordId, "gold", "staff-id");
  assert.equal(upgraded.tier, "gold");
  const expiryBeforeManualExpiration = upgraded.expiresAt;

  const expired = await service.expire(discordId, "staff-id");
  assert.notEqual(expired.expiresAt, expiryBeforeManualExpiration);
  assert.equal(service.getSubscription(discordId), null);
  assert.equal(service.isRoleEntitled(expired), false);
  assert.ok(expired.assets.welcomeBanner);

  const eventTypes = Object.values(store.data.subscriptionEvents).map((event) => event.type);
  assert.deepEqual(eventTypes, ["grant", "renew", "upgrade", "expire"]);
});

test("serves deathcam assets only for an active Platinum subscription", async (t) => {
  const { service } = await fixture(t);
  const discordId = "123456789012345678";
  const gold = await service.grant(discordId, "gold", 1, "staff-id");
  gold.assets.deathcamBanner = { url: "https://vip.example.test/media/deathcam.gif" };
  gold.assets.deathcamAudio = { url: "https://vip.example.test/media/deathcam.mp3" };
  assert.equal(service.getDeathcamData(discordId), null);

  await service.upgrade(discordId, "platinum", "staff-id");
  assert.deepEqual(service.getDeathcamData(discordId), {
    discordId,
    tier: "platinum",
    expiresAt: gold.expiresAt,
    backgroundUrl: "https://vip.example.test/media/deathcam.gif",
    audioUrl: "https://vip.example.test/media/deathcam.mp3",
  });

  await service.expire(discordId, "staff-id");
  assert.equal(service.getDeathcamData(discordId), null);
});
