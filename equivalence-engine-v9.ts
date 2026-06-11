/* ============================================================================
   EQUIVALENCE ENGINE v9 — CENSUS-DRIVEN CONFIDENCE (the v8 null, wired in)
   ----------------------------------------------------------------------------
   v8 proved the OEIS census is the honest null for sequence agreement but kept
   the counts hardcoded. v9 makes it DATA-DRIVEN end to end:
   - oeis-census.json is the null model (maintained by oeis-census-fetch.mjs);
     nothing numeric about OEIS lives in this file.
   - Confidence prices the OBSERVED agreement: the run a cluster's applied
     probes actually pinned down — not the longer prefix members may share
     unobserved. Price what you saw.
   - A cluster whose observed run has no census row falls back to the uniform-
     digits null LOUDLY ("uniform fallback — no census row") and appends the
     run to wanted-prefixes.json. The loop closes mechanically:
         node equivalence-engine-v9.ts      (records gaps, prices what it can)
         node oeis-census-fetch.mjs         (fills gaps, checkpoint per row)
         node equivalence-engine-v9.ts      (now fully census-backed)
   Calibration cast = the v3 stories (Catalan pair, Bell decoy, Moser-vs-2^n
   trap, Fibonacci pair, Lucas), so the result is directly comparable to v3's
   honest fail: "with 5 observed terms the trap and a real family were
   indistinguishable." What the census buys: an ABSOLUTE price for the trap's
   bait (1-in-~400 named sequences — common stuff), and a wider odds gap at
   the same probe budget. What it does NOT buy: the trap still isn't flagged
   WEAK at 5 terms — v3's "small evidence is small" lesson partly stands.
   Report both.
   Run: node equivalence-engine-v9.ts
   ============================================================================ */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// ---------------------------------------------------------------------------
// Census access (the data file IS the null model)
// ---------------------------------------------------------------------------
type Census = { fetchedAtIso: string; totalSequences: number; runs: Record<string, number> };
const CENSUS_PATH = new URL('./oeis-census.json', import.meta.url);
const WANTED_PATH = new URL('./wanted-prefixes.json', import.meta.url);
function loadCensus(): Census | null {
  if (!existsSync(CENSUS_PATH)) return null;
  return JSON.parse(readFileSync(CENSUS_PATH, 'utf8')) as Census;
}
function recordCensusGap(runKey: string): void {
  const gapFile = existsSync(WANTED_PATH)
    ? JSON.parse(readFileSync(WANTED_PATH, 'utf8')) as { wantedRuns: string[] }
    : { wantedRuns: [] };
  if (!gapFile.wantedRuns.includes(runKey)) {
    gapFile.wantedRuns.push(runKey);
    writeFileSync(WANTED_PATH, JSON.stringify(gapFile, null, 2));
  }
}

// ---------------------------------------------------------------------------
// Sequence cast — the v3 calibration stories, terms only (truth never probed)
// ---------------------------------------------------------------------------
type SequenceTarget = { id: string; truth: string; terms: number[] };
function buildCalibrationCast(): SequenceTarget[] {
  return [
    { id: 'catPaths', truth: 'catalan',  terms: [1, 2, 5, 14, 42, 132, 429, 1430] },
    { id: 'catTrees', truth: 'catalan',  terms: [1, 2, 5, 14, 42, 132, 429, 1430] },
    { id: 'bell',     truth: 'bell',     terms: [1, 2, 5, 15, 52, 203, 877, 4140] },
    { id: 'pow2',     truth: 'powers2',  terms: [1, 2, 4, 8, 16, 32, 64, 128] },
    { id: 'moser',    truth: 'moser',    terms: [1, 2, 4, 8, 16, 31, 57, 99] },
    { id: 'fibTile',  truth: 'fibshape', terms: [1, 2, 3, 5, 8, 13, 21, 34] },
    { id: 'fibComp',  truth: 'fibshape', terms: [1, 2, 3, 5, 8, 13, 21, 34] },
    { id: 'lucas',    truth: 'lucas',    terms: [2, 1, 3, 4, 7, 11, 18, 29] },
  ];
}

