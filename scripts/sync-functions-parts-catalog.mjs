import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = join(root, 'data/builder/parts.json');
const outputPath = join(root, 'functions/lib/prices/partsCatalog.js');
const catalog = JSON.parse(readFileSync(sourcePath, 'utf8'));

const banner = `// Generated from data/builder/parts.json by scripts/sync-functions-parts-catalog.mjs
// Do not edit by hand. Pages Functions load this module because Wrangler 3.90
// cannot parse JSON import attributes, while Node 22 requires those attributes
// for direct .json imports.
`;

writeFileSync(outputPath, `${banner}export default ${JSON.stringify(catalog, null, 2)};\n`);
console.log(`Wrote ${outputPath}`);
