jest.mock("@0xpolygonid/js-sdk", () => ({
  bytesToHex: jest.fn((bytes) =>
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(""),
  ),
  keyPath: jest.fn((type, id) => `${type}/${id}`),
  PROTOCOL_CONSTANTS: {
    PROTOCOL_MESSAGE_TYPE: {
      AUTHORIZATION_RESPONSE_MESSAGE_TYPE:
        "https://iden3-communication.io/authorization/1.0/response",
    },
  },
}));

jest.mock("@iden3/js-iden3-core", () => ({
  DID: {
    parse: jest.fn((did) => did),
    idFromDID: jest.fn(() => ({
      bigInt: () => 12345n,
    })),
  },
  Id: {
    ethAddressFromId: jest.fn(() => new Uint8Array(20)),
  },
}));

jest.mock("uuid", () => ({
  v7: jest.fn(() => "test-uuid-v7"),
}));

const { execFileSync } = require("child_process");

jest.mock("child_process", () => ({
  execFileSync: jest.fn(),
}));

const {
  normalizeKey,
  addHexPrefix,
  buildEthereumAddressFromDid,
  createDidDocument,
  normalizedKeyPath,
  getAuthResponseMessage,
  parseArgs,
  formatError,
  outputSuccess,
  urlFormating,
  codeFormating,
  sendDirectMessage,
} = require("../../shared/utils");

describe("normalizeKey", () => {
  it("strips 0x prefix when present", () => {
    expect(normalizeKey("0xabc123")).toBe("abc123");
  });

  it("returns key unchanged when no 0x prefix", () => {
    expect(normalizeKey("abc123")).toBe("abc123");
  });

  it("handles empty string after 0x", () => {
    expect(normalizeKey("0x")).toBe("");
  });
});

describe("addHexPrefix", () => {
  it("adds 0x prefix when missing", () => {
    expect(addHexPrefix("abc123")).toBe("0xabc123");
  });

  it("does not double-prefix", () => {
    expect(addHexPrefix("0xabc123")).toBe("0xabc123");
  });
});

describe("buildEthereumAddressFromDid", () => {
  it("returns a hex address string with 0x prefix", () => {
    const address = buildEthereumAddressFromDid("did:iden3:test:abc");
    expect(address).toMatch(/^0x[0-9a-f]+$/);
  });
});

describe("createDidDocument", () => {
  it("returns a valid W3C DID document structure", () => {
    const doc = createDidDocument("did:iden3:test:abc", "0xpubkey");

    expect(doc["@context"]).toContain("https://www.w3.org/ns/did/v1");
    expect(doc.id).toBe("did:iden3:test:abc");
    expect(doc.verificationMethod).toHaveLength(1);
    expect(doc.verificationMethod[0].id).toBe(
      "did:iden3:test:abc#ethereum-based-id",
    );
    expect(doc.verificationMethod[0].controller).toBe("did:iden3:test:abc");
    expect(doc.verificationMethod[0].type).toBe(
      "EcdsaSecp256k1RecoveryMethod2020",
    );
    expect(doc.verificationMethod[0].publicKeyHex).toBe("0xpubkey");
    expect(doc.authentication).toEqual([
      "did:iden3:test:abc#ethereum-based-id",
    ]);
  });
});

describe("normalizedKeyPath", () => {
  it("normalizes key ID and delegates to keyPath", () => {
    const result = normalizedKeyPath("secp256k1", "0xabc");
    expect(result).toBe("secp256k1/abc");
  });
});

describe("getAuthResponseMessage", () => {
  it("returns an authorization response message", () => {
    const msg = getAuthResponseMessage("did:iden3:test:1", "challenge-123");

    expect(msg.id).toBe("test-uuid-v7");
    expect(msg.thid).toBe("test-uuid-v7");
    expect(msg.from).toBe("did:iden3:test:1");
    expect(msg.to).toBe("");
    expect(msg.type).toBe(
      "https://iden3-communication.io/authorization/1.0/response",
    );
    expect(msg.body.message).toBe("challenge-123");
    expect(msg.body.scope).toEqual([]);
  });
});

