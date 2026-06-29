const { FileStorage } = require("./base");

/**
 * File-based storage for cryptographic keys.
 * Implements AbstractPrivateKeyStore interface from js-sdk.
 * Stores keys in JSON format as an array of {alias, privateKeyHex} objects.
 */
class KeysFileStorage extends FileStorage {
  constructor(filename = "kms.json") {
    super(filename);
  }

  async importKey(args) {
    await this.upsert({ alias: args.alias, privateKeyHex: args.key }, "alias");
  }

  async get(args) {
    const entry = await this.findBy("alias", args.alias);
    return entry ? entry.privateKeyHex : "";
  }

  async list() {
    const keys = await this.readFile();
    return keys.map((entry) => ({
      alias: entry.alias,
      key: entry.privateKeyHex,
    }));
  }
}

module.exports = { KeysFileStorage };
