const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { TIERS, ASSETS } = require("./tiers");

const DRAFT_TTL_MS = 60 * 60 * 1000;
const UPDATE_COOLDOWN_MS = 4 * 60 * 60 * 1000;
const TIER_RANK = { bronze: 1, gold: 2, platinum: 3 };

class VipService {
  constructor(store, config) {
    this.store = store;
    this.config = config;
  }

  getSubscription(discordId) {
    const subscription = this.store.data.subscriptions[discordId];
    if (!subscription || new Date(subscription.expiresAt) <= new Date()) return null;
    return subscription;
  }

  getStoredSubscription(discordId) {
    return this.store.data.subscriptions[discordId] || null;
  }

  isRoleEntitled(subscription) {
    if (!subscription) return false;
    if (subscription.graceWaived) return false;
    return new Date(subscription.expiresAt).getTime() + this.config.discord.roleGraceMs > Date.now();
  }

  recordSubscriptionEvent(type, discordId, actorId, before, after, metadata = {}) {
    const eventId = crypto.randomUUID();
    this.store.data.subscriptionEvents ||= {};
    this.store.data.subscriptionEvents[eventId] = {
      eventId,
      type,
      discordId,
      actorId,
      tierFrom: before?.tier || null,
      tierTo: after?.tier || null,
      previousExpiresAt: before?.expiresAt || null,
      newExpiresAt: after?.expiresAt || null,
      metadata,
      createdAt: new Date().toISOString(),
    };
    return this.store.data.subscriptionEvents[eventId];
  }

  getAssetUrl(asset) {
    let relativePath = asset?.relativePath;
    if (!relativePath && asset?.path) {
      const normalized = asset.path.replace(/\\/g, "/");
      const marker = "/uploads/";
      const markerIndex = normalized.toLowerCase().lastIndexOf(marker);
      if (markerIndex >= 0) relativePath = normalized.slice(markerIndex + marker.length);
    }
    if (!relativePath) return asset?.url || null;
    const encodedPath = relativePath
      .replace(/\\/g, "/")
      .split("/")
      .map(encodeURIComponent)
      .join("/");
    return `${this.config.api.publicBaseUrl}/media/${encodedPath}`;
  }

  async grant(discordId, tier, months, grantedBy) {
    if (!TIERS[tier]) throw new Error("Unknown VIP tier.");
    const previous = this.store.data.subscriptions[discordId];
    if (this.getSubscription(discordId)) throw new Error("This member already has an active VIP subscription. Use /vip renew or /vip upgrade.");
    const before = previous ? structuredClone(previous) : null;
    const base = new Date();
    base.setUTCMonth(base.getUTCMonth() + months);
    this.store.data.subscriptions[discordId] = {
      discordId,
      tier,
      expiresAt: base.toISOString(),
      grantedBy,
      assets: previous?.assets || {},
      graceWaived: false,
      reminderState: { expiry: base.toISOString(), sent: [] },
      updatedAt: new Date().toISOString(),
    };
    const event = this.recordSubscriptionEvent("grant", discordId, grantedBy, before, this.store.data.subscriptions[discordId], { months });
    this.store.data.subscriptions[discordId].lastEventId = event.eventId;
    await this.store.save();
    return this.store.data.subscriptions[discordId];
  }

  async renew(discordId, months, renewedBy) {
    const subscription = this.getStoredSubscription(discordId);
    if (!subscription) throw new Error("This member has no subscription history. Use /vip grant first.");
    const before = structuredClone(subscription);
    const base = new Date(subscription.expiresAt) > new Date() ? new Date(subscription.expiresAt) : new Date();
    base.setUTCMonth(base.getUTCMonth() + months);
    subscription.expiresAt = base.toISOString();
    subscription.reminderState = { expiry: subscription.expiresAt, sent: [] };
    subscription.graceWaived = false;
    subscription.updatedAt = new Date().toISOString();
    subscription.renewedBy = renewedBy;
    const event = this.recordSubscriptionEvent("renew", discordId, renewedBy, before, subscription, { months });
    subscription.lastEventId = event.eventId;
    await this.store.save();
    return subscription;
  }

  async upgrade(discordId, tier, upgradedBy) {
    if (!TIERS[tier]) throw new Error("Unknown VIP tier.");
    const subscription = this.getSubscription(discordId);
    if (!subscription) throw new Error("Only an active subscription can be upgraded. Renew it first.");
    if (TIER_RANK[tier] <= TIER_RANK[subscription.tier]) throw new Error("Choose a tier higher than the member's current tier.");
    const before = structuredClone(subscription);
    subscription.tier = tier;
    subscription.updatedAt = new Date().toISOString();
    subscription.upgradedBy = upgradedBy;
    const event = this.recordSubscriptionEvent("upgrade", discordId, upgradedBy, before, subscription);
    subscription.lastEventId = event.eventId;
    await this.store.save();
    return subscription;
  }

