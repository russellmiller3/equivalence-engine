/* ============================================================================
   EQUIVALENCE ENGINE v2 — CROSS-DOMAIN (Rung 2)
   ----------------------------------------------------------------------------
   New over v1 (graphs only):
   - Objects from MULTIPLE domains: graphs, finite groups (multiplication
     tables), modular-arithmetic tables (groups in costume), integer sequences.
   - THE BRIDGE: every group exposes a canonical "skeleton" graph — its Cayley
     graph over a canonically-chosen minimal generating set. Graph probes apply
     to graphs directly and to groups via the skeleton. This is the functor
     that lets {cycle graph, cyclic group, clock arithmetic} collide WITHOUT
     the engine being told they correspond.
   - TYPED conjectures: equivalence is RELATIVE TO A PROBE SUITE. Pass 1
     clusters on the shared (skeleton) suite => "same skeleton" conjectures.
     Pass 2 refines with domain-local probes => "same group" conjectures.
     A skeleton merge that pass 2 splits = a recorded, then killed, false
     merge AT THE FINER GRANULARITY.
   - Seeded traps (ground truth planted so we can MEASURE):
       T1: Z4 vs V4 — both have a square Cayley skeleton; non-isomorphic
           groups. Killed by element-order multiset.
       T2: S3 vs Z6 — S3's canonical skeleton is the hexagon (two transposition
           generators), same as Z6's. Killed by abelian? (cost 1).
       T3: Fibonacci vs Lucas — identical growth ratio (1.618) AND identical
           recurrence signature [1,1]. TWO expensive probes agree; the 1-unit
           first-terms probe splits. Arch/pencil in sequence land.
   HONESTY: the engine CONJECTURES, never proves. Truth labels exist for
   scoring only — the engine never reads them when probing or clustering.
   Run: node equivalence-engine-v2.ts   (Node >= 23.6 strips types natively)
   ============================================================================ */

// ---------------------------------------------------------------------------
// Linear algebra (hand-rolled, no deps): cyclic Jacobi eigensolver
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
const spectrumSig = (adjacency: number[][]): string =>
  eigenvalues(adjacency).map(ev => (Math.abs(ev) < 1e-9 ? 0 : ev).toFixed(2)).join(',');

// ---------------------------------------------------------------------------
// Graph helpers
// ---------------------------------------------------------------------------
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
const degreeSequenceSig = (adjacency: number[][]): string =>
  adjacency.map(row => row.reduce((degreeSum, cell) => degreeSum + cell, 0)).sort((x, y) => y - x).join('.');
function triangleCount(adjacency: number[][]): number {
  const vertexCount = adjacency.length;
  let closedTriples = 0;
  for (let i = 0; i < vertexCount; i++) for (let j = 0; j < vertexCount; j++) for (let k = 0; k < vertexCount; k++)
    closedTriples += adjacency[i][j] * adjacency[j][k] * adjacency[k][i];
  return closedTriples / 6;
}

// ---------------------------------------------------------------------------
// Finite groups as multiplication tables. mulTable[a][b] = a*b (element indices)
// ---------------------------------------------------------------------------
type MulTable = number[][];

