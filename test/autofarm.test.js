const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const resource = path.join(__dirname, "..", "scripttoworkon", "cfx-cs-autofarm");

test("loads ox_target before creating autofarm target zones", () => {
  const manifest = fs.readFileSync(path.join(resource, "fxmanifest.lua"), "utf8");
  const client = fs.readFileSync(path.join(resource, "modules", "core", "client.lua"), "utf8");
  assert.match(manifest, /['"]ox_target['"]/);
  assert.match(client, /ox_target:addSphereZone/);
});

test("registers the autofarm item callback only once", () => {
  const init = fs.readFileSync(path.join(resource, "init.lua"), "utf8");
  const server = fs.readFileSync(path.join(resource, "modules", "core", "server.lua"), "utf8");
  const registrations = `${init}\n${server}`.match(/callback\.register\(['"]cfx-cs-autofarm:UsedItem['"]/g) || [];
  assert.equal(registrations.length, 1);
});
