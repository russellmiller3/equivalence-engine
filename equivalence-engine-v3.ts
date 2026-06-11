/* ============================================================================
   EQUIVALENCE ENGINE v3 — CALIBRATED CONFIDENCE (Rung 3)
   ----------------------------------------------------------------------------
   New over v2 (cross-domain):
   - Every conjectured cluster now ships with EVIDENCE BITS — an explicit,
     auditable "how unlikely is this much agreement by chance?" number:
       * empiricalBits: for each probe the cluster survived (applied OR
         auditioned-with-zero-gain at stop), -log2(fraction of cast pairs that
         agree on that probe). Bayes-factor logic: invariants are SOUND, so
         P(agree | truly equivalent) = 1; the only error direction is false
         merge, so the agreement rate under "not equivalent" is what matters.
         Summing assumes probe independence — OVERCOUNTS when probes correlate,
         so we also report the conservative single-best-probe floor.
       * valueBits (term-probes only): MDL/digits-of-agreement model — agreeing
         on a term of magnitude v is worth ~log2(v) bits against a uniform-
         digits null. Model-dependent; reported separately, never silently mixed.
   - Trapped-toys verification: the v1 cospectral cast (Schwenk STAR vs C4+K1,
     same-degree C6 vs 2xC3) PLUS the classic Moser circle-regions sequence
     (1,2,4,8,16,31,...) seeded against powers of 2 — mathematics' most famous
     "looks like an arch, is a pencil."
   - CALIBRATION TEST (the Rung-3 gate): every PLANTED false-merge cluster must
     score BELOW every true cluster. Measured, not asserted.
   HONESTY: cast-empirical bits saturate at log2(#pairs in cast) per probe
   (~6 bits for 12 objects) — small casts cannot certify big claims. valueBits
   escape the cap but buy that with a null-model assumption. Both are printed.
   Run: node equivalence-engine-v3.ts
   ============================================================================ */

// ---------------------------------------------------------------------------
// Eigensolver + graph helpers (as v1/v2)
// ---------------------------------------------------------------------------
function eigenvalues(symMatrix: number[][]): number[] {
  const matrixSize = symMatrix.length;
  const workMatrix = symMatrix.map(row => row.slice());
  for (let sweep = 0; sweep < 100; sweep++) {
    let offDiagonalMass = 0;
    for (let pivotRow = 0; pivotRow < matrixSize; pivotRow++)
      for (let pivotCol = pivotRow + 1; pivotCol < matrixSize; pivotCol++)
        offDiagonalMass += workMatrix[pivotRow][pivotCol] ** 2;
    if (offDiagonalMass < 1e-18) break;
    for (let pivotRow = 0; pivotRow < matrixSize; pivotRow++)
      for (let pivotCol = pivotRow + 1; pivotCol < matrixSize; pivotCol++) {
        if (Math.abs(workMatrix[pivotRow][pivotCol]) < 1e-15) continue;
        const theta = (workMatrix[pivotCol][pivotCol] - workMatrix[pivotRow][pivotRow]) / (2 * workMatrix[pivotRow][pivotCol]);
        const tangent = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const cosine = 1 / Math.sqrt(tangent * tangent + 1), sine = tangent * cosine;
        for (let i = 0; i < matrixSize; i++) {
          const entryRowSide = workMatrix[i][pivotRow], entryColSide = workMatrix[i][pivotCol];
          workMatrix[i][pivotRow] = cosine * entryRowSide - sine * entryColSide;
          workMatrix[i][pivotCol] = sine * entryRowSide + cosine * entryColSide;
        }
        for (let i = 0; i < matrixSize; i++) {
          const entryRowSide = workMatrix[pivotRow][i], entryColSide = workMatrix[pivotCol][i];
          workMatrix[pivotRow][i] = cosine * entryRowSide - sine * entryColSide;
          workMatrix[pivotCol][i] = sine * entryRowSide + cosine * entryColSide;
        }
      }
  }
  return workMatrix.map((row, i) => row[i]).sort((x, y) => x - y);
}
function graphFromEdges(vertexCount: number, edgeList: [number, number][]): number[][] {
  const adjacency = Array.from({ length: vertexCount }, () => new Array(vertexCount).fill(0));
  for (const [fromVertex, toVertex] of edgeList) { adjacency[fromVertex][toVertex] = 1; adjacency[toVertex][fromVertex] = 1; }
  return adjacency;
}
function relabelGraph(adjacency: number[][], newLabelOf: number[]): number[][] {
  const vertexCount = adjacency.length;
  const relabeled = Array.from({ length: vertexCount }, () => new Array(vertexCount).fill(0));
  for (let i = 0; i < vertexCount; i++) for (let j = 0; j < vertexCount; j++)
    relabeled[newLabelOf[i]][newLabelOf[j]] = adjacency[i][j];
  return relabeled;
}
function triangleCount(adjacency: number[][]): number {
  const vertexCount = adjacency.length;
  let closedTriples = 0;
  for (let i = 0; i < vertexCount; i++) for (let j = 0; j < vertexCount; j++) for (let k = 0; k < vertexCount; k++)
    closedTriples += adjacency[i][j] * adjacency[j][k] * adjacency[k][i];
  return closedTriples / 6;
}