function znTable(modulus: number): MulTable {
  return Array.from({ length: modulus }, (_, rowElem) =>
    Array.from({ length: modulus }, (_, colElem) => (rowElem + colElem) % modulus));
}
function v4Table(): MulTable { // Klein four-group = Z2 x Z2
  const bitPairs = [[0, 0], [0, 1], [1, 0], [1, 1]];
  const indexOfPair = (pair: number[]) => bitPairs.findIndex(bp => bp[0] === pair[0] && bp[1] === pair[1]);
  return bitPairs.map(leftPair => bitPairs.map(rightPair =>
    indexOfPair([(leftPair[0] + rightPair[0]) % 2, (leftPair[1] + rightPair[1]) % 2])));
}
function s3Table(): MulTable { // all 6 permutations of [0,1,2], composed
  const permutations = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const permKey = (perm: number[]) => perm.join('');
  const indexOfPerm: Record<string, number> = {};
  permutations.forEach((perm, permIdx) => indexOfPerm[permKey(perm)] = permIdx);
  const compose = (outerPerm: number[], innerPerm: number[]) => innerPerm.map(image => outerPerm[image]);
  return permutations.map(outerPerm => permutations.map(innerPerm => indexOfPerm[permKey(compose(outerPerm, innerPerm))]));
}
function relabelTable(mulTable: MulTable, newLabelOf: number[]): MulTable {
  const groupOrder = mulTable.length;
  const relabeledTable = Array.from({ length: groupOrder }, () => new Array(groupOrder).fill(0));
  for (let i = 0; i < groupOrder; i++) for (let j = 0; j < groupOrder; j++)
    relabeledTable[newLabelOf[i]][newLabelOf[j]] = newLabelOf[mulTable[i][j]];
  return relabeledTable;
}
function identityOf(mulTable: MulTable): number {
  const groupOrder = mulTable.length;
  for (let candidate = 0; candidate < groupOrder; candidate++) {
    let actsAsIdentity = true;
    for (let i = 0; i < groupOrder; i++)
      if (mulTable[candidate][i] !== i || mulTable[i][candidate] !== i) { actsAsIdentity = false; break; }
    if (actsAsIdentity) return candidate;
  }
  throw new Error('no identity — not a group table');
}
function inverseOf(mulTable: MulTable, element: number): number {
  const identity = identityOf(mulTable);
  for (let candidate = 0; candidate < mulTable.length; candidate++)
    if (mulTable[element][candidate] === identity) return candidate;
  throw new Error('no inverse — not a group table');
}
function elementOrder(mulTable: MulTable, element: number): number {
  const identity = identityOf(mulTable);
  let accumulated = element, exponent = 1;
  while (accumulated !== identity) {
    accumulated = mulTable[accumulated][element]; exponent++;
    if (exponent > mulTable.length + 1) throw new Error('order overflow — not a group table');
  }
  return exponent;
}
const orderMultisetSig = (mulTable: MulTable): string =>
  mulTable.map((_, element) => elementOrder(mulTable, element)).sort((x, y) => x - y).join('.');
function isAbelian(mulTable: MulTable): boolean {
  for (let i = 0; i < mulTable.length; i++) for (let j = i + 1; j < mulTable.length; j++)
    if (mulTable[i][j] !== mulTable[j][i]) return false;
  return true;
}
function conjClassCount(mulTable: MulTable): number {
  const groupOrder = mulTable.length;
  const alreadyClassed = new Array(groupOrder).fill(false);
  let classCount = 0;
  for (let element = 0; element < groupOrder; element++) {
    if (alreadyClassed[element]) continue;
    classCount++;
    for (let conjugator = 0; conjugator < groupOrder; conjugator++)
      alreadyClassed[mulTable[mulTable[conjugator][element]][inverseOf(mulTable, conjugator)]] = true; // g x g^-1
  }
  return classCount;
}
function generatesWholeGroup(mulTable: MulTable, generators: number[]): boolean {
  const groupOrder = mulTable.length;
  const reached = new Array(groupOrder).fill(false);
  const identity = identityOf(mulTable);
  reached[identity] = true;
  const frontier = [identity];
  const genWithInverses = generators.slice();
  for (const generator of generators) genWithInverses.push(inverseOf(mulTable, generator));
  while (frontier.length) {
    const current = frontier.pop()!;
    for (const generator of genWithInverses) {
      const product = mulTable[current][generator];
      if (!reached[product]) { reached[product] = true; frontier.push(product); }
    }
  }
  return reached.every(wasReached => wasReached);
}
/* Canonical Cayley skeleton:
   1. Sort elements by their order (labeling-independent up to same-order ties).
   2. Take the lexicographically FIRST minimal-size generating subset in that order.
   3. Skeleton = undirected Cayley graph over that subset ∪ inverses.
   For cyclic groups every choice gives the n-cycle; for V4 any two involutions
   give the square; for S3 the first pair of transpositions gives the hexagon.
   (Tie-order among same-order elements could matter for wilder groups — that is
   a measured risk, not a hidden one; see report.) */
