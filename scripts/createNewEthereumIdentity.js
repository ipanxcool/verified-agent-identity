const { KmsKeyType, hexToBytes } = require("@0xpolygonid/js-sdk");
const { DidMethod, Blockchain, NetworkId } = require("@iden3/js-iden3-core");
const { SigningKey, Wallet, JsonRpcProvider } = require("ethers");
const { getInitializedRuntime } = require("./shared/bootstrap");
const {
  parseArgs,
  outputSuccess,
  addHexPrefix,
  normalizedKeyPath,
  runScript,
} = require("./shared/utils");

runScript(async () => {
  const args = parseArgs();
  const {
    kms,
    identityWallet,
    didsStorage,
    billionsMainnetConfig,
    revocationOpts,
  } = await getInitializedRuntime();

  // Use provided key or generate a new one
  let privateKeyHex = args.key;
  if (!privateKeyHex) {
    privateKeyHex = new SigningKey(Wallet.createRandom().privateKey).privateKey;
  }

  // Create signer from private key
  const signer = new SigningKey(addHexPrefix(privateKeyHex));

  // Get the Secp256k1 key provider
  const keyProvider = kms.getKeyProvider(KmsKeyType.Secp256k1);
  if (!keyProvider) {
    throw new Error("Secp256k1 key provider not found");
  }

  // Import the key into KMS
  const pkStorage = await keyProvider.getPkStore();
  await pkStorage.importKey({
    alias: normalizedKeyPath(KmsKeyType.Secp256k1, signer.publicKey),
    key: signer.privateKey,
  });

  // Create wallet with Billions Network provider
  const wallet = new Wallet(
    signer,
    new JsonRpcProvider(billionsMainnetConfig.url),
  );

  // Create Ethereum-based identity
  const result = await identityWallet.createEthereumBasedIdentity({
    method: DidMethod.Iden3,
    blockchain: Blockchain.Billions,
    networkId: NetworkId.Main,
    seed: hexToBytes(privateKeyHex),
    revocationOpts: revocationOpts,
    ethSigner: wallet,
    createBjjCredential: false,
  });

  // Save DID to storage
  await didsStorage.save({
    did: result.did.string(),
    publicKeyHex: signer.publicKey,
    isDefault: true,
  });

  outputSuccess(result.did.string());
});