  async expire(discordId, expiredBy) {
    const subscription = this.getStoredSubscription(discordId);
    if (!subscription) throw new Error("This member has no subscription to expire.");
    const before = structuredClone(subscription);
    subscription.expiresAt = new Date().toISOString();
    subscription.graceWaived = true;
    subscription.updatedAt = subscription.expiresAt;
    subscription.expiredBy = expiredBy;
    const event = this.recordSubscriptionEvent("expire", discordId, expiredBy, before, subscription);
    subscription.lastEventId = event.eventId;
    await this.store.save();
    return subscription;
  }

  async revoke(discordId, revokedBy) {
    const subscription = this.getStoredSubscription(discordId);
    if (!subscription) throw new Error("This member has no subscription to revoke.");
    const event = this.recordSubscriptionEvent("revoke", discordId, revokedBy, structuredClone(subscription), null);
    delete this.store.data.subscriptions[discordId];
    await this.store.save();
    return event;
  }

  async markReminderSent(discordId, threshold) {
    const subscription = this.getStoredSubscription(discordId);
    if (!subscription) return;
    if (subscription.reminderState?.expiry !== subscription.expiresAt) {
      subscription.reminderState = { expiry: subscription.expiresAt, sent: [] };
    }
    if (!subscription.reminderState.sent.includes(threshold)) subscription.reminderState.sent.push(threshold);
    await this.store.save();
  }

  async recordAutomaticExpiration(discordId, actorId) {
    const subscription = this.getStoredSubscription(discordId);
    if (!subscription || new Date(subscription.expiresAt) > new Date()) return null;
    if (subscription.expiryEventRecordedFor === subscription.expiresAt) return null;
    const snapshot = structuredClone(subscription);
    const event = this.recordSubscriptionEvent("expire", discordId, actorId, snapshot, snapshot, { automatic: true });
    subscription.expiryEventRecordedFor = subscription.expiresAt;
    subscription.lastEventId = event.eventId;
    subscription.updatedAt = new Date().toISOString();
    await this.store.save();
    return event;
  }

  getOpenRenewalSession(discordId) {
    return Object.values(this.store.data.sessions).find(
      (session) => session.kind === "renewal" && session.discordId === discordId && session.status === "renewal_pending",
    );
  }

  async createRenewalSession(channelId, discordId) {
    const subscription = this.getStoredSubscription(discordId);
    if (!subscription) throw new Error("No VIP subscription was found.");
    const session = {
      applicationId: crypto.randomUUID(),
      kind: "renewal",
      channelId,
      discordId,
      tier: subscription.tier,
      status: "renewal_pending",
      assets: {},
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
    this.store.data.sessions[channelId] = session;
    await this.store.save();
    return session;
  }

  getSessionByUser(discordId) {
    return Object.values(this.store.data.sessions).find(
      (session) =>
        session.discordId === discordId &&
        (session.status === "pending" || (session.status === "draft" && new Date(session.expiresAt) > new Date())),
    );
  }

  getSessionByChannel(channelId) {
    return this.store.data.sessions[channelId];
  }

  canOpenSession(discordId) {
    const subscription = this.getSubscription(discordId);
    if (!subscription) return { ok: false, reason: "Your Discord account does not have an active VIP subscription." };
    const existing = this.getSessionByUser(discordId);
    if (existing) return { ok: false, reason: `You already have an open request in <#${existing.channelId}>.` };
    if (subscription.lastApprovedAt) {
      const readyAt = new Date(subscription.lastApprovedAt).getTime() + UPDATE_COOLDOWN_MS;
      if (readyAt > Date.now()) return { ok: false, reason: `Your next update is available <t:${Math.floor(readyAt / 1000)}:R>.` };
    }
    return { ok: true, subscription };
  }

  async createSession(channelId, discordId, tier) {
    const session = {
      applicationId: crypto.randomUUID(),
      channelId,
      discordId,
      tier,
      status: "draft",
      awaitingAsset: null,
      assets: {},
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + DRAFT_TTL_MS).toISOString(),
    };
    this.store.data.sessions[channelId] = session;
    await this.store.save();
    return session;
  }

  async expectAsset(channelId, assetType) {
    const session = this.getSessionByChannel(channelId);
    if (!session || session.status !== "draft") throw new Error("This draft is no longer editable.");
    if (new Date(session.expiresAt) <= new Date()) throw new Error("This draft has expired. Start a new request.");
    if (!TIERS[session.tier].assets.includes(assetType)) throw new Error("This asset is not included in your VIP tier.");
    session.awaitingAsset = assetType;
    session.expiresAt = new Date(Date.now() + DRAFT_TTL_MS).toISOString();
    await this.store.save();
    return session;
  }