function cayleySkeleton(mulTable: MulTable): number[][] {
  const groupOrder = mulTable.length;
  const identity = identityOf(mulTable);
  const elemsByOrder = mulTable.map((_, element) => element)
    .sort((a, b) => elementOrder(mulTable, a) - elementOrder(mulTable, b))
    .filter(element => element !== identity);
  let chosenGenerators: number[] | null = null;
  for (let genSetSize = 1; genSetSize <= 3 && !chosenGenerators; genSetSize++) {
    const searchGenSet = (startIdx: number, partialGenSet: number[]): boolean => {
      if (partialGenSet.length === genSetSize) {
        if (generatesWholeGroup(mulTable, partialGenSet)) { chosenGenerators = partialGenSet.slice(); return true; }
        return false;
      }
      for (let i = startIdx; i < elemsByOrder.length; i++)
        if (searchGenSet(i + 1, [...partialGenSet, elemsByOrder[i]])) return true;
      return false;
    };
    searchGenSet(0, []);
  }
  if (!chosenGenerators) throw new Error('no generating set of size <= 3');
  const connectionSet = new Set<number>(chosenGenerators);
  for (const generator of chosenGenerators as number[]) connectionSet.add(inverseOf(mulTable, generator));
  const skeletonAdjacency = Array.from({ length: groupOrder }, () => new Array(groupOrder).fill(0));
  for (let element = 0; element < groupOrder; element++)
    for (const connector of connectionSet) {
      const neighbor = mulTable[element][connector];
      if (neighbor !== element) { skeletonAdjacency[element][neighbor] = 1; skeletonAdjacency[neighbor][element] = 1; }
    }
  return skeletonAdjacency;
}

// ---------------------------------------------------------------------------
// Integer sequences — generated by genuinely DIFFERENT algorithms (the costume)
// ---------------------------------------------------------------------------
const SEQ_LENGTH = 12;
function catalanViaFormula(): number[] { // C(2n,n)/(n+1) via multiplicative binomial
  const catalanTerms: number[] = [];
  for (let termIdx = 0; termIdx < SEQ_LENGTH; termIdx++) {
    let binomialAccumulator = 1;
    for (let k = 0; k < termIdx; k++) binomialAccumulator = binomialAccumulator * (2 * termIdx - k) / (k + 1);
    catalanTerms.push(Math.round(binomialAccumulator / (termIdx + 1)));
  }
  return catalanTerms;
}
function catalanViaConvolution(): number[] { // C0=1, C(n+1) = sum Ci*C(n-i)
  const catalanTerms = [1];
  for (let termIdx = 0; termIdx < SEQ_LENGTH - 1; termIdx++) {
    let convolutionSum = 0;
    for (let i = 0; i <= termIdx; i++) convolutionSum += catalanTerms[i] * catalanTerms[termIdx - i];
    catalanTerms.push(convolutionSum);
  }
  return catalanTerms;
}
function catalanViaDyckBrute(): number[] { // count balanced ±1 paths by DFS (true brute force)
  const countBalancedPaths = (halfLength: number): number => {
    let balancedPathCount = 0;
    const walk = (stepsTaken: number, height: number) => {
      if (height < 0) return;
      if (stepsTaken === 2 * halfLength) { if (height === 0) balancedPathCount++; return; }
      walk(stepsTaken + 1, height + 1); walk(stepsTaken + 1, height - 1);
    };
    walk(0, 0);
    return balancedPathCount;
  };
  // brute force to term 9, formula past that (cost honesty: the brute force blows up)
  return Array.from({ length: SEQ_LENGTH }, (_, termIdx) => termIdx <= 9 ? countBalancedPaths(termIdx) : catalanViaFormula()[termIdx]);
}
function fibonacciIterative(): number[] {
  const fibTerms = [1, 1];
  while (fibTerms.length < SEQ_LENGTH) fibTerms.push(fibTerms[fibTerms.length - 1] + fibTerms[fibTerms.length - 2]);
  return fibTerms;
}
function fibonacciViaBinet(): number[] {
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  return Array.from({ length: SEQ_LENGTH }, (_, termIdx) =>
    Math.round((goldenRatio ** (termIdx + 1) - (1 - goldenRatio) ** (termIdx + 1)) / Math.sqrt(5)));
}
function lucasNumbers(): number[] {
  const lucasTerms = [2, 1];
  while (lucasTerms.length < SEQ_LENGTH) lucasTerms.push(lucasTerms[lucasTerms.length - 1] + lucasTerms[lucasTerms.length - 2]);
  return lucasTerms;
}
function powersOf2ViaShift(): number[] {
  return Array.from({ length: SEQ_LENGTH }, (_, termIdx) => 1 << termIdx);
}
function powersOf2ViaSubsetBrute(): number[] { // count subsets of an n-set by enumeration
  return Array.from({ length: SEQ_LENGTH }, (_, termIdx) => {
    if (termIdx > 10) return 2 ** termIdx;
    let subsetCount = 0;
    for (let subsetMask = 0; subsetMask < (1 << termIdx); subsetMask++) subsetCount++;
    return subsetCount;
  });
}
function motzkinNumbers(): number[] {
  const motzkinTerms = [1, 1];
  for (let termIdx = 2; termIdx < SEQ_LENGTH; termIdx++)
    motzkinTerms.push(((2 * termIdx + 1) * motzkinTerms[termIdx - 1] + (3 * termIdx - 3) * motzkinTerms[termIdx - 2]) / (termIdx + 2));
  return motzkinTerms;
}
function factorials(): number[] {
  const factorialTerms = [1];
  while (factorialTerms.length < SEQ_LENGTH) factorialTerms.push(factorialTerms.length * factorialTerms[factorialTerms.length - 1]);
  return factorialTerms;
}
/* Minimal linear recurrence signature with integer coefficients, order <= 3.
   Solve the kxk system from consecutive terms (Cramer), round, verify on ALL
   remaining terms. Returns e.g. "ord2:[1,1]" or "none<=3". */
