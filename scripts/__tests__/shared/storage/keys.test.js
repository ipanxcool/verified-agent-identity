const fs = require("fs/promises");
const path = require("path");
const os = require("os");
const { KeysFileStorage } = require("../../../shared/storage/keys");

describe("KeysFileStorage", () => {
  let tmpDir;
  let storage;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "keys-test-"));
    storage = new KeysFileStorage("kms.json");
    storage.filePath = path.join(tmpDir, "kms.json");
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  describe("importKey", () => {
    it("stores a new key", async () => {
      await storage.importKey({ alias: "key-1", key: "0xprivate1" });
      const data = await storage.readFile();
      expect(data).toHaveLength(1);
      expect(data[0]).toEqual({
        alias: "key-1",
        privateKeyHex: "0xprivate1",
      });
    });

    it("updates existing key with same alias", async () => {
      await storage.importKey({ alias: "key-1", key: "0xold" });
      await storage.importKey({ alias: "key-1", key: "0xnew" });
      const data = await storage.readFile();
      expect(data).toHaveLength(1);
      expect(data[0].privateKeyHex).toBe("0xnew");
    });

    it("stores multiple keys independently", async () => {
      await storage.importKey({ alias: "key-1", key: "0x1" });
      await storage.importKey({ alias: "key-2", key: "0x2" });
      const data = await storage.readFile();
      expect(data).toHaveLength(2);
    });
  });

  describe("get", () => {
    it("returns private key hex for existing alias", async () => {
      await storage.importKey({ alias: "key-1", key: "0xsecret" });
      const result = await storage.get({ alias: "key-1" });
      expect(result).toBe("0xsecret");
    });

    it("returns empty string for missing alias", async () => {
      const result = await storage.get({ alias: "nonexistent" });
      expect(result).toBe("");
    });
  });

  describe("list", () => {
    it("returns empty array when no keys stored", async () => {
      const keys = await storage.list();
      expect(keys).toEqual([]);
    });

    it("returns all keys with alias and key fields", async () => {
      await storage.importKey({ alias: "a", key: "0x1" });
      await storage.importKey({ alias: "b", key: "0x2" });
      const keys = await storage.list();
      expect(keys).toEqual([
        { alias: "a", key: "0x1" },
        { alias: "b", key: "0x2" },
      ]);
    });
  });
});