// ---------------------------------------------------------------------------
// Sequence generators (different algorithms = the costume)
// ---------------------------------------------------------------------------
const SEQ_LENGTH = 12;
function catalanViaFormula(): number[] {
  const catalanTerms: number[] = [];
  for (let termIdx = 0; termIdx < SEQ_LENGTH; termIdx++) {
    let binomialAccumulator = 1;
    for (let k = 0; k < termIdx; k++) binomialAccumulator = binomialAccumulator * (2 * termIdx - k) / (k + 1);
    catalanTerms.push(Math.round(binomialAccumulator / (termIdx + 1)));
  }
  return catalanTerms;
}
function catalanViaConvolution(): number[] {
  const catalanTerms = [1];
  for (let termIdx = 0; termIdx < SEQ_LENGTH - 1; termIdx++) {
    let convolutionSum = 0;
    for (let i = 0; i <= termIdx; i++) convolutionSum += catalanTerms[i] * catalanTerms[termIdx - i];
    catalanTerms.push(convolutionSum);
  }
  return catalanTerms;
}
function fibonacciIterative(): number[] {
  const fibTerms = [1, 1];
  while (fibTerms.length < SEQ_LENGTH) fibTerms.push(fibTerms[fibTerms.length - 1] + fibTerms[fibTerms.length - 2]);
  return fibTerms;
}
function lucasNumbers(): number[] {
  const lucasTerms = [2, 1];
  while (lucasTerms.length < SEQ_LENGTH) lucasTerms.push(lucasTerms[lucasTerms.length - 1] + lucasTerms[lucasTerms.length - 2]);
  return lucasTerms;
}
function powersOf2ViaShift(): number[] {
  return Array.from({ length: SEQ_LENGTH }, (_, termIdx) => 1 << termIdx);
}
function powersOf2ViaSubsetBrute(): number[] {
  return Array.from({ length: SEQ_LENGTH }, (_, termIdx) => {
    if (termIdx > 10) return 2 ** termIdx;
    let subsetCount = 0;
    for (let subsetMask = 0; subsetMask < (1 << termIdx); subsetMask++) subsetCount++;
    return subsetCount;
  });
}
/* Moser's circle-division: max regions from chords between n points on a circle.
   = C(n,4) + C(n,2) + 1.  Starts 1,2,4,8,16 — then 31. THE famous pencil. */
function circleRegions(): number[] {
  const choose = (n: number, k: number): number => {
    let binomial = 1;
    for (let i = 0; i < k; i++) binomial = binomial * (n - i) / (i + 1);
    return Math.round(binomial);
  };
  return Array.from({ length: SEQ_LENGTH }, (_, termIdx) => {
    const pointCount = termIdx + 1;
    return choose(pointCount, 4) + choose(pointCount, 2) + 1;
  });
}
function factorials(): number[] {
  const factorialTerms = [1];
  while (factorialTerms.length < SEQ_LENGTH) factorialTerms.push(factorialTerms.length * factorialTerms[factorialTerms.length - 1]);
  return factorialTerms;
}