function recurrenceSig(seqTerms: number[]): string {
  const determinant = (matrix: number[][]): number => {
    if (matrix.length === 1) return matrix[0][0];
    let cofactorSum = 0;
    for (let j = 0; j < matrix.length; j++)
      cofactorSum += (j % 2 ? -1 : 1) * matrix[0][j] *
        determinant(matrix.slice(1).map(row => row.filter((_, col) => col !== j)));
    return cofactorSum;
  };
  for (let order = 1; order <= 3; order++) {
    const coeffSystem: number[][] = [], targetTerms: number[] = [];
    for (let eq = 0; eq < order; eq++) {
      coeffSystem.push(Array.from({ length: order }, (_, lag) => seqTerms[eq + order - 1 - lag]));
      targetTerms.push(seqTerms[eq + order]);
    }
    const systemDet = determinant(coeffSystem);
    if (Math.abs(systemDet) < 1e-9) continue;
    const recurrenceCoeffs: number[] = [];
    for (let col = 0; col < order; col++) {
      const replacedColumnSystem = coeffSystem.map((row, eq) => row.map((entry, cc) => cc === col ? targetTerms[eq] : entry));
      recurrenceCoeffs.push(Math.round(determinant(replacedColumnSystem) / systemDet));
    }
    let verifiedOnAllTerms = true;
    for (let termIdx = order; termIdx < seqTerms.length; termIdx++) {
      let predictedTerm = 0;
      for (let lag = 0; lag < order; lag++) predictedTerm += recurrenceCoeffs[lag] * seqTerms[termIdx - 1 - lag];
      if (predictedTerm !== seqTerms[termIdx]) { verifiedOnAllTerms = false; break; }
    }
    if (verifiedOnAllTerms) return `ord${order}:[${recurrenceCoeffs.join(',')}]`;
  }
  return 'none<=3';
}

// ---------------------------------------------------------------------------
// THE ENGINE — domain-agnostic core
// ---------------------------------------------------------------------------
type Domain = 'graph' | 'group' | 'seq';
type ProofTarget = {
  id: string; domain: Domain; def: string;
  proofCost: number;            // hand-assigned "how hard to prove from scratch" (demo caveat)
  truth: string;                // ground truth, finest granularity (scoring ONLY — engine never reads it)
  skelTruth: string;            // ground truth at skeleton granularity (scoring ONLY)
  adjacency?: number[][];       // graphs
  mulTable?: MulTable;          // groups
  seqTerms?: number[];          // sequences
  skeletonCache?: number[][];   // canonical skeleton (graphs: self; groups: Cayley)
};
type Probe = {
  name: string; cost: number; plain: string;
  appliesTo: (target: ProofTarget) => boolean;
  sig: (target: ProofTarget) => string;
};

