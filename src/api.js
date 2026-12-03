const express = require("express");

function startApi(config, vipService) {
  const app = express();
  app.disable("x-powered-by");

  app.get("/health", (_request, response) => response.json({ ok: true }));
  app.use("/media", express.static(config.paths.uploads, { fallthrough: false, maxAge: "1h" }));

  app.use("/api", (request, response, next) => {
    const remoteAddress = request.socket.remoteAddress;
    const isLoopback = remoteAddress === "127.0.0.1" || remoteAddress === "::1" || remoteAddress === "::ffff:127.0.0.1";
    if (config.api.localOnly && !isLoopback) return response.status(403).json({ error: "local_access_only" });
    const token = request.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (token !== config.api.key) return response.status(401).json({ error: "unauthorized" });
    next();
  });

  app.get("/api/v1/players/:discordId/welcome", (request, response) => {
    if (!/^\d{15,25}$/.test(request.params.discordId)) return response.status(400).json({ error: "invalid_discord_id" });
    const data = vipService.getWelcomeData(request.params.discordId);
    if (!data) return response.status(404).json({ error: "no_active_subscription" });
    response.json(data);
  });

  app.get("/api/v1/players/:discordId/vip", (request, response) => {
    if (!/^\d{15,25}$/.test(request.params.discordId)) return response.status(400).json({ error: "invalid_discord_id" });
    const data = vipService.getVipData(request.params.discordId);
    if (!data) return response.status(404).json({ error: "no_active_subscription" });
    response.json(data);
  });

  app.get("/api/v1/players/:discordId/deathcam", (request, response) => {
    if (!/^\d{15,25}$/.test(request.params.discordId)) return response.status(400).json({ error: "invalid_discord_id" });
    const data = vipService.getDeathcamData(request.params.discordId);
    if (!data) return response.status(404).json({ error: "no_active_platinum_subscription" });
    response.json(data);
  });

  return app.listen(config.api.port, () => {
    console.log(`VIP API listening on port ${config.api.port}`);
  });
}

module.exports = { startApi };