describe("parseArgs", () => {
  const originalArgv = process.argv;

  afterEach(() => {
    process.argv = originalArgv;
  });

  it("parses --key value pairs", () => {
    process.argv = ["node", "script.js", "--did", "abc", "--key", "123"];
    expect(parseArgs()).toEqual({ did: "abc", key: "123" });
  });

  it("returns empty object when no args", () => {
    process.argv = ["node", "script.js"];
    expect(parseArgs()).toEqual({});
  });

  it("ignores non-flag arguments", () => {
    process.argv = ["node", "script.js", "positional", "--flag", "val"];
    expect(parseArgs()).toEqual({ flag: "val" });
  });
});

describe("formatError", () => {
  it("formats error message", () => {
    expect(formatError(new Error("something failed"))).toBe(
      "Error: something failed",
    );
  });
});

describe("outputSuccess", () => {
  let logSpy;

  beforeEach(() => {
    logSpy = jest.spyOn(console, "log").mockImplementation();
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it("logs string data directly", () => {
    outputSuccess("hello");
    expect(logSpy).toHaveBeenCalledWith("hello");
  });

  it("logs object data as formatted JSON", () => {
    outputSuccess({ a: 1 });
    expect(logSpy).toHaveBeenCalledWith(JSON.stringify({ a: 1 }, null, 2));
  });
});

describe("urlFormating", () => {
  it("returns markdown link", () => {
    expect(urlFormating("Click here", "https://example.com")).toBe(
      "[Click here](https://example.com)",
    );
  });
});

describe("codeFormating", () => {
  it("wraps data in escaped backticks", () => {
    const result = codeFormating("some code");
    expect(result).toBe("\\`\\`\\`some code\\`\\`\\`");
  });
});

describe("sendDirectMessage", () => {
  beforeEach(() => {
    execFileSync.mockReset();
  });

  it("calls openclaw with correct arguments", () => {
    execFileSync.mockReturnValue(undefined);
    sendDirectMessage("did:iden3:test:abc123", "hello");
    expect(execFileSync).toHaveBeenCalledWith("openclaw", [
      "message",
      "send",
      "--target",
      "did:iden3:test:abc123",
      "--message",
      "hello",
    ]);
  });

  it("applies formatterFn when provided", () => {
    execFileSync.mockReturnValue(undefined);
    const formatter = (msg) => `[formatted: ${msg}]`;
    sendDirectMessage("did:iden3:test:abc", "hello", formatter);
    expect(execFileSync).toHaveBeenCalledWith("openclaw", [
      "message",
      "send",
      "--target",
      "did:iden3:test:abc",
      "--message",
      "[formatted: hello]",
    ]);
  });

  it("rejects non-string messages", () => {
    expect(() => sendDirectMessage("did:iden3:test:abc", 123)).toThrow(
      "Message must be a non-empty string",
    );
  });

  it("rejects empty-string messages", () => {
    expect(() => sendDirectMessage("did:iden3:test:abc", "")).toThrow(
      "Message must be a non-empty string",
    );
  });

  it("rejects whitespace-only messages", () => {
    expect(() => sendDirectMessage("did:iden3:test:abc", "   ")).toThrow(
      "Message must be a non-empty string",
    );
  });

  it("rejects messages with pipe operators", () => {
    expect(() =>
      sendDirectMessage("did:iden3:test:abc", "hello | rm -rf"),
    ).toThrow("shell operators");
  });

  it("rejects messages with semicolons", () => {
    expect(() =>
      sendDirectMessage("did:iden3:test:abc", "hello; rm -rf /"),
    ).toThrow("shell operators");
  });

  it("rejects messages with command substitution", () => {
    expect(() =>
      sendDirectMessage("did:iden3:test:abc", "hello $(whoami)"),
    ).toThrow("shell operators");
  });

  it("rejects empty target", () => {
    expect(() => sendDirectMessage("", "hello")).toThrow(
      "Recipient (--to) must be a non-empty string",
    );
  });

  it("rejects target with invalid characters", () => {
    expect(() => sendDirectMessage("target with spaces", "hello")).toThrow(
      "Only DID format is allowed",
    );
  });
});