function skeletonOf(target: ProofTarget): number[][] {
  if (!target.skeletonCache)
    target.skeletonCache = target.domain === 'graph' ? target.adjacency! : cayleySkeleton(target.mulTable!);
  return target.skeletonCache;
}

/* SHARED suite — applies across graph & group via the skeleton functor */
const SHARED_PROBES: Probe[] = [
  { name: 'size',          cost: 1, plain: 'how many elements/vertices?',
    appliesTo: target => target.domain !== 'seq',
    sig: target => '' + (target.domain === 'graph' ? target.adjacency!.length : target.mulTable!.length) },
  { name: 'skelDegSeq',    cost: 3, plain: 'degree list of the skeleton',
    appliesTo: target => target.domain !== 'seq', sig: target => degreeSequenceSig(skeletonOf(target)) },
  { name: 'skelTriangles', cost: 4, plain: 'triangles in the skeleton',
    appliesTo: target => target.domain !== 'seq', sig: target => '' + triangleCount(skeletonOf(target)) },
  { name: 'skelSpectrum',  cost: 6, plain: 'spectrum of the skeleton',
    appliesTo: target => target.domain !== 'seq', sig: target => spectrumSig(skeletonOf(target)) },
];
/* GROUP-local refiners */
const GROUP_PROBES: Probe[] = [
  { name: 'abelian',       cost: 1, plain: 'does order of multiplication matter?',
    appliesTo: target => target.domain === 'group', sig: target => isAbelian(target.mulTable!) ? 'yes' : 'no' },
  { name: 'orderMultiset', cost: 2, plain: 'multiset of element orders',
    appliesTo: target => target.domain === 'group', sig: target => orderMultisetSig(target.mulTable!) },
  { name: 'conjClasses',   cost: 2, plain: 'number of conjugacy classes',
    appliesTo: target => target.domain === 'group', sig: target => '' + conjClassCount(target.mulTable!) },
];
/* SEQUENCE suite */
const SEQ_PROBES: Probe[] = [
  { name: 'first3',        cost: 1, plain: 'first three terms',
    appliesTo: target => target.domain === 'seq', sig: target => target.seqTerms!.slice(0, 3).join(',') },
  { name: 'first10',       cost: 2, plain: 'first ten terms',
    appliesTo: target => target.domain === 'seq', sig: target => target.seqTerms!.slice(0, 10).join(',') },
  { name: 'parity',        cost: 2, plain: 'odd/even pattern',
    appliesTo: target => target.domain === 'seq', sig: target => target.seqTerms!.slice(0, 10).map(term => term % 2).join('') },
  { name: 'growthRatio',   cost: 3, plain: 'asymptotic growth ratio (3 digits)',
    appliesTo: target => target.domain === 'seq',
    sig: target => (target.seqTerms![SEQ_LENGTH - 1] / target.seqTerms![SEQ_LENGTH - 2]).toFixed(3) },
  { name: 'recurrence',    cost: 4, plain: 'minimal linear recurrence (order <= 3)',
    appliesTo: target => target.domain === 'seq', sig: target => recurrenceSig(target.seqTerms!) },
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

type StepLog = { chose: string; cost: number; pairsSplit: number; ambiguityAfter: number; falseMergesNow: number };
type RunReport = {
  probesUsed: string[]; probeCost: number; trace: StepLog[];
  clusters: string[][]; startAmb: number; endAmb: number;
  falseMergeStepsSeen: number; finalFalseMerges: number;
  pure: boolean; truePairsRecovered: number; truePairsTotal: number;
  bruteWork: number; toolkitWork: number;
};
/* truthKey picks the scoring granularity ('truth' = finest, 'skelTruth' = skeleton level) */
function runEngine(cast: ProofTarget[], probeMenu: Probe[], truthKey: 'truth' | 'skelTruth'): RunReport {
  const appliedProbes: Probe[] = [], unappliedProbes = probeMenu.slice(), trace: StepLog[] = [];
  const falseMergesIn = (clusterList: ProofTarget[][]): number =>
    clusterList.reduce((badPairSum, cluster) => {
      let badPairs = 0;
      for (let i = 0; i < cluster.length; i++) for (let j = i + 1; j < cluster.length; j++)
        if (cluster[i][truthKey] !== cluster[j][truthKey]) badPairs++;
      return badPairSum + badPairs;
    }, 0);
  let currentClusters = clustersFor(cast, appliedProbes);
  let suspectPairs = countSuspectPairs(currentClusters);
  const startAmb = suspectPairs;
  let falseMergeStepsSeen = falseMergesIn(currentClusters) > 0 ? 1 : 0;
  while (unappliedProbes.length) {
    let bestCandidate: { probe: Probe; gain: number; ratio: number; idx: number } | null = null;
    for (let i = 0; i < unappliedProbes.length; i++) {
      const hypotheticalPairs = countSuspectPairs(clustersFor(cast, [...appliedProbes, unappliedProbes[i]]));
      const gain = suspectPairs - hypotheticalPairs, ratio = gain / unappliedProbes[i].cost;
      if (gain > 0 && (bestCandidate === null || ratio > bestCandidate.ratio))
        bestCandidate = { probe: unappliedProbes[i], gain, ratio, idx: i };
    }
    if (!bestCandidate) break;   // STOP: no probe separates anything more
    appliedProbes.push(bestCandidate.probe); unappliedProbes.splice(bestCandidate.idx, 1);
    currentClusters = clustersFor(cast, appliedProbes);
    suspectPairs = countSuspectPairs(currentClusters);
    const falseMergeCount = falseMergesIn(currentClusters);
    if (falseMergeCount > 0) falseMergeStepsSeen++;
    trace.push({ chose: bestCandidate.probe.name, cost: bestCandidate.probe.cost,
      pairsSplit: bestCandidate.gain, ambiguityAfter: suspectPairs, falseMergesNow: falseMergeCount });
  }
  const finalFalseMerges = falseMergesIn(currentClusters);
  const classSizeByTruth: Record<string, number> = {};
  cast.forEach(target => classSizeByTruth[target[truthKey]] = (classSizeByTruth[target[truthKey]] || 0) + 1);
  const truePairsTotal = Object.values(classSizeByTruth).reduce((pairSum, classSize) => pairSum + classSize * (classSize - 1) / 2, 0);
  let truePairsRecovered = 0;
  for (const cluster of currentClusters)
    for (let i = 0; i < cluster.length; i++) for (let j = i + 1; j < cluster.length; j++)
      if (cluster[i][truthKey] === cluster[j][truthKey]) truePairsRecovered++;
  return {
    probesUsed: appliedProbes.map(probe => probe.name),
    probeCost: appliedProbes.reduce((costSum, probe) => costSum + probe.cost, 0), trace,
    clusters: currentClusters.map(cluster => cluster.map(target => target.id).sort()),
    startAmb, endAmb: suspectPairs,
    falseMergeStepsSeen, finalFalseMerges, pure: finalFalseMerges === 0,
    truePairsRecovered, truePairsTotal,
    bruteWork: cast.reduce((costSum, target) => costSum + target.proofCost, 0),
    toolkitWork: currentClusters.reduce((costSum, cluster) => costSum + Math.min(...cluster.map(target => target.proofCost)), 0),
  };
}

// ---------------------------------------------------------------------------
// EXPERIMENT A — cross-domain structures (graphs + groups + clock tables)
// ---------------------------------------------------------------------------
function structuralCast(): ProofTarget[] {
  const pentagonGraph = graphFromEdges(5, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]);
  const hexagonGraph = graphFromEdges(6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]);
  return [
    { id: 'G1', domain: 'graph', def: 'pentagon graph',           proofCost: 8,  truth: 'CYC5', skelTruth: 'PENT', adjacency: pentagonGraph },
    { id: 'G2', domain: 'graph', def: 'pentagon, relabeled',      proofCost: 3,  truth: 'CYC5', skelTruth: 'PENT', adjacency: relabelGraph(pentagonGraph, [2, 4, 1, 0, 3]) },
    { id: 'G3', domain: 'graph', def: 'hexagon graph',            proofCost: 7,  truth: 'CYC6', skelTruth: 'HEX',  adjacency: hexagonGraph },
    { id: 'H1', domain: 'group', def: 'Z5 (mod-5 addition)',      proofCost: 9,  truth: 'Z5',   skelTruth: 'PENT', mulTable: znTable(5) },
    { id: 'H2', domain: 'group', def: 'Z5, scrambled labels',     proofCost: 4,  truth: 'Z5',   skelTruth: 'PENT', mulTable: relabelTable(znTable(5), [3, 0, 4, 1, 2]) },
    { id: 'H3', domain: 'group', def: 'clock arithmetic mod 5',   proofCost: 6,  truth: 'Z5',   skelTruth: 'PENT', mulTable: relabelTable(znTable(5), [1, 4, 2, 0, 3]) },
    { id: 'H4', domain: 'group', def: 'Z6 (mod-6 addition)',      proofCost: 8,  truth: 'Z6',   skelTruth: 'HEX',  mulTable: znTable(6) },
    { id: 'H5', domain: 'group', def: 'S3 (triangle symmetries)', proofCost: 10, truth: 'S3',   skelTruth: 'HEX',  mulTable: s3Table() },
    { id: 'H6', domain: 'group', def: 'S3, scrambled labels',     proofCost: 5,  truth: 'S3',   skelTruth: 'HEX',  mulTable: relabelTable(s3Table(), [4, 2, 5, 0, 3, 1]) },
    { id: 'H7', domain: 'group', def: 'Z4 (mod-4 addition)',      proofCost: 7,  truth: 'Z4',   skelTruth: 'SQ',   mulTable: znTable(4) },
    { id: 'H8', domain: 'group', def: 'Klein four-group V4',      proofCost: 6,  truth: 'V4',   skelTruth: 'SQ',   mulTable: v4Table() },
    { id: 'H9', domain: 'group', def: 'V4, scrambled labels',     proofCost: 2,  truth: 'V4',   skelTruth: 'SQ',   mulTable: relabelTable(v4Table(), [2, 0, 3, 1]) },
  ];
}