// ---------------------------------------------------------------------------
// Engine core (as v2) + confidence module (NEW)
// ---------------------------------------------------------------------------
type Domain = 'graph' | 'seq';
type ProofTarget = {
  id: string; domain: Domain; def: string;
  proofCost: number; truth: string;
  adjacency?: number[][]; seqTerms?: number[];
};
type Probe = {
  name: string; cost: number;
  appliesTo: (target: ProofTarget) => boolean;
  sig: (target: ProofTarget) => string;
  /* for valueBits: which numeric values does agreement on this probe pin down? */
  agreedValues?: (target: ProofTarget) => number[];
};

const GRAPH_PROBES: Probe[] = [
  { name: 'vertexCount', cost: 1,  appliesTo: target => target.domain === 'graph',
    sig: target => '' + target.adjacency!.length },
  { name: 'edgeCount',   cost: 1,  appliesTo: target => target.domain === 'graph',
    sig: target => '' + target.adjacency!.flat().reduce((edgeSum, cell) => edgeSum + cell, 0) / 2 },
  { name: 'degreeSeq',   cost: 2,  appliesTo: target => target.domain === 'graph',
    sig: target => target.adjacency!.map(row => row.reduce((degreeSum, cell) => degreeSum + cell, 0)).sort((x, y) => y - x).join('.') },
  { name: 'triangleCnt', cost: 3,  appliesTo: target => target.domain === 'graph',
    sig: target => '' + triangleCount(target.adjacency!) },
  { name: 'spectrum',    cost: 10, appliesTo: target => target.domain === 'graph',
    sig: target => eigenvalues(target.adjacency!).map(ev => (Math.abs(ev) < 1e-9 ? 0 : ev).toFixed(2)).join(',') },
];
const firstTermsProbe = (termCount: number, cost: number): Probe => ({
  name: 'first' + termCount, cost,
  appliesTo: target => target.domain === 'seq',
  sig: target => target.seqTerms!.slice(0, termCount).join(','),
  agreedValues: target => target.seqTerms!.slice(0, termCount),
});
const SEQ_PROBES: Probe[] = [
  firstTermsProbe(3, 1),
  firstTermsProbe(5, 2),
  firstTermsProbe(10, 3),
  { name: 'parity',      cost: 2, appliesTo: target => target.domain === 'seq',
    sig: target => target.seqTerms!.slice(0, 10).map(term => term % 2).join('') },
  { name: 'growthRatio', cost: 3, appliesTo: target => target.domain === 'seq',
    sig: target => (target.seqTerms![SEQ_LENGTH - 1] / target.seqTerms![SEQ_LENGTH - 2]).toFixed(3) },
];

function clustersFor(cast: ProofTarget[], appliedProbes: Probe[]): ProofTarget[][] {
  const clustersBySignature: Record<string, ProofTarget[]> = {};
  for (const target of cast) {
    const signatureKey = appliedProbes
      .map(probe => probe.appliesTo(target) ? probe.name + '=' + probe.sig(target) : probe.name + '=n/a')
      .join('§');
    (clustersBySignature[signatureKey] || (clustersBySignature[signatureKey] = [])).push(target);
  }
  return Object.values(clustersBySignature);
}
const countSuspectPairs = (clusterList: ProofTarget[][]): number =>
  clusterList.reduce((pairSum, cluster) => pairSum + cluster.length * (cluster.length - 1) / 2, 0);

