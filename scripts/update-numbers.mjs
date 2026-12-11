// Fetch each tool's published data and refresh the "By the numbers" block in README.md.
//   node scripts/update-numbers.mjs          rewrite README.md if any number changed
//   node scripts/update-numbers.mjs --dry    print the block, change nothing
// A source that can't be fetched or read keeps last week's line, and the run says so.
import { readFileSync, writeFileSync } from 'node:fs';
import { builders, ORDER, previousLines, updateReadme, sameNumbers, renderBlock } from './numbers.mjs';

const SOURCES = {
  tools: ['https://meyeringn.github.io/', 'text'],
  accessibility: ['https://meyeringn.github.io/accessibility/results.json', 'json'],
  elevators: ['https://raw.githubusercontent.com/meyeringn/uplift-transit/main/data/septa-elevator/outages.csv', 'text'],
  meetings: ['https://meyeringn.github.io/open-door-index/data/open-door-index.json', 'json'],
  tracts: ['https://meyeringn.github.io/climate-burden-index/data/cbi-philadelphia.json', 'json'],
  model: ['https://raw.githubusercontent.com/meyeringn/uplift-transit/main/outputs/mta/metrics.json', 'json'],
};

const path = new URL('../README.md', import.meta.url);
const readme = readFileSync(path, 'utf8');
const prev = previousLines(readme);
const lines = {};
for (const key of ORDER) {
  const [url, kind] = SOURCES[key];
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'meyeringn-profile-numbers' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const line = builders[key](kind === 'json' ? await r.json() : await r.text());
    if (!line) throw new Error('data was not in the expected shape');
    lines[key] = line;
    console.log(`ok    ${key}: ${line.replace(/\s*\(\[.*$/, '')}`);
  } catch (e) {
    if (prev[key]) { lines[key] = prev[key]; console.log(`kept  ${key}: ${e.message}; keeping last week's line`); }
    else console.log(`skip  ${key}: ${e.message}; no earlier line to keep`);
  }
}

const today = new Date().toISOString().slice(0, 10);
if (process.argv.includes('--dry')) { console.log('\n' + renderBlock(lines, today)); process.exit(0); }
const next = updateReadme(readme, lines, today);
if (sameNumbers(readme, next)) console.log('\nNo number changed; README left as is.');
else { writeFileSync(path, next); console.log('\nREADME.md updated.'); }
