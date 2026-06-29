const fs = require("fs/promises");
const path = require("path");
const os = require("os");
const { ChallengeFileStorage } = require("../../../shared/storage/challenge");

describe("ChallengeFileStorage", () => {
  let tmpDir;
  let storage;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "challenge-test-"));
    // Override the base dir by subclassing or passing filename + setting filePath
    storage = new ChallengeFileStorage("challenges.json");
    storage.filePath = path.join(tmpDir, "challenges.json");
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  describe("save", () => {
    it("adds a new entry", async () => {
      await storage.save("did:test:1", "challenge-abc");
      const entries = await storage.readFile();
      expect(entries).toHaveLength(1);
      expect(entries[0].did).toBe("did:test:1");
      expect(entries[0].challenge).toBe("challenge-abc");
      expect(entries[0]).toHaveProperty("created_at");
    });

    it("updates existing entry for same DID", async () => {
      await storage.save("did:test:1", "first");
      await storage.save("did:test:1", "second");
      const entries = await storage.readFile();
      expect(entries).toHaveLength(1);
      expect(entries[0].challenge).toBe("second");
    });

    it("stores multiple DIDs independently", async () => {
      await storage.save("did:test:1", "c1");
      await storage.save("did:test:2", "c2");
      const entries = await storage.readFile();
      expect(entries).toHaveLength(2);
    });
  });

  describe("find", () => {
    it("returns entry for existing DID", async () => {
      await storage.save("did:test:1", "c1");
      const entry = await storage.find("did:test:1");
      expect(entry.did).toBe("did:test:1");
      expect(entry.challenge).toBe("c1");
    });

    it("returns undefined for missing DID", async () => {
      const entry = await storage.find("did:test:nonexistent");
      expect(entry).toBeUndefined();
    });
  });

  describe("getChallenge", () => {
    it("returns challenge string for existing DID", async () => {
      await storage.save("did:test:1", "my-challenge");
      const challenge = await storage.getChallenge("did:test:1");
      expect(challenge).toBe("my-challenge");
    });

    it("returns undefined for missing DID", async () => {
      const challenge = await storage.getChallenge("did:test:absent");
      expect(challenge).toBeUndefined();
    });
  });

  describe("list", () => {
    it("returns empty array when no entries", async () => {
      const entries = await storage.list();
      expect(entries).toEqual([]);
    });

    it("returns all entries", async () => {
      await storage.save("did:test:1", "c1");
      await storage.save("did:test:2", "c2");
      const entries = await storage.list();
      expect(entries).toHaveLength(2);
    });
  });

  describe("delete", () => {
    it("removes an existing entry and returns true", async () => {
      await storage.save("did:test:1", "c1");
      const result = await storage.delete("did:test:1");
      expect(result).toBe(true);
      const entries = await storage.readFile();
      expect(entries).toHaveLength(0);
    });

    it("returns false when DID not found", async () => {
      const result = await storage.delete("did:test:nonexistent");
      expect(result).toBe(false);
    });

    it("only removes the targeted entry", async () => {
      await storage.save("did:test:1", "c1");
      await storage.save("did:test:2", "c2");
      await storage.delete("did:test:1");
      const entries = await storage.readFile();
      expect(entries).toHaveLength(1);
      expect(entries[0].did).toBe("did:test:2");
    });
  });
});