function runAdaptive(cast: ProofTarget[], probeMenu: Probe[]): { appliedProbes: Probe[]; clusters: ProofTarget[][]; probeCost: number } {
  const appliedProbes: Probe[] = [], unappliedProbes = probeMenu.slice();
  let currentClusters = clustersFor(cast, appliedProbes);
  let suspectPairs = countSuspectPairs(currentClusters);
  while (unappliedProbes.length) {
    let bestCandidate: { probe: Probe; ratio: number; idx: number } | null = null;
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
  return { appliedProbes, clusters: currentClusters,
    probeCost: appliedProbes.reduce((costSum, probe) => costSum + probe.cost, 0) };
}

// --------------------------- CONFIDENCE (NEW) ------------------------------
type ClusterConfidence = {
  memberIds: string[];
  survivedProbes: string[];        // applicable menu probes the cluster agrees on at stop
  empiricalBits: number;           // sum of -log2(cast agreement rate), independence assumed
  bestSingleProbeBits: number;     // conservative floor (no independence assumption)
  valueBits: number;               // MDL digits-of-agreement (term probes only; model-dependent)
  band: 'WEAK (pencil-risk)' | 'MODERATE' | 'STRONG (arch-like)';
};
/* A cluster "survives" a probe if the probe applies to all members and all
   members agree on it — at the adaptive stop this holds for every applicable
   menu probe (applied ones by construction; unapplied ones split nothing). */
function clusterConfidence(cast: ProofTarget[], cluster: ProofTarget[], probeMenu: Probe[]): ClusterConfidence {
  const survivedProbes: string[] = [];
  let empiricalBits = 0, bestSingleProbeBits = 0, valueBits = 0;
  for (const probe of probeMenu) {
    if (!cluster.every(member => probe.appliesTo(member))) continue;
    const memberSigs = new Set(cluster.map(member => probe.sig(member)));
    if (memberSigs.size > 1) continue; // cluster does NOT agree (only possible pre-stop)
    survivedProbes.push(probe.name);
    // cast-wide agreement rate among pairs where the probe applies
    const applicableTargets = cast.filter(target => probe.appliesTo(target));
    let agreeingPairs = 0, applicablePairs = 0;
    for (let i = 0; i < applicableTargets.length; i++)
      for (let j = i + 1; j < applicableTargets.length; j++) {
        applicablePairs++;
        if (probe.sig(applicableTargets[i]) === probe.sig(applicableTargets[j])) agreeingPairs++;
      }
    if (applicablePairs === 0) continue;
    // +1 smoothing so a probe nothing else agrees on stays finite
    const agreementRate = Math.max(agreeingPairs, 1) / applicablePairs;
    const probeBits = -Math.log2(agreementRate);
    empiricalBits += probeBits;
    bestSingleProbeBits = Math.max(bestSingleProbeBits, probeBits);
    if (probe.agreedValues) {
      const pinnedValues = probe.agreedValues(cluster[0]);
      const probeValueBits = pinnedValues.reduce((bitSum, pinnedValue) => bitSum + Math.log2(Math.max(2, Math.abs(pinnedValue))), 0);
      valueBits = Math.max(valueBits, probeValueBits); // first10 subsumes first5 subsumes first3 — take max, don't double count
    }
  }
  const band = empiricalBits < 3 ? 'WEAK (pencil-risk)' : empiricalBits < 8 ? 'MODERATE' : 'STRONG (arch-like)';
  return { memberIds: cluster.map(member => member.id).sort(), survivedProbes, empiricalBits, bestSingleProbeBits, valueBits, band };
}

// ---------------------------------------------------------------------------
// EXPERIMENT C — trapped graph cast (v1's maze: cospectral + same-degree traps)
// ---------------------------------------------------------------------------
function trappedGraphCast(): ProofTarget[] {
  const starGraph = graphFromEdges(5, [[0, 1], [0, 2], [0, 3], [0, 4]]);
  const squarePlusLoner = graphFromEdges(5, [[0, 1], [1, 2], [2, 3], [3, 0]]); // cospectral with star
  const pentagonGraph = graphFromEdges(5, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]);
  const hexagonGraph = graphFromEdges(6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]);
  const twoTriangles = graphFromEdges(6, [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]]); // same degree seq as hexagon
  return [
    { id: 'P1',  domain: 'graph', def: 'star',                    proofCost: 9,  truth: 'STAR', adjacency: starGraph },
    { id: 'P2',  domain: 'graph', def: 'star, relabeled',         proofCost: 7,  truth: 'STAR', adjacency: relabelGraph(starGraph, [3, 0, 4, 1, 2]) },
    { id: 'P3',  domain: 'graph', def: 'square + loner',          proofCost: 3,  truth: 'SQ1',  adjacency: squarePlusLoner },
    { id: 'P4',  domain: 'graph', def: 'square + loner, relbl',   proofCost: 11, truth: 'SQ1',  adjacency: relabelGraph(squarePlusLoner, [2, 4, 0, 1, 3]) },
    { id: 'P5',  domain: 'graph', def: 'hexagon',                 proofCost: 8,  truth: 'HEX',  adjacency: hexagonGraph },
    { id: 'P6',  domain: 'graph', def: 'hexagon, relabeled',      proofCost: 4,  truth: 'HEX',  adjacency: relabelGraph(hexagonGraph, [2, 5, 0, 3, 1, 4]) },
    { id: 'P7',  domain: 'graph', def: 'two triangles',           proofCost: 6,  truth: '2TRI', adjacency: twoTriangles },
    { id: 'P8',  domain: 'graph', def: 'two triangles, relbl',    proofCost: 2,  truth: '2TRI', adjacency: relabelGraph(twoTriangles, [4, 0, 5, 1, 3, 2]) },
    { id: 'P9',  domain: 'graph', def: 'pentagon',                proofCost: 8,  truth: 'PENT', adjacency: pentagonGraph },
    { id: 'P10', domain: 'graph', def: 'pentagon, relabeled',     proofCost: 2,  truth: 'PENT', adjacency: relabelGraph(pentagonGraph, [1, 3, 0, 4, 2]) },
    { id: 'P11', domain: 'graph', def: 'star, relabeled again',   proofCost: 5,  truth: 'STAR', adjacency: relabelGraph(starGraph, [4, 3, 2, 1, 0]) },
    { id: 'P12', domain: 'graph', def: 'two triangles, relbl 2',  proofCost: 9,  truth: '2TRI', adjacency: relabelGraph(twoTriangles, [2, 0, 3, 1, 4, 5]) },
  ];
}

