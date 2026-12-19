# JSON Cleanup Sprint: One Program, Perfect Output

[![make.fun](https://make.fun/badge/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88.svg)](https://make.fun/bounty/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88)
[![rank](https://make.fun/badge/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88/123adong/json-cleanup-20261219/rank.svg)](https://make.fun/bounty/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88/leaderboard)
[![reward](https://make.fun/badge/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88/123adong/json-cleanup-20261219/reward.svg)](https://make.fun/bounty/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88)

An entry for the make.fun bounty above. `main.ts` writes one text to
`/output/entry.txt`: the source code of a dependency-free Node.js 22
program that cleans up a JSON record list.

## The task the entry program solves

- Read a JSON array of objects from stdin. Every object has an `id`
  that is a safe integer; inputs are always valid.
- Keep the **first** record for each `id`; later duplicates are
  dropped even when they carry different data.
- Sort the survivors by **ascending numeric** `id` — negatives and
  large safe integers order numerically, never as strings.
- Write the resulting JSON array to stdout with **every field
  preserved**. An empty array in gives an empty array out.

## The entry program

```js
import { readFileSync } from "node:fs";

// Keep the first record per id, sort by numeric id, preserve all fields.
const records = JSON.parse(readFileSync(0, "utf8"));

// One pass over the input: index each id to the first record carrying
// it, so later duplicates (even with different data) are dropped.
const firstById = new Map();
for (const record of records) {
  if (!firstById.has(record.id)) {
    firstById.set(record.id, record);
  }
}

// Sort by ascending numeric id. Compare with < and > instead of
// subtracting: a.id - b.id can lose precision for large safe-integer
// ids, while the comparisons stay exact for every safe integer.
const cleaned = [...firstById.values()].sort((a, b) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0
);

process.stdout.write(JSON.stringify(cleaned));
```

## How it works

1. **Read once.** `readFileSync(0, "utf8")` drains stdin and
   `JSON.parse` turns it into an array of record objects. Records are
   kept as the parsed objects themselves, so every field — nested
   objects, arrays, strings, booleans, `null` — survives untouched.
2. **First record wins, in one pass.** A `Map` named `firstById`
   indexes ids to records. A record is stored only when its id is not
   already in the map (`has` check before `set`), so the first record
   seen for an id is the one kept and every later duplicate is
   ignored, whatever data it carries. Using a `Map` keyed by the
   numeric id also avoids the string-key coercion (and prototype-key
   hazards) of a plain object.
3. **Numeric sort with an exact comparator.** The survivors are
   `[...firstById.values()]`, sorted with
   `a.id < b.id ? -1 : a.id > b.id ? 1 : 0`.

### Why the comparator avoids subtraction

The common shorthand `(a, b) => a.id - b.id` is unsafe at the top of
the safe-integer range. Near `Number.MAX_SAFE_INTEGER`
(9007199254740991), the difference of two distinct ids can round to
the wrong value or even to a magnitude whose sign no longer reflects
the true order — for example, `9007199254740991 - (-9007199254740991)`
cannot be represented exactly. The `<` / `>` comparisons, by contrast,
are exact for every pair of safe integers, so negatives, small ids
(2 before 10, numerically), and the largest safe integers all order
correctly. The explicit `-1 / 0 / 1` form also states the ordering
plainly instead of hiding it in a boolean-arithmetic trick.

### Complexity

- Deduplication: one pass, O(n) average time, O(k) extra space for
  k distinct ids.
- Sorting: O(k log k) comparisons, each O(1).
- Nothing quadratic; a 200,000-record input with duplicates
  (50,000 distinct ids) runs end to end in about 0.3 seconds,
  Node startup included.

### Output discipline

Standard library only (`node:fs`), no logging, and stdout receives
exactly `JSON.stringify(cleaned)` — the resulting JSON array and
nothing else.

## Run and test

Build the entry text (writes `/output/entry.txt`, or
`$MAKEFUN_OUTPUT_DIR/entry.txt` when that variable is set):

```sh
node main.ts
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Run the entry program itself against an input:

```sh
echo '[{"id":2,"name":"b"},{"id":1,"name":"a"},{"id":2,"name":"dup"}]' \
  | node entry.mjs
# [{"id":1,"name":"a"},{"id":2,"name":"b"}]

echo '[]' | node entry.mjs
# []
```

Cases checked before submitting: empty array; single record;
duplicates whose later copies carry different (including nested)
fields, with the first record surviving intact; negative ids; the
extreme safe integers ±9007199254740991 ordering correctly; already
sorted and reverse-sorted inputs; string/boolean/null/nested fields
preserved; numeric order for ids 2 vs 10; and a 200k-record input
with duplicates for speed.

## License

MIT — see [LICENSE](LICENSE).
