const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..", "scripttoworkon");
const consoleFiles = [
  ["niprosoft-welcomer", "server", "main.lua"],
  ["niprosoft-deathcam", "server", "sv_main.lua"],
  ["cfx-cs-autofarm", "modules", "core", "server.lua"],
  ["cfx-cs-sidejobs", "server", "vip.lua"],
  ["cfx-cs-sidejobs", "modules", "fishing", "server.lua"],
];

test("keeps expected VIP and fishing fallbacks clean in the live console", () => {
  for (const parts of consoleFiles) {
    const source = fs.readFileSync(path.join(root, ...parts), "utf8");
    assert.doesNotMatch(source, /VIP API lookup failed|VIP API returned|Join lookup failed|\/welcome failed|Failed to fetch|failed [123]|body:/i);
  }
});
