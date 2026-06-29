const { getInitializedRuntime } = require("./shared/bootstrap");
const {
  parseArgs,
  outputSuccess,
  createDidDocument,
  resolveDidEntry,
  runScript,
} = require("./shared/utils");

runScript(async () => {
  const args = parseArgs();
  const { didsStorage } = await getInitializedRuntime();

  const entry = await resolveDidEntry(didsStorage, args.did);
  const didDocument = createDidDocument(entry.did, entry.publicKeyHex);

  outputSuccess({
    didDocument,
    did: entry.did,
  });
});
