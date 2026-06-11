/* ============================================================================
   OEIS CENSUS FETCHER — maintains oeis-census.json (the data file behind the
   engine's sequence-confidence null model; see equivalence-engine-v9.ts).
   ----------------------------------------------------------------------------
   General + resumable by design:
   - Census lives in oeis-census.json: { fetchedAtIso, totalSequences,
     runs: { "1,2,5,14,42": 102, ... } }. APPEND-only growth; existing rows
     are never re-fetched (delete a row to force a refresh).
   - Wanted prefixes come from (a) CLI args: --prefix "1,2,3" (repeatable),
     (b) the gap file wanted-prefixes.json that the engine writes when it
     meets a run it has no census row for. The loop closes mechanically:
     run engine -> it records gaps -> run fetcher -> gaps filled.
   - Checkpoint after EVERY row (the census file IS the checkpoint); polite
     700ms spacing between requests; identified User-Agent.
   - Count source: the "Showing 1-10 of N" line of fmt=text (the JSON API
     stopped exposing totals). Zero-match and short pages handled.
   Semantics note (kept honest in the engine): N counts sequences containing
   the run ANYWHERE, so it upper-bounds prefix matches and the resulting bits
   LOWER-bound surprise — the conservative direction.
   Run: node oeis-census-fetch.mjs [--prefix "1,2,3"]...
   ============================================================================ */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const CENSUS_PATH = new URL('./oeis-census.json', import.meta.url);
const WANTED_PATH = new URL('./wanted-prefixes.json', import.meta.url);
const REQUEST_HEADERS = { 'User-Agent': 'MillersConjectureLab/1.0 (research; rmiller@zavient.com)' };
const POLITE_DELAY_MS = 700;

function loadJsonOrNull(fileUrl) {
  if (!existsSync(fileUrl)) return null;
  return JSON.parse(readFileSync(fileUrl, 'utf8'));
}
const sleep = (durationMs) => new Promise(resolveTimer => setTimeout(resolveTimer, durationMs));

async function fetchRunCount(prefixKey) {
  const searchUrl = `https://oeis.org/search?q=${encodeURIComponent(prefixKey)}&fmt=text`;
  const searchReply = await fetch(searchUrl, { headers: REQUEST_HEADERS });
  if (!searchReply.ok) throw new Error(`OEIS ${searchReply.status} for run [${prefixKey}]`);
  const replyBody = await searchReply.text();
  const showingLine = replyBody.split('\n').find(bodyLine => bodyLine.includes('Showing'));
  if (showingLine) {
    const totalMatch = showingLine.match(/of\s+(\d+)/);
    if (totalMatch) return parseInt(totalMatch[1], 10);
  }
  if (replyBody.includes('No results')) return 0;
  throw new Error(`could not parse count for run [${prefixKey}] — page format changed?`);
}
async function fetchTotalSequences() {
  const frontReply = await fetch('https://oeis.org/', { headers: REQUEST_HEADERS });
  if (!frontReply.ok) throw new Error(`OEIS front page ${frontReply.status}`);
  const frontBody = (await frontReply.text()).replace(/\s+/g, ' ');
  const totalMatch = frontBody.match(/(\d[\d,]{4,})\s+sequences/);
  if (!totalMatch) throw new Error('could not parse total sequence count from front page');
  return parseInt(totalMatch[1].replace(/,/g, ''), 10);
}

async function main() {
  const census = loadJsonOrNull(CENSUS_PATH) || { fetchedAtIso: null, totalSequences: null, runs: {} };
  const cliPrefixes = [];
  const cliArgs = process.argv.slice(2);
  for (let argIdx = 0; argIdx < cliArgs.length; argIdx++)
    if (cliArgs[argIdx] === '--prefix' && cliArgs[argIdx + 1]) cliPrefixes.push(cliArgs[++argIdx]);
  const gapFile = loadJsonOrNull(WANTED_PATH);
  const wantedFromEngine = gapFile ? gapFile.wantedRuns || [] : [];
  const normalizeKey = (prefixSpec) => prefixSpec.replace(/\s+/g, '');
  const allWanted = [...new Set([...cliPrefixes, ...wantedFromEngine].map(normalizeKey))];
  const missingRuns = allWanted.filter(prefixKey => !(prefixKey in census.runs));

  console.log(`census file: ${census.totalSequences ? 'exists' : 'new'} — ${Object.keys(census.runs).length} rows`);
  console.log(`wanted: ${allWanted.length} (cli ${cliPrefixes.length}, engine gap file ${wantedFromEngine.length}) — missing: ${missingRuns.length}`);

  if (census.totalSequences === null) {
    census.totalSequences = await fetchTotalSequences();
    census.fetchedAtIso = new Date().toISOString();
    writeFileSync(CENSUS_PATH, JSON.stringify(census, null, 2));
    console.log(`  total sequences: ${census.totalSequences.toLocaleString()} (checkpoint written)`);
    await sleep(POLITE_DELAY_MS);
  }
  let fetchedCount = 0;
  for (const prefixKey of missingRuns) {
    census.runs[prefixKey] = await fetchRunCount(prefixKey);
    census.fetchedAtIso = new Date().toISOString();
    writeFileSync(CENSUS_PATH, JSON.stringify(census, null, 2)); // checkpoint per row
    fetchedCount++;
    console.log(`  [${fetchedCount}/${missingRuns.length}] run ${prefixKey} -> ${census.runs[prefixKey]} sequences (checkpoint written)`);
    await sleep(POLITE_DELAY_MS);
  }
  if (gapFile && wantedFromEngine.length) {
    writeFileSync(WANTED_PATH, JSON.stringify({ wantedRuns: [] }, null, 2));
    console.log('gap file cleared — engine can now re-run census-backed');
  }
  console.log(`done: census holds ${Object.keys(census.runs).length} rows, total ${census.totalSequences.toLocaleString()}`);
}

main().catch(fetchFailure => { console.error('FETCH FAILED:', fetchFailure.message); process.exit(1); });