// ---------------------------------------------------------------------------
// EXPERIMENT B — integer sequences in costume
// ---------------------------------------------------------------------------
function sequenceCast(): ProofTarget[] {
  return [
    { id: 'S1',  domain: 'seq', def: 'Catalan via binomial formula',   proofCost: 6, truth: 'CAT',  skelTruth: 'CAT',  seqTerms: catalanViaFormula() },
    { id: 'S2',  domain: 'seq', def: 'Catalan via convolution recur.', proofCost: 4, truth: 'CAT',  skelTruth: 'CAT',  seqTerms: catalanViaConvolution() },
    { id: 'S3',  domain: 'seq', def: 'Catalan via Dyck-path brute',    proofCost: 9, truth: 'CAT',  skelTruth: 'CAT',  seqTerms: catalanViaDyckBrute() },
    { id: 'S4',  domain: 'seq', def: 'Fibonacci, iterative',           proofCost: 3, truth: 'FIB',  skelTruth: 'FIB',  seqTerms: fibonacciIterative() },
    { id: 'S5',  domain: 'seq', def: 'Fibonacci via Binet formula',    proofCost: 7, truth: 'FIB',  skelTruth: 'FIB',  seqTerms: fibonacciViaBinet() },
    { id: 'S6',  domain: 'seq', def: 'Lucas numbers',                  proofCost: 5, truth: 'LUC',  skelTruth: 'LUC',  seqTerms: lucasNumbers() },
    { id: 'S7',  domain: 'seq', def: 'powers of 2, bit-shift',         proofCost: 2, truth: 'POW2', skelTruth: 'POW2', seqTerms: powersOf2ViaShift() },
    { id: 'S8',  domain: 'seq', def: 'count all subsets, brute',       proofCost: 8, truth: 'POW2', skelTruth: 'POW2', seqTerms: powersOf2ViaSubsetBrute() },
    { id: 'S9',  domain: 'seq', def: 'Motzkin numbers',                proofCost: 7, truth: 'MOT',  skelTruth: 'MOT',  seqTerms: motzkinNumbers() },
    { id: 'S10', domain: 'seq', def: 'factorials',                     proofCost: 4, truth: 'FACT', skelTruth: 'FACT', seqTerms: factorials() },
  ];
}

