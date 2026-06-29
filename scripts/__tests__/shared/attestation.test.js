const { ethers } = require("ethers");
const {
  buildJsonAttestation,
  buildEncodedAttestation,
  computeAttestationHash,
} = require("../../shared/attestation");

// A valid iden3 DID for the Billions mainnet — chosen so that DID.parse succeeds
// and idFromDID / bigInt / ethAddressFromId all work deterministically.
const VALID_DID = "did:iden3:privado:main:2SZu1G6YDUtk9AAY6TZic24CcCYcZvtdyp1cQv9cig";
const VALID_ETH_ADDRESS = "0x0000000000000000000000000000000000000000";

describe("buildJsonAttestation", () => {
  it("returns the expected attestation structure", () => {
    const req = {
      recipientDid: VALID_DID,
      recipientEthAddress: VALID_ETH_ADDRESS,
    };

    const result = buildJsonAttestation(req);

    expect(result).toHaveProperty("schemaId");
    expect(result).toHaveProperty("attester");
    expect(result).toHaveProperty("recipient");
    expect(result).toHaveProperty("expirationTime", "0");
    expect(result).toHaveProperty("revocable", false);
    expect(result).toHaveProperty("refId");
    expect(result).toHaveProperty("data", "0x");

    // attester should have fixed empty/zero values
    expect(result.attester.did).toBe("");
    expect(result.attester.ethereumAddress).toBe(
      "0x0000000000000000000000000000000000000000",
    );

    // recipient should use the provided DID
    expect(result.recipient.did).toBe(VALID_DID);
    expect(result.recipient.ethereumAddress).toBe(VALID_ETH_ADDRESS);
    // iden3Id should be a numeric string (bigint serialized)
    expect(typeof result.recipient.iden3Id).toBe("string");
    expect(result.recipient.iden3Id).toMatch(/^\d+$/);
  });
});

describe("buildEncodedAttestation", () => {
  it("returns a hex-encoded ABI string", () => {
    const req = {
      recipientDid: VALID_DID,
      recipientEthAddress: VALID_ETH_ADDRESS,
    };

    const encoded = buildEncodedAttestation(req);

    expect(typeof encoded).toBe("string");
    expect(encoded).toMatch(/^0x[0-9a-f]+$/i);
    // ABI-encoded data is always long
    expect(encoded.length).toBeGreaterThan(100);
  });

  it("produces deterministic output for the same inputs", () => {
    const req = {
      recipientDid: VALID_DID,
      recipientEthAddress: VALID_ETH_ADDRESS,
    };

    const a = buildEncodedAttestation(req);
    const b = buildEncodedAttestation(req);
    expect(a).toBe(b);
  });
});

describe("computeAttestationHash", () => {
  it("returns a decimal string", () => {
    const req = {
      recipientDid: VALID_DID,
      recipientEthAddress: VALID_ETH_ADDRESS,
    };

    const hash = computeAttestationHash(req);

    expect(typeof hash).toBe("string");
    expect(hash).toMatch(/^\d+$/);
  });

  it("is deterministic", () => {
    const req = {
      recipientDid: VALID_DID,
      recipientEthAddress: VALID_ETH_ADDRESS,
    };

    expect(computeAttestationHash(req)).toBe(computeAttestationHash(req));
  });

  it("masks the high nibble (top 4 bits)", () => {
    const req = {
      recipientDid: VALID_DID,
      recipientEthAddress: VALID_ETH_ADDRESS,
    };

    const hash = BigInt(computeAttestationHash(req));
    const maxAllowed = BigInt(
      "0x0FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
    );
    expect(hash <= maxAllowed).toBe(true);
  });
});
