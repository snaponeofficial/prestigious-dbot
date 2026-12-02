const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { TIERS, ASSETS } = require("./tiers");

const DRAFT_TTL_MS = 60 * 60 * 1000;
const UPDATE_COOLDOWN_MS = 4 * 60 * 60 * 1000;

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
    const current = this.getSubscription(discordId);
    const previous = this.store.data.subscriptions[discordId];
    const base = current && new Date(current.expiresAt) > new Date() ? new Date(current.expiresAt) : new Date();
    base.setUTCMonth(base.getUTCMonth() + months);
    this.store.data.subscriptions[discordId] = {
      discordId,
      tier,
      expiresAt: base.toISOString(),
      grantedBy,
      assets: previous?.assets || {},
      updatedAt: new Date().toISOString(),
    };
    await this.store.save();
    return this.store.data.subscriptions[discordId];
  }

  async revoke(discordId) {
    delete this.store.data.subscriptions[discordId];
    await this.store.save();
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
    const { parseBuffer } = await import("music-metadata");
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
    if (rule.kind === "audio") {
      const metadata = await parseBuffer(buffer, detected.mime);
      if (!metadata.format.duration || metadata.format.duration > 5.1) throw new Error("Audio must be 5 seconds or shorter.");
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
}

module.exports = { VipService };