  async saveAttachment(session, attachment) {
    const { fileTypeFromBuffer } = await import("file-type");
    const assetType = session.awaitingAsset;
    if (!assetType) throw new Error("Choose an upload button first, then attach your file.");
    const rule = ASSETS[assetType];
    if (attachment.size > rule.maxBytes) throw new Error(`${rule.label} is too large.`);

    const response = await fetch(attachment.url);
    if (!response.ok) throw new Error("Discord did not return the uploaded file.");
    const buffer = Buffer.from(await response.arrayBuffer());
    const detected = await fileTypeFromBuffer(buffer);
    const allowed = rule.kind === "banner" ? ["image/gif", "image/png", "image/jpeg"] : ["audio/mpeg"];
    if (!detected || !allowed.includes(detected.mime)) {
      throw new Error(rule.kind === "banner" ? "Use a GIF, PNG, or JPG file." : "Use an MP3 file.");
    }
    const directory = path.join(this.config.paths.uploads, session.discordId, session.channelId);
    await fs.mkdir(directory, { recursive: true });
    const filename = `${assetType}-${crypto.randomUUID()}.${detected.ext}`;
    const relativePath = path.join(session.discordId, session.channelId, filename);
    const fullPath = path.join(directory, filename);
    await fs.writeFile(fullPath, buffer);

    const old = session.assets[assetType];
    if (old?.path) await fs.rm(old.path, { force: true });
    session.assets[assetType] = {
      path: fullPath,
      relativePath,
      url: `${this.config.api.publicBaseUrl}/media/${session.discordId}/${session.channelId}/${filename}`,
      mime: detected.mime,
      size: buffer.length,
      originalName: attachment.name,
    };
    session.awaitingAsset = null;
    session.expiresAt = new Date(Date.now() + DRAFT_TTL_MS).toISOString();
    await this.store.save();
    return { assetType, asset: session.assets[assetType] };
  }

  async removeAsset(channelId, assetType) {
    const session = this.getSessionByChannel(channelId);
    const asset = session?.assets[assetType];
    if (asset?.path) await fs.rm(asset.path, { force: true });
    if (session) {
      delete session.assets[assetType];
      session.expiresAt = new Date(Date.now() + DRAFT_TTL_MS).toISOString();
    }
    await this.store.save();
  }

  async submit(channelId) {
    const session = this.getSessionByChannel(channelId);
    if (!session || session.status !== "draft") throw new Error("This request cannot be submitted.");
    if (new Date(session.expiresAt) <= new Date()) throw new Error("This draft has expired. Start a new request.");
    if (!Object.keys(session.assets).length) throw new Error("Upload at least one asset before submitting.");
    session.status = "pending";
    session.submittedAt = new Date().toISOString();
    await this.store.save();
    return session;
  }

  async approve(channelId, staffId) {
    const session = this.getSessionByChannel(channelId);
    if (!session || session.status !== "pending") throw new Error("This request is not awaiting approval.");
    session.applicationId ||= crypto.randomUUID();
    const subscription = this.getSubscription(session.discordId);
    if (!subscription) throw new Error("The member's VIP subscription has expired.");
    for (const asset of Object.values(session.assets)) asset.url = this.getAssetUrl(asset);
    subscription.assets = { ...subscription.assets, ...session.assets };
    subscription.lastApprovedAt = new Date().toISOString();
    subscription.updatedAt = subscription.lastApprovedAt;
    session.status = "approved";
    session.reviewedBy = staffId;
    session.reviewedAt = subscription.lastApprovedAt;
    await this.store.save();
    return session;
  }

  async deny(channelId, staffId) {
    const session = this.getSessionByChannel(channelId);
    if (!session || session.status !== "pending") throw new Error("This request is not awaiting approval.");
    session.applicationId ||= crypto.randomUUID();
    session.status = "denied";
    session.reviewedBy = staffId;
    session.reviewedAt = new Date().toISOString();
    await this.store.save();
    return session;
  }

  getWelcomeData(discordId) {
    const subscription = this.getSubscription(discordId);
    if (!subscription) return null;
    return {
      discordId,
      tier: subscription.tier,
      expiresAt: subscription.expiresAt,
      bannerUrl: this.getAssetUrl(subscription.assets.welcomeBanner),
      audioUrl: this.getAssetUrl(subscription.assets.welcomeAudio),
    };
  }

  getVipData(discordId) {
    const subscription = this.getSubscription(discordId);
    if (!subscription) return null;
    return {
      discordId,
      tier: subscription.tier,
      expiresAt: subscription.expiresAt,
      itemMultiplier: TIERS[subscription.tier].itemMultiplier,
      respawnSeconds: TIERS[subscription.tier].respawnSeconds || null,
    };
  }

  getDeathcamData(discordId) {
    const subscription = this.getSubscription(discordId);
    if (!subscription || subscription.tier !== "platinum") return null;
    return {
      discordId,
      tier: subscription.tier,
      expiresAt: subscription.expiresAt,
      backgroundUrl: this.getAssetUrl(subscription.assets.deathcamBanner),
      audioUrl: this.getAssetUrl(subscription.assets.deathcamAudio),
    };
  }
}

module.exports = { VipService };
