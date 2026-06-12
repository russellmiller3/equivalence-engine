/* ============================================================================
   EQUIVALENCE ENGINE v10 — KNOT DOMAIN ADDED (Rung 4 gauntlet, first truly
   un-curated cast: the Rolfsen table through 8 crossings = 35 prime knots).
   ----------------------------------------------------------------------------
   The knots are read from knot-census.json (fetched from katlas.org, 2026-06-11).
   Probes: crossing number, determinant, signature, Alexander coefficient vector,
   Jones coefficient vector. All 35 Rolfsen knots are distinct ★ — so soundness
   is measured by whether the engine's probes correctly keep all 35 separated
   and what probe economy it achieves.

   Also tests a TRAP: 3_1 and 8_19 share determinant=3. 5_1 and knot via same
   determinant=5 ties with 4_1. Known Alexander coincidences: 6_2 shares with
   ...several. The question: does the adaptive engine buy the right probes to
   split all known coincidences?

   Run: node equivalence-engine-v10.ts
   ============================================================================ */

import { readFileSync, existsSync } from 'node:fs';

// ---------------------------------------------------------------------------
// Parse knot-census.json into typed objects
// ---------------------------------------------------------------------------

type KnotRecord = {
  name: string;           // e.g. "3_1"
  crossingNumber: number; // parsed from name
  determinant: number;
  signature: number;
  alexanderRaw: string;   // raw <math>...</math> from katlas
  jonesRaw: string;
};

