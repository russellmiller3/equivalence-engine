/* ============================================================================
   KNOT CENSUS FETCHER — ingests the Rolfsen table (≤8 crossings) from the
   Knot Atlas into knot-census.json. The point: a cast the engine's authors
   did NOT write — the table is the knot-theory community's, we just read it.
   ----------------------------------------------------------------------------
   Source: katlas.org wiki raw pages, one value per page:
     https://katlas.org/wiki/Data:<knot>/<Invariant>?action=raw
   Verified formats (2026-06-11): Determinant + Signature are bare integers;
   Jones_Polynomial + Alexander_Polynomial are <math>...</math> LaTeX-ish
   polynomials (stored RAW here; canonicalization happens in the engine so
   the stored census stays exactly what the source said).
   Resumable: checkpoint after EVERY value; existing rows never re-fetched.
   Polite: 500ms spacing, identified User-Agent. ~140 requests on first run.
   Run: node knot-census-fetch.mjs
   ============================================================================ */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const CENSUS_PATH = new URL('./knot-census.json', import.meta.url);
const REQUEST_HEADERS = { 'User-Agent': 'MillersConjectureLab/1.0 (research; rmiller@zavient.com)' };
const POLITE_DELAY_MS = 500;

/* The Rolfsen table through 8 crossings: 1+1+2+3+7+21 = 35 knots (★ standard) */
const ROLFSEN_KNOT_NAMES = [
  '3_1', '4_1', '5_1', '5_2',
  ...Array.from({ length: 3 }, (_, knotIdx) => `6_${knotIdx + 1}`),
  ...Array.from({ length: 7 }, (_, knotIdx) => `7_${knotIdx + 1}`),
  ...Array.from({ length: 21 }, (_, knotIdx) => `8_${knotIdx + 1}`),
];
const INVARIANT_PAGES = ['Determinant', 'Signature', 'Alexander_Polynomial', 'Jones_Polynomial'];

const sleep = (durationMs) => new Promise(resolveTimer => setTimeout(resolveTimer, durationMs));

async function fetchRawValue(knotName, invariantPage) {
  const rawUrl = `https://katlas.org/wiki/Data:${knotName}/${invariantPage}?action=raw`;
  const rawReply = await fetch(rawUrl, { headers: REQUEST_HEADERS });
  if (!rawReply.ok) throw new Error(`katlas ${rawReply.status} for ${knotName}/${invariantPage}`);
  const rawBody = (await rawReply.text()).trim();
  if (rawBody.startsWith('<!DOCTYPE')) throw new Error(`${knotName}/${invariantPage} returned an error page, not data`);
  return rawBody;
}

async function main() {
  const census = existsSync(CENSUS_PATH)
    ? JSON.parse(readFileSync(CENSUS_PATH, 'utf8'))
    : { sourceNote: 'katlas.org Rolfsen table, raw values verbatim', fetchedAtIso: null, knots: {} };
  const pendingFetches = [];
  for (const knotName of ROLFSEN_KNOT_NAMES) {
    census.knots[knotName] = census.knots[knotName] || {};
    for (const invariantPage of INVARIANT_PAGES)
      if (!(invariantPage in census.knots[knotName])) pendingFetches.push({ knotName, invariantPage });
  }
  /* CONCURRENCY=2 polite workers: parallel enough to halve wall-clock, gentle
     enough for a small academic wiki (~3 req/s total with per-worker spacing). */
  const WORKER_COUNT = 2;
  console.log(`knot census: ${ROLFSEN_KNOT_NAMES.length} knots x ${INVARIANT_PAGES.length} invariants — ${pendingFetches.length} values missing (workers: ${WORKER_COUNT})`);
  let fetchedCount = 0, nextJobIdx = 0;
  const drainWorker = async () => {
    while (nextJobIdx < pendingFetches.length) {
      const { knotName, invariantPage } = pendingFetches[nextJobIdx++];
      const rawValue = await fetchRawValue(knotName, invariantPage);
      census.knots[knotName][invariantPage] = rawValue;
      census.fetchedAtIso = new Date().toISOString();
      writeFileSync(CENSUS_PATH, JSON.stringify(census, null, 2)); // checkpoint per value
      fetchedCount++;
      if (fetchedCount % 10 === 0 || fetchedCount === pendingFetches.length)
        console.log(`  [${fetchedCount}/${pendingFetches.length}] latest: ${knotName}/${invariantPage} (checkpoint written)`);
      await sleep(POLITE_DELAY_MS);
    }
  };
  await Promise.all(Array.from({ length: WORKER_COUNT }, drainWorker));
  console.log(`done: census holds ${Object.keys(census.knots).length} knots, complete=${pendingFetches.length === fetchedCount}`);
}

main().catch(fetchFailure => { console.error('FETCH FAILED (re-run to resume from checkpoint):', fetchFailure.message); process.exit(1); });
