const test = require("node:test");
const assert = require("node:assert/strict");
const { buildAnnouncementPayload, parseColor } = require("../src/features/announcement");

const config = {
  brand: {
    color: 0x9b22d3,
    serverName: "Prestigious RP",
    iconUrl: "",
  },
};

test("builds a safe plain announcement with mentions disabled", () => {
  const payload = buildAnnouncementPayload({
    style: "plain",
    message: "Server restart at 10 PM @everyone",
    allowMentions: false,
  }, config);
  assert.equal(payload.content, "Server restart at 10 PM @everyone");
  assert.deepEqual(payload.allowedMentions, { parse: [] });
});

test("builds a branded announcement embed", () => {
  const payload = buildAnnouncementPayload({
    style: "embed",
    message: "Welcome to the event.",
    title: "Community Event",
    color: "gold",
    imageUrl: "https://example.com/event.gif",
    footer: "Next event tomorrow",
    allowMentions: true,
  }, config);
  assert.equal(payload.embeds[0].data.title, "Community Event");
  assert.equal(payload.embeds[0].data.color, 0xffc107);
  assert.equal(payload.embeds[0].data.image.url, "https://example.com/event.gif");
  assert.deepEqual(payload.allowedMentions, { parse: ["users", "roles", "everyone"] });
});

test("validates custom announcement colors", () => {
  assert.equal(parseColor("#12ABEF", 0), 0x12abef);
  assert.throws(() => parseColor("purple-ish", 0), /six-digit hex/);
});