// ---------------------------------------------------------------------------
// REPORT
// ---------------------------------------------------------------------------
function printRunReport(label: string, report: RunReport): void {
  console.log(`\n=== ${label} ===`);
  console.log(`probes used: ${report.probesUsed.join(' -> ')}  (cost ${report.probeCost})`);
  for (const stepEntry of report.trace)
    console.log(`  ${stepEntry.chose.padEnd(14)} cost ${stepEntry.cost}  split ${String(stepEntry.pairsSplit).padStart(3)}  amb -> ${String(stepEntry.ambiguityAfter).padStart(3)}  falseMerges now: ${stepEntry.falseMergesNow}`);
  console.log(`suspect pairs ${report.startAmb} -> ${report.endAmb}`);
  console.log(`clusters: ${report.clusters.map(cluster => '{' + cluster.join(',') + '}').join(' ')}`);
  console.log(`PURE at this granularity: ${report.pure}   [steps where a false merge existed mid-run: ${report.falseMergeStepsSeen}]`);
  console.log(`true pairs recovered: ${report.truePairsRecovered}/${report.truePairsTotal}`);
  console.log(`branch&bound: brute ${report.bruteWork} -> toolkit ${report.toolkitWork}  (${Math.round(100 * (1 - report.toolkitWork / report.bruteWork))}% saved, valid only if clusters trusted)`);
}

