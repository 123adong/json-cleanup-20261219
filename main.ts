// Entry builder for the make.fun "JSON Cleanup Sprint" bounty.
// Writes the entry program (the text the judge reads) to
// $MAKEFUN_OUTPUT_DIR/entry.txt, or /output/entry.txt when unset.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The entry itself: a dependency-free Node.js 22 program that reads a
// JSON array of records from stdin, keeps the first record per id,
// sorts survivors by ascending numeric id, and writes the resulting
// JSON array to stdout with every field preserved.
const entry = `import { readFileSync } from "node:fs";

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
`;

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });

const charCount = [...entry].length;
if (charCount < 1 || charCount > 1000 || entry.trim() === "") {
  throw new Error(`entry.txt would be ${charCount} chars; must be 1-1000`);
}

const outputPath = join(outputDir, "entry.txt");
writeFileSync(outputPath, entry, "utf8");
console.log(`wrote ${outputPath} (${charCount} chars, within the 1-1000 gate)`);
