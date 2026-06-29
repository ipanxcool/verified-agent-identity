const fs = require("fs/promises");
const path = require("path");
const os = require("os");
const {
  IdentitiesFileStorage,
} = require("../../../shared/storage/identities");

describe("IdentitiesFileStorage", () => {
  let tmpDir;
  let storage;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "identities-test-"));
    storage = new IdentitiesFileStorage("identities.json", tmpDir);
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  describe("load", () => {
    it("returns empty array when file does not exist", async () => {
      const data = await storage.load();
      expect(data).toEqual([]);
    });

    it("returns stored data", async () => {
      await storage.writeFile([{ id: "a", value: 1 }]);
      const data = await storage.load();
      expect(data).toEqual([{ id: "a", value: 1 }]);
    });
  });

  describe("save", () => {
    it("adds a new item", async () => {
      await storage.save("key1", { id: "key1", name: "test" });
      const data = await storage.load();
      expect(data).toHaveLength(1);
      expect(data[0]).toEqual({ id: "key1", name: "test" });
    });

    it("updates existing item with same key", async () => {
      await storage.save("key1", { id: "key1", name: "old" });
      await storage.save("key1", { id: "key1", name: "new" });
      const data = await storage.load();
      expect(data).toHaveLength(1);
      expect(data[0].name).toBe("new");
    });

    it("uses custom keyName for matching", async () => {
      await storage.save("alias1", { alias: "alias1", data: "v1" }, "alias");
      await storage.save("alias1", { alias: "alias1", data: "v2" }, "alias");
      const data = await storage.load();
      expect(data).toHaveLength(1);
      expect(data[0].data).toBe("v2");
    });

    it("stores multiple items with different keys", async () => {
      await storage.save("a", { id: "a" });
      await storage.save("b", { id: "b" });
      const data = await storage.load();
      expect(data).toHaveLength(2);
    });
  });

  describe("get", () => {
    it("retrieves an item by key", async () => {
      await storage.save("key1", { id: "key1", name: "found" });
      const item = await storage.get("key1");
      expect(item.name).toBe("found");
    });

    it("returns undefined for missing key", async () => {
      const item = await storage.get("nonexistent");
      expect(item).toBeUndefined();
    });

    it("uses custom keyName", async () => {
      await storage.save("a1", { alias: "a1", v: 42 }, "alias");
      const item = await storage.get("a1", "alias");
      expect(item.v).toBe(42);
    });
  });

  describe("delete", () => {
    it("removes item by key", async () => {
      await storage.save("key1", { id: "key1" });
      await storage.delete("key1");
      const data = await storage.load();
      expect(data).toHaveLength(0);
    });

    it("throws when key not found", async () => {
      await expect(storage.delete("nonexistent")).rejects.toThrow(
        "Item with id=nonexistent not found",
      );
    });

    it("uses custom keyName", async () => {
      await storage.save("a1", { alias: "a1" }, "alias");
      await storage.delete("a1", "alias");
      const data = await storage.load();
      expect(data).toHaveLength(0);
    });

    it("only removes targeted item", async () => {
      await storage.save("a", { id: "a" });
      await storage.save("b", { id: "b" });
      await storage.delete("a");
      const data = await storage.load();
      expect(data).toHaveLength(1);
      expect(data[0].id).toBe("b");
    });
  });
});