// ---------------------------------------------------------------------------
// Probes: firstK term windows. Cost grows with K (more terms = more work to
// compute/verify in the real world). The adaptive loop is v3's shape.
// ---------------------------------------------------------------------------
type SequenceProbe = { name: string; cost: number; observedTermCount: number };
const SEQUENCE_PROBES: SequenceProbe[] = [
  { name: 'first3', cost: 1, observedTermCount: 3 },
  { name: 'first5', cost: 2, observedTermCount: 5 },
  { name: 'first6', cost: 3, observedTermCount: 6 },
];
const probeSignature = (target: SequenceTarget, probe: SequenceProbe): string =>
  target.terms.slice(0, probe.observedTermCount).join(',');

function clustersFor(cast: SequenceTarget[], appliedProbes: SequenceProbe[]): SequenceTarget[][] {
  const clustersBySignature: Record<string, SequenceTarget[]> = {};
  for (const target of cast) {
    const signatureKey = appliedProbes.map(probe => probe.name + '=' + probeSignature(target, probe)).join('§');
    (clustersBySignature[signatureKey] || (clustersBySignature[signatureKey] = [])).push(target);
  }
  return Object.values(clustersBySignature);
}
const countSuspectPairs = (clusterList: SequenceTarget[][]): number =>
  clusterList.reduce((pairSum, cluster) => pairSum + cluster.length * (cluster.length - 1) / 2, 0);
function runAdaptive(cast: SequenceTarget[], probeMenu: SequenceProbe[]):
  { clusters: SequenceTarget[][]; appliedProbes: SequenceProbe[]; probeCost: number } {
  const appliedProbes: SequenceProbe[] = [], unappliedProbes = probeMenu.slice();
  let currentClusters = clustersFor(cast, appliedProbes);
  let suspectPairs = countSuspectPairs(currentClusters);
  while (unappliedProbes.length) {
    let bestCandidate: { probe: SequenceProbe; ratio: number; idx: number } | null = null;
    for (let i = 0; i < unappliedProbes.length; i++) {
      const hypotheticalPairs = countSuspectPairs(clustersFor(cast, [...appliedProbes, unappliedProbes[i]]));
      const gain = suspectPairs - hypotheticalPairs, ratio = gain / unappliedProbes[i].cost;
      if (gain > 0 && (bestCandidate === null || ratio > bestCandidate.ratio))
        bestCandidate = { probe: unappliedProbes[i], ratio, idx: i };
    }
    if (!bestCandidate) break;
    appliedProbes.push(bestCandidate.probe); unappliedProbes.splice(bestCandidate.idx, 1);
    currentClusters = clustersFor(cast, appliedProbes);
    suspectPairs = countSuspectPairs(currentClusters);
  }
  return { clusters: currentClusters, appliedProbes,
    probeCost: appliedProbes.reduce((costSum, probe) => costSum + probe.cost, 0) };
}

// ---------------------------------------------------------------------------
// Confidence — census null when a row exists, loud uniform fallback otherwise
// ---------------------------------------------------------------------------
type ClusterConfidence = {
  memberIds: string[]; observedRunKey: string;
  nullModel: 'oeis-census' | 'uniform-fallback'; evidenceBits: number; band: string;
};
function uniformNullBits(observedTerms: number[]): number {
  return observedTerms.reduce((bitSum, term) => bitSum + Math.log2(Math.max(2, Math.abs(term))), 0);
}
function clusterConfidence(cluster: SequenceTarget[], appliedProbes: SequenceProbe[], census: Census | null): ClusterConfidence {
  const observedTermCount = Math.max(...appliedProbes.map(probe => probe.observedTermCount));
  const observedTerms = cluster[0].terms.slice(0, observedTermCount); // members agree by construction
  const observedRunKey = observedTerms.join(',');
  let nullModel: ClusterConfidence['nullModel'] = 'uniform-fallback';
  let evidenceBits: number;
  if (census && observedRunKey in census.runs && census.runs[observedRunKey] > 0) {
    nullModel = 'oeis-census';
    evidenceBits = Math.log2(census.totalSequences / census.runs[observedRunKey]);
  } else {
    evidenceBits = uniformNullBits(observedTerms);
    recordCensusGap(observedRunKey);
  }
  // band thresholds are demo numbers (same as v8) — flagged, not gospel
  const band = evidenceBits >= 12 ? 'STRONG (rare run)' : evidenceBits >= 8 ? 'MODERATE' : 'WEAK (common run)';
  return { memberIds: cluster.map(member => member.id).sort(), observedRunKey, nullModel, evidenceBits, band };
}

