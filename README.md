# LoopProof

Pattern editors can publish a row with the intended final width yet consume the wrong number of old stitches. LoopProof locks a swatch's width schedule before interpreting prose and preserves failed attempts alongside corrections. A downstream publisher can require SEALED for an exact owner and pattern ID.

[Contract](contracts/loopproof.py) · [Stable Studionet](https://explorer-studio.genlayer.com/address/0xA123A2622f643124a41c2D06E9501aF7A8ac7252) · [Executable example](scripts/live.mjs)

## Reproduce a correction

Use a fresh ID and the same signing wallet throughout. Submit these calls one at a time, waiting for finality between calls.

| Method | Arguments | Result |
| --- | --- | --- |
| begin | `"cuff", 6, "[5,6]"` | OPEN with six live stitches |
| row | `"cuff", 0, "Knit seven stitches."` | REVISE with OVERDRAW, width stays six |
| row | `"cuff", 1, "Knit four stitches, then knit two stitches together once."` | OPEN at five |
| row | `"cuff", 2, "Knit four stitches, then knit into the front and back of the last stitch."` | SEALED at six |

Read `inspect(owner, pattern)` as JSON (null if absent). Use attempts.length as the next attempt number. Stale attempts revert even if the row was previously rejected. One wallet cannot advance another wallet's book. A sealed edition is immutable.

## Accounting

Each validator independently compiles the public English row into ordered operations. Adjacent identical operations merge before exact comparison. Equal net widths alone cannot establish agreement. Explicit group repeats expand in order. The contract derives both totals from the agreed instructions.

| Operation | Consumes | Produces |
| --- | ---: | ---: |
| K knit or P purl | 1 | 1 |
| D knit two together | 2 | 1 |
| Y yarn over | 0 | 1 |
| F knit front and back | 1 | 2 |

OVERDRAW and UNWORKED take precedence over WRONG_WIDTH. All three preserve the cursor. Use 1–16 target rows, widths 1–500, up to 240 characters per row, 64 instruction groups and 500 operations. Avoid implicit repeats, cables and short rows. Shared interpretation errors are possible. Sealing certifies stitch arithmetic only, not fit or appearance. Repeated corrections increase storage and execution costs. Start a new edition for extensive revisions.

## Test and verify

Use Node 24, npm, Python 3.11+ and genvm-lint 0.11.0 on PATH. The JS client is pinned to genlayer-js 2.0.0. Only Stable Studionet, chain 61999 at https://studio.genlayer.com/api, is used.

```sh
npm ci
npm test
npm run lint
npm run verify
```

Unit tests run offline with a minimal host stub. They test the contract's rules and validator rejection independently of network inference. Lint downloads the deployed bytes, compares them against the local source and checks the declared runner. Set GENVM_LINT to override the binary path. Verification reads finalized transactions and LATEST_FINAL state and refreshes the local verification file without signing.

- [Deployment and SHA-256](deployment.json)
- [Transaction inputs, votes and intermediate reads](evidence/live.json)
- [Receipt and final state checks](evidence/verification.json)
- [GenVM check on deployed bytes](evidence/lint-deployed.json)

For a new deployment use a separate working directory containing only contracts, scripts and both package files. Install dependencies, run `npm run deploy` and then `npm run live`. These commands create a temporary signer, request Studio test funding and send zero-value transactions. Rerun the same command in that directory after an interrupted poll. Recorded hashes are reused. Completed runs remove the signer. Never publish artifacts/ or reuse test keys. A checkout with completed evidence reuses its recorded deployment. All input text is public. Use synthetic or cleared material only.

### Interpreting the recorded run

The overdraw transaction succeeded in recording a fault. The recorded vote set includes a dissent. Inspect the individual votes in live.json before using this example as a reference. The corrected attempt consumes all six old stitches and produces five. An attempt number identifies a submission, including an arithmetic failure, while the cursor counts only accepted rows.
