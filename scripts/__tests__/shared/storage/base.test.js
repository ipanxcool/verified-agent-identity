const fs = require("fs/promises");
const path = require("path");
const os = require("os");
const { FileStorage } = require("../../../shared/storage/base");

describe("FileStorage", () => {
  let tmpDir;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "filestorage-test-"));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("constructs file path from filename and baseDir", () => {
    const storage = new FileStorage("test.json", tmpDir);
    expect(storage.filePath).toBe(path.join(tmpDir, "test.json"));
  });

  it("uses default baseDir when not specified", () => {
    const storage = new FileStorage("test.json");
    expect(storage.filePath).toContain(".openclaw/billions/test.json");
  });

  describe("ensureDirectory", () => {
    it("creates nested directories", async () => {
      const nested = path.join(tmpDir, "a", "b");
      const storage = new FileStorage("test.json", nested);
      await storage.ensureDirectory();

      const stat = await fs.stat(nested);
      expect(stat.isDirectory()).toBe(true);
    });
  });

  describe("readFile", () => {
    it("returns empty array when file does not exist", async () => {
      const storage = new FileStorage("nonexistent.json", tmpDir);
      const data = await storage.readFile();
      expect(data).toEqual([]);
    });

    it("reads and parses JSON data", async () => {
      const filePath = path.join(tmpDir, "data.json");
      await fs.writeFile(filePath, JSON.stringify([{ id: 1 }]));
      const storage = new FileStorage("data.json", tmpDir);
      const data = await storage.readFile();
      expect(data).toEqual([{ id: 1 }]);
    });

    it("throws on invalid JSON (non-ENOENT errors)", async () => {
      const filePath = path.join(tmpDir, "bad.json");
      await fs.writeFile(filePath, "not json");
      const storage = new FileStorage("bad.json", tmpDir);
      await expect(storage.readFile()).rejects.toThrow();
    });
  });

  describe("writeFile", () => {
    it("writes JSON data to file", async () => {
      const storage = new FileStorage("out.json", tmpDir);
      await storage.writeFile([{ a: 1 }]);

      const raw = await fs.readFile(path.join(tmpDir, "out.json"), "utf-8");
      expect(JSON.parse(raw)).toEqual([{ a: 1 }]);
    });

    it("creates parent directories if missing", async () => {
      const nested = path.join(tmpDir, "sub", "dir");
      const storage = new FileStorage("out.json", nested);
      await storage.writeFile([1, 2, 3]);

      const raw = await fs.readFile(path.join(nested, "out.json"), "utf-8");
      expect(JSON.parse(raw)).toEqual([1, 2, 3]);
    });

    it("overwrites existing data atomically", async () => {
      const storage = new FileStorage("overwrite.json", tmpDir);
      await storage.writeFile([{ v: 1 }]);
      await storage.writeFile([{ v: 2 }]);

      const raw = await fs.readFile(
        path.join(tmpDir, "overwrite.json"),
        "utf-8",
      );
      expect(JSON.parse(raw)).toEqual([{ v: 2 }]);
    });

    it("does not leave tmp file behind on success", async () => {
      const storage = new FileStorage("clean.json", tmpDir);
      await storage.writeFile([1]);

      const files = await fs.readdir(tmpDir);
      expect(files).not.toContain("clean.json.tmp");
    });
  });
});
