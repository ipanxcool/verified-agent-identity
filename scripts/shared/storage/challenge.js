const { FileStorage } = require("./base");

class ChallengeFileStorage extends FileStorage {
  constructor(filename = "challenges.json") {
    super(filename);
  }

  async save(did, challenge) {
    const created_at = new Date();
    await this.upsert({ did, challenge, created_at }, "did");
  }

  async find(did) {
    return this.findBy("did", did);
  }

  async getChallenge(did) {
    const entry = await this.find(did);
    return entry?.challenge;
  }

  async list() {
    return this.readFile();
  }

  async delete(did) {
    return this.deleteBy("did", did);
  }
}

module.exports = { ChallengeFileStorage };