// ---------------------------------------------------------------------------
// EXPERIMENT D — sequence cast with the Moser circle-regions pencil
// ---------------------------------------------------------------------------
function moserSequenceCast(): ProofTarget[] {
  return [
    { id: 'S1', domain: 'seq', def: 'powers of 2, bit-shift',      proofCost: 2, truth: 'POW2', seqTerms: powersOf2ViaShift() },
    { id: 'S2', domain: 'seq', def: 'count all subsets, brute',    proofCost: 8, truth: 'POW2', seqTerms: powersOf2ViaSubsetBrute() },
    { id: 'S3', domain: 'seq', def: 'circle-division regions',     proofCost: 7, truth: 'MOSER', seqTerms: circleRegions() },
    { id: 'S4', domain: 'seq', def: 'Catalan via formula',         proofCost: 6, truth: 'CAT',  seqTerms: catalanViaFormula() },
    { id: 'S5', domain: 'seq', def: 'Catalan via convolution',     proofCost: 4, truth: 'CAT',  seqTerms: catalanViaConvolution() },
    { id: 'S6', domain: 'seq', def: 'Fibonacci',                   proofCost: 3, truth: 'FIB',  seqTerms: fibonacciIterative() },
    { id: 'S7', domain: 'seq', def: 'Lucas',                       proofCost: 5, truth: 'LUC',  seqTerms: lucasNumbers() },
    { id: 'S8', domain: 'seq', def: 'factorials',                  proofCost: 4, truth: 'FACT', seqTerms: factorials() },
  ];
}

// ---------------------------------------------------------------------------
// REPORT + calibration check
// ---------------------------------------------------------------------------
function reportConfidences(label: string, cast: ProofTarget[], clusters: ProofTarget[][], probeMenu: Probe[]): ClusterConfidence[] {
  console.log(`\n=== ${label} ===`);
  const multiMemberConfidences: ClusterConfidence[] = [];
  for (const cluster of clusters) {
    if (cluster.length < 2) continue;
    const confidence = clusterConfidence(cast, cluster, probeMenu);
    multiMemberConfidences.push(confidence);
    const isTrue = new Set(cluster.map(member => member.truth)).size === 1;
    console.log(`  {${confidence.memberIds.join(',')}}  truth=${isTrue ? 'TRUE' : 'FALSE-MERGE'}`);
    console.log(`    survived: ${confidence.survivedProbes.join(', ')}`);
    console.log(`    empiricalBits=${confidence.empiricalBits.toFixed(2)}  bestSingle=${confidence.bestSingleProbeBits.toFixed(2)}  valueBits=${confidence.valueBits.toFixed(1)}  -> ${confidence.band}`);
  }
  return multiMemberConfidences;
}
function calibrationGate(label: string, cast: ProofTarget[], confidences: ClusterConfidence[]): void {
  const truthOf = (memberId: string) => cast.find(target => target.id === memberId)!.truth;
  const trueClusterBits = confidences.filter(conf => new Set(conf.memberIds.map(truthOf)).size === 1).map(conf => conf.empiricalBits);
  const falseClusterBits = confidences.filter(conf => new Set(conf.memberIds.map(truthOf)).size > 1).map(conf => conf.empiricalBits);
  if (falseClusterBits.length === 0) { console.log(`CALIBRATION ${label}: no false clusters present (nothing to separate).`); return; }
  const minTrue = Math.min(...trueClusterBits), maxFalse = Math.max(...falseClusterBits);
  console.log(`CALIBRATION ${label}: min(true)=${minTrue.toFixed(2)} bits vs max(false)=${maxFalse.toFixed(2)} bits -> ${minTrue > maxFalse ? 'SEPARATED (every false merge scored below every true cluster)' : 'NOT SEPARATED — calibration failed'}`);
}

