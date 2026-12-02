const fs = require("node:fs/promises");
const path = require("node:path");

const EMPTY = { subscriptions: {}, sessions: {}, subscriptionEvents: {} };

class JsonStore {
  constructor(file) {
    this.file = file;
    this.data = structuredClone(EMPTY);
    this.writeQueue = Promise.resolve();
  }

  async load() {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    try {
      this.data = { ...structuredClone(EMPTY), ...JSON.parse(await fs.readFile(this.file, "utf8")) };
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await this.save();
    }
  }

  async save() {
    this.writeQueue = this.writeQueue.then(async () => {
      const temporary = `${this.file}.tmp`;
      await fs.writeFile(temporary, JSON.stringify(this.data, null, 2));
      await fs.rename(temporary, this.file);
    });
    return this.writeQueue;
  }
}

module.exports = { JsonStore };
