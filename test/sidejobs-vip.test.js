const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const resource = path.join(__dirname, "..", "scripttoworkon", "cfx-cs-sidejobs", "modules");

test("limits sidejob VIP multipliers to legal modules", () => {
  const legalModules = ["fishing", "mining", "recycle", "scrapyard", "ravens"];
  const illegalModules = ["drugs", "oxy"];

  for (const moduleName of legalModules) {
    const server = fs.readFileSync(path.join(resource, moduleName, "server.lua"), "utf8");
    assert.match(server, /CfxSidejobsGetVipItemMultiplier/, `${moduleName} must apply the VIP item multiplier`);
  }

  for (const moduleName of illegalModules) {
    const server = fs.readFileSync(path.join(resource, moduleName, "server.lua"), "utf8");
    assert.doesNotMatch(server, /CfxSidejobsGetVipItemMultiplier/, `${moduleName} must not apply the legal VIP multiplier`);
  }
});