function main(): void {
  console.log('EQUIVALENCE ENGINE v3 — calibrated confidence, ' + new Date().toISOString());

  // --- C1: trapped graphs, SMART adaptive (should end pure; confidences all-true, decent bits)
  const trappedGraphs = trappedGraphCast();
  const smartGraphRun = runAdaptive(trappedGraphs, GRAPH_PROBES);
  console.log(`\nC1 smart probes: ${smartGraphRun.appliedProbes.map(probe => probe.name).join(' -> ')} (cost ${smartGraphRun.probeCost})`);
  const smartGraphConfidences = reportConfidences('C1: trapped graphs, smart engine — cluster confidences', trappedGraphs, smartGraphRun.clusters, GRAPH_PROBES);
  calibrationGate('C1', trappedGraphs, smartGraphConfidences);

  // --- C2: trapped graphs, SPECTRUM-ONLY (the Schwenk false merge LIVES; its confidence must be low)
  const spectrumOnlyMenu = GRAPH_PROBES.filter(probe => probe.name === 'spectrum');
  const spectrumOnlyRun = runAdaptive(trappedGraphs, spectrumOnlyMenu);
  const spectrumOnlyConfidences = reportConfidences('C2: trapped graphs, spectrum-only — the false merge scored', trappedGraphs, spectrumOnlyRun.clusters, spectrumOnlyMenu);
  // cross-comparison: false cluster under C2 vs true clusters under C1
  const c2FalseBits = spectrumOnlyConfidences
    .filter(conf => new Set(conf.memberIds.map(memberId => trappedGraphs.find(target => target.id === memberId)!.truth)).size > 1)
    .map(conf => conf.empiricalBits);
  const c1TrueBits = smartGraphConfidences.map(conf => conf.empiricalBits);
  console.log(`CROSS-CHECK: Schwenk false-merge bits=${Math.max(...c2FalseBits).toFixed(2)} vs weakest smart true cluster=${Math.min(...c1TrueBits).toFixed(2)} -> ${Math.max(...c2FalseBits) < Math.min(...c1TrueBits) ? 'flagged correctly as weaker evidence' : 'NOT separated'}`);

  // --- D1: Moser pencil under a BUDGET menu (only cheap term probes) — trap lives, confidence must say WEAK-ish
  const sequenceCast = moserSequenceCast();
  const budgetMenu = SEQ_PROBES.filter(probe => probe.name === 'first3' || probe.name === 'first5');
  const budgetRun = runAdaptive(sequenceCast, budgetMenu);
  console.log(`\nD1 budget probes: ${budgetRun.appliedProbes.map(probe => probe.name).join(' -> ')} (cost ${budgetRun.probeCost})`);
  const budgetConfidences = reportConfidences('D1: sequences, budget menu (first3+first5) — Moser trap LIVES', sequenceCast, budgetRun.clusters, budgetMenu);
  calibrationGate('D1', sequenceCast, budgetConfidences);

  // --- D2: full sequence menu — trap dies; surviving clusters carry big valueBits
  const fullRun = runAdaptive(sequenceCast, SEQ_PROBES);
  console.log(`\nD2 full-menu probes: ${fullRun.appliedProbes.map(probe => probe.name).join(' -> ')} (cost ${fullRun.probeCost})`);
  const fullConfidences = reportConfidences('D2: sequences, full menu — Moser trap dead', sequenceCast, fullRun.clusters, SEQ_PROBES);
  calibrationGate('D2', sequenceCast, fullConfidences);
}

main();
