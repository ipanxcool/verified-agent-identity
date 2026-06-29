const fs = require("fs/promises");
const path = require("path");
const os = require("os");
const { DidsFileStorage } = require("../../../shared/storage/did");

describe("DidsFileStorage", () => {
  let tmpDir;
  let storage;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "did-test-"));
    storage = new DidsFileStorage("defaultDid.json");
    storage.filePath = path.join(tmpDir, "defaultDid.json");
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  describe("save", () => {
    it("adds a new DID entry", async () => {
      await storage.save({ did: "did:test:1", publicKeyHex: "0xabc" });
      const entries = await storage.readFile();
      expect(entries).toHaveLength(1);
      expect(entries[0]).toEqual({
        did: "did:test:1",
        publicKeyHex: "0xabc",
        isDefault: false,
      });
    });

    it("updates existing DID entry", async () => {
      await storage.save({ did: "did:test:1", publicKeyHex: "0xold" });
      await storage.save({ did: "did:test:1", publicKeyHex: "0xnew" });
      const entries = await storage.readFile();
      expect(entries).toHaveLength(1);
      expect(entries[0].publicKeyHex).toBe("0xnew");
    });

    it("sets default and unsets others", async () => {
      await storage.save({
        did: "did:test:1",
        publicKeyHex: "0x1",
        isDefault: true,
      });
      await storage.save({
        did: "did:test:2",
        publicKeyHex: "0x2",
        isDefault: true,
      });

      const entries = await storage.readFile();
      expect(entries).toHaveLength(2);
      expect(entries[0].isDefault).toBe(false);
      expect(entries[1].isDefault).toBe(true);
    });

    it("preserves other defaults when isDefault is false", async () => {
      await storage.save({
        did: "did:test:1",
        publicKeyHex: "0x1",
        isDefault: true,
      });
      await storage.save({
        did: "did:test:2",
        publicKeyHex: "0x2",
        isDefault: false,
      });

      const entries = await storage.readFile();
      expect(entries[0].isDefault).toBe(true);
      expect(entries[1].isDefault).toBe(false);
    });
  });

  describe("find", () => {
    it("finds entry by DID", async () => {
      await storage.save({ did: "did:test:1", publicKeyHex: "0xabc" });
      const entry = await storage.find("did:test:1");
      expect(entry.did).toBe("did:test:1");
    });

    it("returns undefined for unknown DID", async () => {
      const entry = await storage.find("did:test:unknown");
      expect(entry).toBeUndefined();
    });
  });

  describe("getDefault", () => {
    it("returns the default entry", async () => {
      await storage.save({
        did: "did:test:1",
        publicKeyHex: "0x1",
        isDefault: false,
      });
      await storage.save({
        did: "did:test:2",
        publicKeyHex: "0x2",
        isDefault: true,
      });

      const entry = await storage.getDefault();
      expect(entry.did).toBe("did:test:2");
    });

    it("returns undefined when no default set", async () => {
      await storage.save({
        did: "did:test:1",
        publicKeyHex: "0x1",
        isDefault: false,
      });

      const entry = await storage.getDefault();
      expect(entry).toBeUndefined();
    });
  });

  describe("list", () => {
    it("returns all entries", async () => {
      await storage.save({ did: "did:test:1", publicKeyHex: "0x1" });
      await storage.save({ did: "did:test:2", publicKeyHex: "0x2" });
      const entries = await storage.list();
      expect(entries).toHaveLength(2);
    });

    it("returns empty array when no entries", async () => {
      const entries = await storage.list();
      expect(entries).toEqual([]);
    });
  });
});
