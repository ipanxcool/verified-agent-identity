const { FileStorage } = require("./base");

/**
 * DidsFileStorage manages DID entries with default DID support
 */
class DidsFileStorage extends FileStorage {
  constructor(filename = "defaultDid.json") {
    super(filename);
  }

  async save({ did, publicKeyHex, isDefault = false }) {
    if (isDefault) {
      const entries = await this.readFile();
      entries.forEach((entry) => {
        entry.isDefault = false;
      });
      await this.writeFile(entries);
    }

    await this.upsert({ did, publicKeyHex, isDefault }, "did");
  }

  async find(did) {
    return this.findBy("did", did);
  }

  async getDefault() {
    const entries = await this.readFile();
    return entries.find((entry) => entry.isDefault);
  }

  async list() {
    return this.readFile();
  }
}

module.exports = { DidsFileStorage };