function parseKnotCensus(): KnotRecord[] | null {
  const censusPath = new URL('./knot-census.json', import.meta.url);
  if (!existsSync(censusPath)) {
    console.error('knot-census.json missing — run: node knot-census-fetch.mjs');
    return null;
  }
  const census = JSON.parse(readFileSync(censusPath, 'utf8'));
  const knots: KnotRecord[] = [];
  for (const [name, fields] of Object.entries(census.knots) as [string, any][]) {
    const crossingMatch = name.match(/^(\d+)_/);
    if (!crossingMatch) continue;
    knots.push({
      name,
      crossingNumber: parseInt(crossingMatch[1], 10),
      determinant: parseInt(fields.Determinant, 10),
      signature: parseInt(fields.Signature, 10),
      alexanderRaw: fields.Alexander_Polynomial || '',
      jonesRaw: fields.Jones_Polynomial || '',
    });
  }
  return knots.sort((a, b) => a.crossingNumber - b.crossingNumber || a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------------------
// Polynomial parser: extract sorted coefficient vector from LaTeX-ish
// e.g. "<math>- q^{-4} + q^{-3} + q^{-1} </math>" → [[-4,-1],[-3,1],[-1,1]]
//      "<math>t^2+ t^{-2} -t- t^{-1} +1</math>" → [[-2,1],[-1,-1],[0,1],[1,-1],[2,1]]
// Returns sorted by exponent ascending, as a canonical string.
// ---------------------------------------------------------------------------

function parsePolynomialCoeffs(raw: string): string {
  // strip <math> tags
  let inner = raw.replace(/<\/?math>/g, '').replace(/\s+/g, ' ');
  // normalize subtraction: " - " → " + -"
  inner = inner.replace(/ - /g, ' + -');
  // split on " + "
  const termList = inner.split('+').map(term => term.trim()).filter(term => term !== '');
  const exponentMap = new Map<number, number>();
  for (const term of termList) {
    // term like "- q^{-4}" or "q^{-4}" or "2 q^{-3}" or "-t" or "5" or "2"
    let coeff = 1;
    let exp = 0;
    const termClean = term.replace(/\s/g, '');
    if (termClean === '') continue;
    // match: optional sign/number, then optional variable with optional exponent
    // pattern: (coeff) (var)^{exponent} or (coeff) or (var)^{exponent}
    const match = termClean.match(/^(-?\d*)(q|t)?(\^?\{?(-?\d+)\}?)?$/);
    if (match) {
      if (match[1] === '-' || match[1] === '') {
        coeff = match[1] === '-' ? -1 : 1;
      } else {
        coeff = parseInt(match[1], 10);
      }
      if (match[2]) {
        // there's a variable
        exp = match[4] ? parseInt(match[4], 10) : 1;
      } else {
        // constant term
        exp = 0;
      }
    } else {
      // fallback: try simpler parse
      continue;
    }
    exponentMap.set(exp, (exponentMap.get(exp) || 0) + coeff);
  }
  // Build sorted coefficient list: [exp, coeff] pairs, exp ascending
  const sorted = [...exponentMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([exp, coeff]) => `${exp}:${coeff}`);
  return sorted.join(';');
}

// ---------------------------------------------------------------------------
// PROBES for knot domain
// ---------------------------------------------------------------------------

type Probe = {
  name: string;
  cost: number;
  domain: string; // 'all' | 'knot' — for applicability masking
  compute: (knot: KnotRecord) => string;
};

const KNOT_PROBES: Probe[] = [
  {
    name: 'crossingNumber', cost: 1, domain: 'knot',
    compute: (k: KnotRecord) => `${k.crossingNumber}`,
  },
  {
    name: 'determinant', cost: 1, domain: 'knot',
    compute: (k: KnotRecord) => `${k.determinant}`,
  },
  {
    name: 'signature', cost: 1, domain: 'knot',
    compute: (k: KnotRecord) => `${k.signature}`,
  },
  {
    name: 'alexanderCoeffs', cost: 3, domain: 'knot',
    compute: (k: KnotRecord) => parsePolynomialCoeffs(k.alexanderRaw),
  },
  {
    name: 'jonesCoeffs', cost: 5, domain: 'knot',
    compute: (k: KnotRecord) => parsePolynomialCoeffs(k.jonesRaw),
  },
];

// ---------------------------------------------------------------------------
// Generic adaptive engine (domain-agnostic)
// ---------------------------------------------------------------------------

function signatureFor(knot: KnotRecord, probes: Probe[]): string {
  return probes.map(probe => `${probe.name}=${probe.compute(knot)}`).join('§');
}

function clustersFor(knots: KnotRecord[], probes: Probe[]): KnotRecord[][] {
  const map: Record<string, KnotRecord[]> = {};
  for (const knot of knots) {
    const sig = signatureFor(knot, probes);
    (map[sig] || (map[sig] = [])).push(knot);
  }
  return Object.values(map);
}

function countSuspectPairs(clusters: KnotRecord[][]): number {
  let pairs = 0;
  for (const cluster of clusters) pairs += cluster.length * (cluster.length - 1) / 2;
  return pairs;
}

function runAdaptive(
  cast: KnotRecord[],
  probeMenu: Probe[],
): { clusters: KnotRecord[][]; applied: Probe[]; totalCost: number; auditLog: string[] } {
  const applied: Probe[] = [];
  const remaining = probeMenu.slice();
  let currentClusters = clustersFor(cast, applied);
  let suspectPairs = countSuspectPairs(currentClusters);
  const auditLog: string[] = [];
  auditLog.push(`START: ${suspectPairs} suspect pairs (${currentClusters.length} clusters from ${cast.length} objects)`);

  while (remaining.length > 0) {
    let best: { probe: Probe; gain: number; ratio: number; idx: number } | null = null;
    for (let i = 0; i < remaining.length; i++) {
      const hypothetical = clustersFor(cast, [...applied, remaining[i]]);
      const gain = suspectPairs - countSuspectPairs(hypothetical);
      const ratio = gain / remaining[i].cost;
      if (gain > 0 && (best === null || ratio > best.ratio)) {
        best = { probe: remaining[i], gain, ratio, idx: i };
      }
    }
    if (!best) {
      auditLog.push(`STOP: no remaining probe splits any cluster further`);
      break;
    }
    const probe = best.probe;
    applied.push(probe);
    remaining.splice(best.idx, 1);
    const prevPairs = suspectPairs;
    currentClusters = clustersFor(cast, applied);
    suspectPairs = countSuspectPairs(currentClusters);
    auditLog.push(
      `BOUGHT ${probe.name} (cost ${probe.cost}, gain ${best.gain}, ratio ${best.ratio.toFixed(1)})` +
      ` — ${prevPairs}→${suspectPairs} suspect pairs, ${currentClusters.length} clusters`,
    );
  }
  const totalCost = applied.reduce((s, probe) => s + probe.cost, 0);
  return { clusters: currentClusters, applied, totalCost, auditLog };
}

// ---------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------

function analyzeKnotClusters(clusters: KnotRecord[][]): {
  totalClusters: number;
  singletonCount: number;
  multiCount: number;
  largestSize: number;
  falseMergePairs: number;
} {
  let singletonCount = 0, multiCount = 0, largestSize = 0;
  for (const cluster of clusters) {
    if (cluster.length === 1) singletonCount++;
    else { multiCount++; largestSize = Math.max(largestSize, cluster.length); }
  }
  // ground truth: all 35 Rolfsen knots are distinct
  const falseMergePairs = clusters.reduce((sum, c) => sum + c.length * (c.length - 1) / 2, 0);
  return { totalClusters: clusters.length, singletonCount, multiCount, largestSize, falseMergePairs };
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------

function main(): void {
  console.log('═'.repeat(70));
  console.log('EQUIVALENCE ENGINE v10 — KNOT DOMAIN GAUNTLET');
  console.log(`Run: ${new Date().toISOString()}`);
  console.log('═'.repeat(70));

  const knots = parseKnotCensus();
  if (!knots) { process.exit(1); }

  console.log(`\nLoaded ${knots.length} knots from knot-census.json`);
  console.log(`Crossings: 3–8   Invariants: Determinant, Signature, Alexander, Jones`);
  console.log(`Ground truth: all ${knots.length} Rolfsen knots are distinct ★`);

  // -----------------------------------------------------------------------
  // PHASE 1: Run each probe individually to see discrimination power
  // -----------------------------------------------------------------------
  console.log(`\n─── PHASE 1: Single-probe discrimination ───`);
  for (const probe of KNOT_PROBES) {
    const singleClusters = clustersFor(knots, [probe]);
    const stats = analyzeKnotClusters(singleClusters);
    console.log(
      `  ${probe.name.padEnd(18)} cost=${probe.cost}  → ${stats.totalClusters} clusters,` +
      ` ${stats.falseMergePairs} false-merge pairs, largest=${stats.largestSize}`,
    );
  }

  // -----------------------------------------------------------------------
  // PHASE 2: Adaptive engine run
  // -----------------------------------------------------------------------
  console.log(`\n─── PHASE 2: Adaptive probe selection ───`);
  const result = runAdaptive(knots, KNOT_PROBES);
  for (const line of result.auditLog) console.log(`  ${line}`);
  const finalStats = analyzeKnotClusters(result.clusters);

  console.log(`\n─── FINAL VERDICT ───`);
  console.log(`  Total probe cost: ${result.totalCost} of ${KNOT_PROBES.reduce((s,p) => s+p.cost, 0)} available`);
  console.log(`  Clusters: ${finalStats.totalClusters} (truth: ${knots.length})`);
  console.log(`  False merges: ${finalStats.falseMergePairs}`);
  console.log(`  SOUND: ${finalStats.falseMergePairs === 0 ? 'YES ✓ — all 35 knots separated' : `NO ✗ — ${finalStats.falseMergePairs} false-merge pairs remain`}`);
  console.log(`  Brute cost (all probes): ${KNOT_PROBES.reduce((s,p) => s+p.cost, 0)}`);
  console.log(`  Savings: ${((1 - result.totalCost / KNOT_PROBES.reduce((s,p) => s+p.cost, 0)) * 100).toFixed(0)}%`);

  // Show the surviving multi-member clusters (if any false merges)
  if (finalStats.falseMergePairs > 0) {
    console.log(`\n─── FALSE-MERGE CLUSTERS (if any) ───`);
    for (const cluster of result.clusters) {
      if (cluster.length > 1) {
        console.log(`  {${cluster.map(k => k.name).join(', ')}}`);
        console.log(`    det=${cluster.map(k => k.determinant).join(',')}  sig=${cluster.map(k => k.signature).join(',')}`);
        console.log(`    alex=${cluster.map(k => k.alexanderRaw).join(' | ')}`);
        console.log(`    jones=${cluster.map(k => k.jonesRaw).join(' | ')}`);
      }
    }
  }

  // -----------------------------------------------------------------------
  // PHASE 3: Probe audition — which probes would the engine buy in what order?
  // -----------------------------------------------------------------------
  console.log(`\n─── PHASE 3: Probe economy audit ───`);
  console.log(`  Unused probes (${KNOT_PROBES.length - result.applied.length}):`);
  const unused = KNOT_PROBES.filter(p => !result.applied.includes(p));
  if (unused.length === 0) {
    console.log(`    (none — engine had to buy everything to separate all knots)`);
  } else {
    for (const probe of unused) {
      console.log(`    ${probe.name} (cost ${probe.cost}) — never needed`);
    }
  }

  // -----------------------------------------------------------------------
  // PHASE 4: Interesting coincidences
  // -----------------------------------------------------------------------
  console.log(`\n─── PHASE 4: Known coincidences (sanity) ───`);
  // determinant ties
  const detGroups = new Map<number, KnotRecord[]>();
  for (const k of knots) {
    const arr = detGroups.get(k.determinant) || [];
    arr.push(k);
    detGroups.set(k.determinant, arr);
  }
  console.log(`  Determinant alone: ${detGroups.size} distinct values`);
  const detTies = [...detGroups.values()].filter(g => g.length > 1).sort((a, b) => b.length - a.length);
  for (const group of detTies.slice(0, 5)) {
    console.log(`    det=${group[0].determinant} → {${group.map(k => k.name).join(', ')}} (${group.length} knots)`);
  }

  // Which probe kills the biggest tie?
  console.log(`\n  Tie-killer audit (determinant groups > 1):`);
  for (const group of detTies.slice(0, 3)) {
    const det = group[0].determinant;
    for (const probe of KNOT_PROBES) {
      if (probe.name === 'determinant') continue;
      const subClusters = clustersFor(group, [probe]);
      if (subClusters.length === group.length) {
        console.log(`    det=${det} {${group.map(k => k.name).join(',')}} — SPLIT by ${probe.name}`);
        break;
      }
    }
  }

  // Signature distinction: 4_1 signature=0, 5_1 signature=-4 — mirrors
  console.log(`\n  Chiral pairs (same |signature| different unless 0):`);
  const sigPairs: string[] = [];
  for (let i = 0; i < knots.length; i++) {
    for (let j = i + 1; j < knots.length; j++) {
      if (knots[i].crossingNumber !== knots[j].crossingNumber) continue;
      // same crossing number, different knot index, one is mirror of another?
      // Not exactly, but check: same determinant, opposite signature
      if (knots[i].determinant === knots[j].determinant && knots[i].signature === -knots[j].signature) {
        sigPairs.push(`${knots[i].name}/${knots[j].name} (det=${knots[i].determinant}, sig=±${Math.abs(knots[i].signature)})`);
      }
    }
  }
  if (sigPairs.length > 0) {
    for (const pair of sigPairs) console.log(`    ${pair}`);
  } else {
    console.log(`    (no mirror pairs within the Rolfsen table — mirrors not tabulated separately)`);
  }

  console.log(`\n${'═'.repeat(70)}`);
  console.log(`v10 complete. Knot domain: ${finalStats.falseMergePairs === 0 ? 'PASSED' : 'FAILED'} soundness.`);
  console.log(`╚`.repeat(70));
}

main();
