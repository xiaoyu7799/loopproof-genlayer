import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { encode, read, verifyRun } from "./runtime.mjs";

const { log, verified } = await verifyRun();
const lint = JSON.parse(await readFile("evidence/lint-deployed.json"));
const deployment = JSON.parse(await readFile("deployment.json"));
assert.equal(lint.exitCode, 0);
assert(lint.output.ok && lint.output.validate.ok && lint.output.lint.ok);
assert.equal(lint.deployedSourceSha256, log.sourceSha256);
assert.equal(deployment.sourceSha256, log.sourceSha256);
assert.equal(deployment.transaction, log.deployment.hash);
assert.equal(deployment.address, log.address);
const final = {};
const errors = { repeat: "STALE_ATTEMPT", closed: "ALREADY_SEALED" };
const targets = { cuff: "SEALED" };
for (const [tag, error] of Object.entries(errors)) {
  assert.equal(verified.find((x) => x.tag === tag)?.contractError, error, tag);
}
for (const tx of verified) {
  const votes = Object.values(tx.votes);
  const agree = votes.filter((v) => v === "agree").length;
  assert(agree >= 2 && agree > votes.length / 2, tx.tag);
}
for (const [id, status] of Object.entries(targets)) {
  const state = await read(log.address, "inspect", [log.actors[0], id]);
  assert.deepEqual(state, log.snapshots[id]);
  assert.equal(state.status, status);
  final[id] = state;
}
await writeFile(
  "evidence/verification.json",
  encode({
    deployment,
    verifiedAt: new Date().toISOString(),
    sourceMatches: true,
    transactions: verified,
    final,
  }) + "\n",
);
