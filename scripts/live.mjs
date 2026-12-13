import assert from "node:assert/strict";
import { startRun, ensureDeployment } from "./runtime.mjs";

const run = await startRun(1);
if (run.done) process.exit(0);
const { operation, snapshot, log, finish } = run;
if (!log.address) await ensureDeployment(run);
const owner = log.actors[0];
const inspect = (tag, id) => snapshot(tag, "inspect", [owner, id]);
const id = "cuff";
await operation("castOn", "begin", [id, 6, "[5,6]"]);
await operation("overdraw", "row", [id, 0, "Knit seven stitches."]);
const problem = await inspect("problem", id);
assert.equal(problem.status, "REVISE");
assert.equal(problem.attempts[0].reason, "OVERDRAW");
assert.equal(problem.cursor, 0);
assert.equal(problem.width, 6);
await operation("correct", "row", [
  id,
  1,
  "Knit four stitches, then knit two stitches together once.",
]);
const corrected = await inspect("corrected", id);
assert.equal(corrected.width, 5);
assert.equal(corrected.cursor, 1);
await operation(
  "repeat",
  "row",
  [id, 1, "Knit four stitches, then knit two stitches together once."],
  0,
  "FAILURE",
);
await operation("increase", "row", [
  id,
  2,
  "Knit four stitches, then knit into the front and back of the last stitch.",
]);
const sealed = await inspect("sealed", id);
assert.equal(sealed.status, "SEALED");
assert.equal(sealed.width, 6);
assert.equal(sealed.attempts.length, 3);
await operation("closed", "row", [id, 3, "Knit six stitches."], 0, "FAILURE");
assert.deepEqual(await inspect(id, id), sealed);
await finish();
