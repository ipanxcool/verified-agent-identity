const { FileStorage } = require("./base");

/**
 * IdentitiesFileStorage implements IDataSource<Type> interface from js-sdk
 */
class IdentitiesFileStorage extends FileStorage {
  async load() {
    return await this.readFile();
  }

  async save(key, value, keyName = "id") {
    value[keyName] = key;
    await this.upsert(value, keyName);
  }

  async get(key, keyName = "id") {
    return this.findBy(keyName, key);
  }

  async delete(key, keyName = "id") {
    const deleted = await this.deleteBy(keyName, key);
    if (!deleted) {
      throw new Error(`Item with ${keyName}=${key} not found`);
    }
  }
}

module.exports = { IdentitiesFileStorage };
