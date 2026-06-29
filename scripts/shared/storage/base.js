const fs = require("fs/promises");
const path = require("path");

class FileStorage {
  constructor(filename, baseDir = `${process.env.HOME}/.openclaw/billions`) {
    this.filePath = path.join(baseDir, filename);
  }

  async ensureDirectory() {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
  }

  async readFile() {
    try {
      const data = await fs.readFile(this.filePath, "utf-8");
      return JSON.parse(data);
    } catch (error) {
      if (error.code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }

  async writeFile(data) {
    await this.ensureDirectory();
    const json = JSON.stringify(data, null, 2);
    const tempPath = `${this.filePath}.tmp`;
    await fs.writeFile(tempPath, json, "utf-8");
    await fs.rename(tempPath, this.filePath);
  }

  async upsert(entry, keyField) {
    const entries = await this.readFile();
    const index = entries.findIndex((e) => e[keyField] === entry[keyField]);

    if (index >= 0) {
      entries[index] = entry;
    } else {
      entries.push(entry);
    }

    await this.writeFile(entries);
  }

  async findBy(keyField, value) {
    const entries = await this.readFile();
    return entries.find((e) => e[keyField] === value);
  }

  async deleteBy(keyField, value) {
    const entries = await this.readFile();
    const filtered = entries.filter((e) => e[keyField] !== value);

    if (filtered.length < entries.length) {
      await this.writeFile(filtered);
      return true;
    }

    return false;
  }
}

module.exports = { FileStorage };