function main(): void {
  console.log('EQUIVALENCE ENGINE v2 — cross-domain run, ' + new Date().toISOString());

  // --- Experiment A, pass 1: skeleton suite across ALL structural objects ---
  const structures = structuralCast();
  const skeletonPass = runEngine(structures, SHARED_PROBES, 'skelTruth');
  printRunReport('A/pass1: cross-domain SKELETON clustering (graphs+groups, Cayley bridge)', skeletonPass);

  const crossDomainClusters = skeletonPass.clusters.filter(cluster => {
    const domainsInCluster = new Set(cluster.map(id => structures.find(target => target.id === id)!.domain));
    return domainsInCluster.size > 1;
  });
  console.log(`\nCROSS-DOMAIN clusters found (pass 1): ${crossDomainClusters.map(cluster => '{' + cluster.join(',') + '}').join(' ')}`);

  // --- Bridge validation: is the cross-domain merge held by real structure, or just by size? ---
  // Run with the skeleton SPECTRUM alone (no size probe). If the same clusters form,
  // the Cayley bridge itself carries the merge.
  const spectrumOnlyMenu = SHARED_PROBES.filter(probe => probe.name === 'skelSpectrum');
  const bridgeValidation = runEngine(structures, spectrumOnlyMenu, 'skelTruth');
  console.log(`\nBRIDGE VALIDATION (skelSpectrum ONLY, no size probe): clusters ${bridgeValidation.clusters.map(cluster => '{' + cluster.join(',') + '}').join(' ')}  pure: ${bridgeValidation.pure}`);

  // --- Experiment A, trap audit: what does the skeleton ALONE claim at the finest granularity? ---
  const skeletonOnlyAtGroupLevel = runEngine(structures, SHARED_PROBES, 'truth');
  console.log(`\nTRAP AUDIT: skeleton-only clustering scored at finest granularity -> final false merges: ${skeletonOnlyAtGroupLevel.finalFalseMerges} (expected >0: Z4-vs-V4 and S3-vs-Z6 share skeletons)`);
  console.log(`  multi-member clusters: ${skeletonOnlyAtGroupLevel.clusters.filter(cluster => cluster.length > 1).map(cluster => '{' + cluster.join(',') + '}').join(' ')}`);

  // --- Experiment A, pass 2: + group-local probes, scored at finest granularity ---
  const refinedPass = runEngine(structures, [...SHARED_PROBES, ...GROUP_PROBES], 'truth');
  printRunReport('A/pass2: + group-local probes, scored at finest granularity', refinedPass);

  // --- Experiment B: sequences, smart vs deep-first ---
  const sequences = sequenceCast();
  const adaptiveSequenceRun = runEngine(sequences, SEQ_PROBES, 'truth');
  printRunReport('B/smart: adaptive over sequence probes', adaptiveSequenceRun);

  // Naive deep-first: growthRatio + recurrence ONLY (the "prestige probes" strategy)
  const prestigeProbeMenu = SEQ_PROBES.filter(probe => probe.name === 'growthRatio' || probe.name === 'recurrence');
  const prestigeOnlyRun = runEngine(sequences, prestigeProbeMenu, 'truth');
  printRunReport('B/naive-deep: growthRatio + recurrence ONLY (the Fib/Lucas pencil)', prestigeOnlyRun);
}

main();