// ---------------------------------------------------------------------------
// THE RUN — budget menu (the v3 trap LIVES) then full menu (trap dies),
// confidence census-priced in both
// ---------------------------------------------------------------------------
function reportRun(runLabel: string, cast: SequenceTarget[], probeMenu: SequenceProbe[], census: Census | null):
  ClusterConfidence[] {
  const adaptiveRun = runAdaptive(cast, probeMenu);
  console.log(`\n${runLabel} — probes bought: ${adaptiveRun.appliedProbes.map(probe => probe.name).join(' -> ')} (cost ${adaptiveRun.probeCost})`);
  const multiMemberConfidences: ClusterConfidence[] = [];
  for (const cluster of adaptiveRun.clusters) {
    if (cluster.length < 2) continue;
    const confidence = clusterConfidence(cluster, adaptiveRun.appliedProbes, census);
    multiMemberConfidences.push(confidence);
    const isTrueCluster = new Set(cluster.map(member => member.truth)).size === 1;
    console.log(`  {${confidence.memberIds.join(',')}} truth=${isTrueCluster ? 'TRUE' : 'FALSE-MERGE'}`);
    console.log(`    observed run [${confidence.observedRunKey}]  null=${confidence.nullModel}`
      + `  bits=${confidence.evidenceBits.toFixed(1)}  -> ${confidence.band}`
      + (confidence.nullModel === 'uniform-fallback' ? '   << GAP recorded in wanted-prefixes.json' : ''));
  }
  return multiMemberConfidences;
}

function main(): void {
  const census = loadCensus();
  console.log('EQUIVALENCE ENGINE v9 — census-driven confidence, ' + new Date().toISOString());
  console.log(census
    ? `census loaded: ${Object.keys(census.runs).length} runs, total ${census.totalSequences.toLocaleString()} (fetched ${census.fetchedAtIso.slice(0, 10)})`
    : 'NO census file — every cluster will use the uniform fallback and record a gap');

  const cast = buildCalibrationCast();
  const budgetMenu = SEQUENCE_PROBES.filter(probe => probe.name !== 'first6');
  const budgetConfidences = reportRun('BUDGET MENU (first3+first5): the v3 Moser trap LIVES', cast, budgetMenu, census);
  const fullConfidences = reportRun('FULL MENU (+first6): the trap dies on the 31', cast, SEQUENCE_PROBES, census);

  // the comparison that upgrades v3's honest fail — only meaningful census-backed
  const trapCluster = budgetConfidences.find(confidence => confidence.memberIds.includes('moser'));
  const familyCluster = budgetConfidences.find(confidence => confidence.memberIds.includes('catPaths'));
  if (trapCluster && familyCluster && trapCluster.nullModel === 'oeis-census' && familyCluster.nullModel === 'oeis-census') {
    const oddsGap = Math.pow(2, familyCluster.evidenceBits - trapCluster.evidenceBits);
    console.log(`\nTHE v3 HONEST-FAIL, REVISITED (same budget, census null):`);
    console.log(`  trap   {${trapCluster.memberIds.join(',')}}: ${trapCluster.evidenceBits.toFixed(1)} bits — its bait is a 1-in-${census ? Math.round(census.totalSequences / census.runs[trapCluster.observedRunKey]) : 0} run among named sequences`);
    console.log(`  family {${familyCluster.memberIds.join(',')}}: ${familyCluster.evidenceBits.toFixed(1)} bits — x${oddsGap.toFixed(0)} odds apart where uniform digits saw x6`);
    console.log(`  STILL TRUE (report it): at 5 observed terms the trap is not WEAK-banded —`);
    console.log(`  small evidence stays small; the census prices it honestly, it does not rescue it.`);
    if (trapCluster.evidenceBits >= familyCluster.evidenceBits)
      throw new Error('census null failed to rank the trap below the family — investigate');
  } else {
    console.log(`\ncensus rows missing for the headline comparison — run:  node oeis-census-fetch.mjs   then re-run v9`);
  }
  const fallbackCount = [...budgetConfidences, ...fullConfidences].filter(confidence => confidence.nullModel === 'uniform-fallback').length;
  console.log(`\nnull-model usage: ${budgetConfidences.length + fullConfidences.length} clusters priced, ${fallbackCount} on uniform fallback (gaps recorded)`);
}

main();
