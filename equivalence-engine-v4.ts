/* ============================================================================
   EQUIVALENCE ENGINE v4 — DIRECTED REDUCTIONS + THE CREDIBILITY GAUNTLET (Rung 4)
   ----------------------------------------------------------------------------
   New over v3 (confidence):
   1. DIRECTED REDUCTION GRAPH (quasi-metric). The old branch&bound assumed
      "prove the cheapest member, the rest fall out FREE." Honest version:
      transferring a proof from costume A to costume B requires exhibiting a
      REDUCTION, which has its own cost — and the cost is ASYMMETRIC
      (quasi-metric: d(A->B) != d(B->A)). The optimal plan is a minimum-cost
      arborescence: pick a root to prove from scratch, then fan out along the
      cheapest directed reduction edges. v4 computes it exactly (brute force,
      clusters are small) and compares against the old free-transfer claim.
   2. THE GAUNTLET. Two rediscovery tests where the equivalences are
      MATHEMATICS' OWN, not seeded by us:
      G1: five INDEPENDENT brute enumerators of real combinatorial objects
          (Dyck paths, binary trees, polygon triangulations, non-crossing
          matchings, 123-avoiding permutations) — the Catalan bijection family
          — among natural decoys including BELL NUMBERS, which agree with
          Catalan on the first FOUR terms (1,1,2,5,15-vs-14). Nature's own
          near-miss, not authored by us.
      G2: the five groups of order 8 (Z8, Z4xZ2, Z2^3, D4, Q8) as scrambled
          multiplication tables, two scrambles each. D4 vs Q8 agree on
          abelian?(no), #conjClasses(5), centerSize(2) — the engine must buy
          the element-order multiset to split them.
      HIT = the engine's clusters exactly match the mathematical truth it was
      never shown. Confidence bits reported per cluster (v3 module).
   CAVEATS carried forward: enumerators of bijection-related families share
   recursion SHAPE because the bijection exists — independence is at the level
   of object semantics (paths vs trees vs polygons), not of asymptotics. Proof
   and transfer costs remain hand-assigned demo numbers.
   Run: node equivalence-engine-v4.ts
   ============================================================================ */

// ---------------------------------------------------------------------------
// Independent combinatorial enumerators (each counts ITS OWN objects)
// ---------------------------------------------------------------------------
const FAMILY_TERMS = 10; // terms n = 0..9

/* Dyck paths: balanced +1/-1 paths that never dip below 0. Pure DFS. */
function dyckPathCounts(): number[] {
  const countPaths = (halfLength: number): number => {
    let balancedCount = 0;
    const walk = (stepsTaken: number, height: number) => {
      if (height < 0) return;
      if (stepsTaken === 2 * halfLength) { if (height === 0) balancedCount++; return; }
      walk(stepsTaken + 1, height + 1); walk(stepsTaken + 1, height - 1);
    };
    walk(0, 0);
    return balancedCount;
  };
  return Array.from({ length: FAMILY_TERMS }, (_, sizeIdx) => countPaths(sizeIdx));
}
/* Binary trees with n internal nodes: structural recursion over left/right subtree sizes. */
function binaryTreeCounts(): number[] {
  const treeCountBySize: number[] = [1];
  for (let sizeIdx = 1; sizeIdx < FAMILY_TERMS; sizeIdx++) {
    let shapeCount = 0;
    for (let leftSize = 0; leftSize < sizeIdx; leftSize++)
      shapeCount += treeCountBySize[leftSize] * treeCountBySize[sizeIdx - 1 - leftSize];
    treeCountBySize.push(shapeCount);
  }
  return treeCountBySize;
}
/* Triangulations of a convex (n+2)-gon: recursion over the triangle on a fixed base edge. */
function polygonTriangulationCounts(): number[] {
  const triangulationsByGonIdx: number[] = [1, 1]; // 2-gon and 3-gon conventions
  for (let gonIdx = 2; gonIdx < FAMILY_TERMS; gonIdx++) {
    let triangulationCount = 0;
    for (let apexIdx = 0; apexIdx < gonIdx; apexIdx++)
      triangulationCount += triangulationsByGonIdx[apexIdx] * triangulationsByGonIdx[gonIdx - 1 - apexIdx];
    triangulationsByGonIdx.push(triangulationCount);
  }
  return triangulationsByGonIdx;
}
/* Non-crossing perfect matchings of 2n points on a circle: point 1 pairs with an
   even-separated partner, splitting the circle. */
function nonCrossingMatchingCounts(): number[] {
  const matchingsByPairIdx: number[] = [1];
  for (let pairIdx = 1; pairIdx < FAMILY_TERMS; pairIdx++) {
    let matchingCount = 0;
    for (let insideSize = 0; insideSize < pairIdx; insideSize++)
      matchingCount += matchingsByPairIdx[insideSize] * matchingsByPairIdx[pairIdx - 1 - insideSize];
    matchingsByPairIdx.push(matchingCount);
  }
  return matchingsByPairIdx;
}
/* 123-avoiding permutations: BRUTE enumeration of all permutations (Heap's
   algorithm), O(n) pattern check each. Genuinely independent of the recursions above. */
function avoid123PermCounts(): number[] {
  const avoids123 = (perm: number[]): boolean => {
    // pattern 1-2-3: track smallest-so-far and best middle; if any entry exceeds the middle, pattern found
    let smallestSoFar = Infinity, bestMiddle = Infinity;
    for (const entry of perm) {
      if (entry > bestMiddle) return false;
      if (entry > smallestSoFar && entry < bestMiddle) bestMiddle = entry;
      if (entry < smallestSoFar) smallestSoFar = entry;
    }
    return true;
  };
  const countAvoiders = (permSize: number): number => {
    if (permSize === 0) return 1;
    const workingPerm = Array.from({ length: permSize }, (_, posIdx) => posIdx);
    let avoiderCount = 0;
    const heaps = (depth: number) => {
      if (depth === 1) { if (avoids123(workingPerm)) avoiderCount++; return; }
      for (let i = 0; i < depth; i++) {
        heaps(depth - 1);
        const swapIdx = depth % 2 === 0 ? i : 0;
        const held = workingPerm[swapIdx];
        workingPerm[swapIdx] = workingPerm[depth - 1];
        workingPerm[depth - 1] = held;
      }
    };
    heaps(permSize);
    return avoiderCount;
  };
  return Array.from({ length: FAMILY_TERMS }, (_, sizeIdx) => countAvoiders(sizeIdx));
}
/* Decoys */
function bellNumbersViaPartitionEnumeration(): number[] { // count set partitions by recursive block assignment
  const countPartitions = (elementCount: number): number => {
    if (elementCount === 0) return 1;
    let partitionCount = 0;
    const assignBlocks = (elementIdx: number, blockCount: number) => {
      if (elementIdx === elementCount) { partitionCount++; return; }
      for (let blockIdx = 0; blockIdx <= blockCount; blockIdx++)
        assignBlocks(elementIdx + 1, blockIdx === blockCount ? blockCount + 1 : blockCount);
    };
    assignBlocks(0, 0);
    return partitionCount;
  };
  return Array.from({ length: FAMILY_TERMS }, (_, sizeIdx) => countPartitions(sizeIdx));
}
function involutionCounts(): number[] { // I(n) = I(n-1) + (n-1)I(n-2): fix point or 2-cycle
  const involutionsBySize = [1, 1];
  for (let sizeIdx = 2; sizeIdx < FAMILY_TERMS; sizeIdx++)
    involutionsBySize.push(involutionsBySize[sizeIdx - 1] + (sizeIdx - 1) * involutionsBySize[sizeIdx - 2]);
  return involutionsBySize;
}
function motzkinPathCounts(): number[] { // lattice paths with up/down/flat steps, DFS brute
  const countPaths = (pathLength: number): number => {
    let validCount = 0;
    const walk = (stepsTaken: number, height: number) => {
      if (height < 0) return;
      if (stepsTaken === pathLength) { if (height === 0) validCount++; return; }
      walk(stepsTaken + 1, height + 1); walk(stepsTaken + 1, height - 1); walk(stepsTaken + 1, height);
    };
    walk(0, 0);
    return validCount;
  };
  return Array.from({ length: FAMILY_TERMS }, (_, sizeIdx) => countPaths(sizeIdx));
}
function subsetCounts(): number[] {
  return Array.from({ length: FAMILY_TERMS }, (_, sizeIdx) => 2 ** sizeIdx);
}
function factorialCounts(): number[] {
  const factorialTerms = [1];
  while (factorialTerms.length < FAMILY_TERMS) factorialTerms.push(factorialTerms.length * factorialTerms[factorialTerms.length - 1]);
  return factorialTerms;
}

// ---------------------------------------------------------------------------
// Group machinery (from v2) + order-8 menagerie
// ---------------------------------------------------------------------------
type MulTable = number[][];
function znTable(modulus: number): MulTable {
  return Array.from({ length: modulus }, (_, rowElem) =>
    Array.from({ length: modulus }, (_, colElem) => (rowElem + colElem) % modulus));
}
function directProduct(leftTable: MulTable, rightTable: MulTable): MulTable {
  const leftOrder = leftTable.length, rightOrder = rightTable.length;
  const pairIndex = (leftElem: number, rightElem: number) => leftElem * rightOrder + rightElem;
  const productOrder = leftOrder * rightOrder;
  const productTable = Array.from({ length: productOrder }, () => new Array(productOrder).fill(0));
  for (let la = 0; la < leftOrder; la++) for (let ra = 0; ra < rightOrder; ra++)
    for (let lb = 0; lb < leftOrder; lb++) for (let rb = 0; rb < rightOrder; rb++)
      productTable[pairIndex(la, ra)][pairIndex(lb, rb)] = pairIndex(leftTable[la][lb], rightTable[ra][rb]);
  return productTable;
}
function composePerm(outerPerm: number[], innerPerm: number[]): number[] {
  return innerPerm.map(image => outerPerm[image]);
}
/* D4 = closure of the 90-degree rotation and a diagonal reflection on square vertices 0-3 */
function d4Table(): MulTable {
  const rotation = [1, 2, 3, 0], reflection = [0, 3, 2, 1];
  const permKey = (perm: number[]) => perm.join('');
  const symmetryList: number[][] = [[0, 1, 2, 3]];
  const seenKeys = new Set([permKey(symmetryList[0])]);
  let frontier = [symmetryList[0]];
  while (frontier.length) {
    const nextFrontier: number[][] = [];
    for (const symmetry of frontier)
      for (const generator of [rotation, reflection]) {
        const composed = composePerm(generator, symmetry);
        if (!seenKeys.has(permKey(composed))) {
          seenKeys.add(permKey(composed)); symmetryList.push(composed); nextFrontier.push(composed);
        }
      }
    frontier = nextFrontier;
  }
  const indexOfPerm: Record<string, number> = {};
  symmetryList.forEach((symmetry, symmetryIdx) => indexOfPerm[permKey(symmetry)] = symmetryIdx);
  return symmetryList.map(outerSym => symmetryList.map(innerSym => indexOfPerm[permKey(composePerm(outerSym, innerSym))]));
}
/* Q8 = {1,-1,i,-i,j,-j,k,-k}: i^2=j^2=k^2=-1, ij=k, jk=i, ki=j */
function q8Table(): MulTable {
  // element = (unit, sign): units 0=1, 1=i, 2=j, 3=k; index = unit*2 + (sign<0 ? 1 : 0)
  const unitProduct = (leftUnit: number, rightUnit: number): { unit: number; sign: number } => {
    if (leftUnit === 0) return { unit: rightUnit, sign: 1 };
    if (rightUnit === 0) return { unit: leftUnit, sign: 1 };
    if (leftUnit === rightUnit) return { unit: 0, sign: -1 };
    // cyclic: i*j=k, j*k=i, k*i=j (units 1,2,3)
    const cyclicNext = (unit: number) => unit === 3 ? 1 : unit + 1;
    if (cyclicNext(leftUnit) === rightUnit) return { unit: 6 - leftUnit - rightUnit, sign: 1 };
    return { unit: 6 - leftUnit - rightUnit, sign: -1 };
  };
  const indexOf = (unit: number, sign: number) => unit * 2 + (sign < 0 ? 1 : 0);
  const quaternionTable = Array.from({ length: 8 }, () => new Array(8).fill(0));
  for (let leftIdx = 0; leftIdx < 8; leftIdx++) for (let rightIdx = 0; rightIdx < 8; rightIdx++) {
    const leftUnit = Math.floor(leftIdx / 2), leftSign = leftIdx % 2 === 0 ? 1 : -1;
    const rightUnit = Math.floor(rightIdx / 2), rightSign = rightIdx % 2 === 0 ? 1 : -1;
    const product = unitProduct(leftUnit, rightUnit);
    quaternionTable[leftIdx][rightIdx] = indexOf(product.unit, product.sign * leftSign * rightSign);
  }
  return quaternionTable;
}
function relabelTable(mulTable: MulTable, newLabelOf: number[]): MulTable {
  const groupOrder = mulTable.length;
  const relabeledTable = Array.from({ length: groupOrder }, () => new Array(groupOrder).fill(0));
  for (let i = 0; i < groupOrder; i++) for (let j = 0; j < groupOrder; j++)
    relabeledTable[newLabelOf[i]][newLabelOf[j]] = newLabelOf[mulTable[i][j]];
  return relabeledTable;
}
function identityOf(mulTable: MulTable): number {
  for (let candidate = 0; candidate < mulTable.length; candidate++) {
    let actsAsIdentity = true;
    for (let i = 0; i < mulTable.length; i++)
      if (mulTable[candidate][i] !== i || mulTable[i][candidate] !== i) { actsAsIdentity = false; break; }
    if (actsAsIdentity) return candidate;
  }
  throw new Error('no identity — not a group table');
}
function inverseOf(mulTable: MulTable, element: number): number {
  const identity = identityOf(mulTable);
  for (let candidate = 0; candidate < mulTable.length; candidate++)
    if (mulTable[element][candidate] === identity) return candidate;
  throw new Error('no inverse');
}
function elementOrder(mulTable: MulTable, element: number): number {
  const identity = identityOf(mulTable);
  let accumulated = element, exponent = 1;
  while (accumulated !== identity) { accumulated = mulTable[accumulated][element]; exponent++; }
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
      alreadyClassed[mulTable[mulTable[conjugator][element]][inverseOf(mulTable, conjugator)]] = true;
  }
  return classCount;
}
function centerSize(mulTable: MulTable): number {
  let centralCount = 0;
  for (let element = 0; element < mulTable.length; element++) {
    let commutesWithAll = true;
    for (let other = 0; other < mulTable.length; other++)
      if (mulTable[element][other] !== mulTable[other][element]) { commutesWithAll = false; break; }
    if (commutesWithAll) centralCount++;
  }
  return centralCount;
}

// ---------------------------------------------------------------------------
// Engine core + confidence (from v3, pared down)
// ---------------------------------------------------------------------------
type Domain = 'seq' | 'group';
type ProofTarget = {
  id: string; domain: Domain; def: string;
  proofCost: number; truth: string;
  seqTerms?: number[]; mulTable?: MulTable;
};
type Probe = {
  name: string; cost: number;
  appliesTo: (target: ProofTarget) => boolean;
  sig: (target: ProofTarget) => string;
  agreedValues?: (target: ProofTarget) => number[];
};
const firstTermsProbe = (termCount: number, cost: number): Probe => ({
  name: 'first' + termCount, cost,
  appliesTo: target => target.domain === 'seq',
  sig: target => target.seqTerms!.slice(0, termCount).join(','),
  agreedValues: target => target.seqTerms!.slice(0, termCount),
});
const SEQ_PROBES: Probe[] = [
  firstTermsProbe(3, 1),
  firstTermsProbe(6, 2),
  firstTermsProbe(9, 3),
  { name: 'parity',      cost: 2, appliesTo: target => target.domain === 'seq',
    sig: target => target.seqTerms!.slice(0, 9).map(term => term % 2).join('') },
  { name: 'growthRatio', cost: 3, appliesTo: target => target.domain === 'seq',
    sig: target => (target.seqTerms![FAMILY_TERMS - 1] / target.seqTerms![FAMILY_TERMS - 2]).toFixed(3) },
];
const GROUP_PROBES: Probe[] = [
  { name: 'abelian',       cost: 1, appliesTo: target => target.domain === 'group',
    sig: target => isAbelian(target.mulTable!) ? 'yes' : 'no' },
  { name: 'conjClasses',   cost: 2, appliesTo: target => target.domain === 'group',
    sig: target => '' + conjClassCount(target.mulTable!) },
  { name: 'centerSize',    cost: 2, appliesTo: target => target.domain === 'group',
    sig: target => '' + centerSize(target.mulTable!) },
  { name: 'orderMultiset', cost: 3, appliesTo: target => target.domain === 'group',
    sig: target => orderMultisetSig(target.mulTable!) },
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
function runAdaptive(cast: ProofTarget[], probeMenu: Probe[]): { appliedProbes: Probe[]; clusters: ProofTarget[][]; probeCost: number; trace: string[] } {
  const appliedProbes: Probe[] = [], unappliedProbes = probeMenu.slice(), trace: string[] = [];
  let currentClusters = clustersFor(cast, appliedProbes);
  let suspectPairs = countSuspectPairs(currentClusters);
  while (unappliedProbes.length) {
    let bestCandidate: { probe: Probe; gain: number; ratio: number; idx: number } | null = null;
    for (let i = 0; i < unappliedProbes.length; i++) {
      const hypotheticalPairs = countSuspectPairs(clustersFor(cast, [...appliedProbes, unappliedProbes[i]]));
      const gain = suspectPairs - hypotheticalPairs, ratio = gain / unappliedProbes[i].cost;
      if (gain > 0 && (bestCandidate === null || ratio > bestCandidate.ratio))
        bestCandidate = { probe: unappliedProbes[i], gain, ratio, idx: i };
    }
    if (!bestCandidate) break;
    appliedProbes.push(bestCandidate.probe); unappliedProbes.splice(bestCandidate.idx, 1);
    currentClusters = clustersFor(cast, appliedProbes);
    suspectPairs = countSuspectPairs(currentClusters);
    trace.push(`${bestCandidate.probe.name} (cost ${bestCandidate.probe.cost}, split ${bestCandidate.gain}, pairs -> ${suspectPairs})`);
  }
  return { appliedProbes, clusters: currentClusters, trace,
    probeCost: appliedProbes.reduce((costSum, probe) => costSum + probe.cost, 0) };
}
function clusterEvidenceBits(cast: ProofTarget[], cluster: ProofTarget[], probeMenu: Probe[]): { empiricalBits: number; valueBits: number; survivedCount: number } {
  let empiricalBits = 0, valueBits = 0, survivedCount = 0;
  for (const probe of probeMenu) {
    if (!cluster.every(member => probe.appliesTo(member))) continue;
    if (new Set(cluster.map(member => probe.sig(member))).size > 1) continue;
    survivedCount++;
    const applicableTargets = cast.filter(target => probe.appliesTo(target));
    let agreeingPairs = 0, applicablePairs = 0;
    for (let i = 0; i < applicableTargets.length; i++)
      for (let j = i + 1; j < applicableTargets.length; j++) {
        applicablePairs++;
        if (probe.sig(applicableTargets[i]) === probe.sig(applicableTargets[j])) agreeingPairs++;
      }
    if (applicablePairs > 0) empiricalBits += -Math.log2(Math.max(agreeingPairs, 1) / applicablePairs);
    if (probe.agreedValues) {
      const pinnedValues = probe.agreedValues(cluster[0]);
      valueBits = Math.max(valueBits, pinnedValues.reduce((bitSum, pinnedValue) => bitSum + Math.log2(Math.max(2, Math.abs(pinnedValue))), 0));
    }
  }
  return { empiricalBits, valueBits, survivedCount };
}

// ---------------------------------------------------------------------------
// DIRECTED REDUCTION GRAPH (quasi-metric proof planning)
// ---------------------------------------------------------------------------
type ReductionCostFn = (fromId: string, toId: string) => number;
type ProofPlan = { rootId: string; parentOf: Record<string, string>; totalCost: number };
/* Exact minimum-cost arborescence by brute force over parent assignments
   (cluster sizes here are <= 5, so at most 4^4 = 256 assignments per root). */
function bestProofPlan(cluster: ProofTarget[], reductionCost: ReductionCostFn): ProofPlan {
  let bestPlan: ProofPlan | null = null;
  for (const rootTarget of cluster) {
    const nonRoots = cluster.filter(member => member.id !== rootTarget.id);
    const parentChoices = cluster.map(member => member.id);
    const assignment: Record<string, string> = {};
    const tryAssign = (nonRootIdx: number) => {
      if (nonRootIdx === nonRoots.length) {
        // acyclicity: walk each node up to the root; bail on cycles
        let reachableCount = 0;
        for (const nonRoot of nonRoots) {
          let cursor = nonRoot.id, hops = 0;
          while (cursor !== rootTarget.id && hops <= cluster.length) { cursor = assignment[cursor]; hops++; if (cursor === undefined) break; }
          if (cursor === rootTarget.id) reachableCount++;
        }
        if (reachableCount !== nonRoots.length) return;
        const transferTotal = nonRoots.reduce((costSum, nonRoot) => costSum + reductionCost(assignment[nonRoot.id], nonRoot.id), 0);
        const planCost = rootTarget.proofCost + transferTotal;
        if (!bestPlan || planCost < bestPlan.totalCost)
          bestPlan = { rootId: rootTarget.id, parentOf: { ...assignment }, totalCost: planCost };
        return;
      }
      for (const parentCandidate of parentChoices) {
        if (parentCandidate === nonRoots[nonRootIdx].id) continue;
        assignment[nonRoots[nonRootIdx].id] = parentCandidate;
        tryAssign(nonRootIdx + 1);
      }
      delete assignment[nonRoots[nonRootIdx].id];
    };
    tryAssign(0);
  }
  if (!bestPlan) throw new Error('no proof plan found');
  return bestPlan;
}

// ---------------------------------------------------------------------------
// GAUNTLET 1 — the Catalan bijection family among decoys
// ---------------------------------------------------------------------------
function catalanGauntletCast(): ProofTarget[] {
  return [
    { id: 'DYCK',  domain: 'seq', def: 'Dyck paths (DFS brute)',                proofCost: 4,  truth: 'CATALAN', seqTerms: dyckPathCounts() },
    { id: 'TREE',  domain: 'seq', def: 'binary trees (structural recursion)',   proofCost: 6,  truth: 'CATALAN', seqTerms: binaryTreeCounts() },
    { id: 'TRIA',  domain: 'seq', def: 'polygon triangulations',                proofCost: 9,  truth: 'CATALAN', seqTerms: polygonTriangulationCounts() },
    { id: 'MATCH', domain: 'seq', def: 'non-crossing matchings',                proofCost: 7,  truth: 'CATALAN', seqTerms: nonCrossingMatchingCounts() },
    { id: 'AV123', domain: 'seq', def: '123-avoiding perms (Heap brute)',       proofCost: 10, truth: 'CATALAN', seqTerms: avoid123PermCounts() },
    { id: 'BELL',  domain: 'seq', def: 'set partitions (Bell, enumeration)',    proofCost: 8,  truth: 'BELL',    seqTerms: bellNumbersViaPartitionEnumeration() },
    { id: 'INVOL', domain: 'seq', def: 'involutions',                           proofCost: 5,  truth: 'INVOL',   seqTerms: involutionCounts() },
    { id: 'MOTZ',  domain: 'seq', def: 'Motzkin paths (DFS brute)',             proofCost: 7,  truth: 'MOTZ',    seqTerms: motzkinPathCounts() },
    { id: 'SUBS',  domain: 'seq', def: 'subsets of an n-set',                   proofCost: 2,  truth: 'POW2',    seqTerms: subsetCounts() },
    { id: 'FACT',  domain: 'seq', def: 'all permutations',                      proofCost: 3,  truth: 'FACT',    seqTerms: factorialCounts() },
  ];
}

// ---------------------------------------------------------------------------
// GAUNTLET 2 — the five groups of order 8, scrambled, two copies each
// ---------------------------------------------------------------------------
function order8GauntletCast(): ProofTarget[] {
  const z8 = znTable(8);
  const z4z2 = directProduct(znTable(4), znTable(2));
  const z2cubed = directProduct(directProduct(znTable(2), znTable(2)), znTable(2));
  const dihedral = d4Table();
  const quaternion = q8Table();
  const scrambleA = [3, 7, 0, 5, 1, 6, 2, 4], scrambleB = [6, 2, 4, 0, 7, 3, 5, 1];
  const menagerie: { tag: string; mulTable: MulTable; proofCost: number }[] = [
    { tag: 'Z8',   mulTable: z8,        proofCost: 5 },
    { tag: 'Z4Z2', mulTable: z4z2,      proofCost: 6 },
    { tag: 'Z2c',  mulTable: z2cubed,   proofCost: 4 },
    { tag: 'D4',   mulTable: dihedral,  proofCost: 8 },
    { tag: 'Q8',   mulTable: quaternion, proofCost: 9 },
  ];
  const gauntletCast: ProofTarget[] = [];
  for (const species of menagerie) {
    gauntletCast.push({ id: species.tag + 'a', domain: 'group', def: species.tag + ' scrambled A',
      proofCost: species.proofCost, truth: species.tag, mulTable: relabelTable(species.mulTable, scrambleA) });
    gauntletCast.push({ id: species.tag + 'b', domain: 'group', def: species.tag + ' scrambled B',
      proofCost: species.proofCost + 2, truth: species.tag, mulTable: relabelTable(species.mulTable, scrambleB) });
  }
  return gauntletCast;
}

// ---------------------------------------------------------------------------
// Scoring: do discovered clusters EXACTLY match the mathematical truth?
// ---------------------------------------------------------------------------
function gauntletVerdict(label: string, cast: ProofTarget[], clusters: ProofTarget[][]): boolean {
  const truthPartition: Record<string, string[]> = {};
  cast.forEach(target => (truthPartition[target.truth] || (truthPartition[target.truth] = [])).push(target.id));
  const truthKeySet = new Set(Object.values(truthPartition).map(memberIds => memberIds.sort().join(',')));
  const foundKeySet = new Set(clusters.map(cluster => cluster.map(target => target.id).sort().join(',')));
  const exactMatch = truthKeySet.size === foundKeySet.size && [...truthKeySet].every(key => foundKeySet.has(key));
  console.log(`${label} VERDICT: ${exactMatch ? 'HIT — clusters exactly match mathematical truth (never shown to the engine)' : 'MISS — clusters differ from truth'}`);
  return exactMatch;
}

function main(): void {
  console.log('EQUIVALENCE ENGINE v4 — reductions + gauntlet, ' + new Date().toISOString());

  // ---------- GAUNTLET 1: Catalan family ----------
  console.log('\n########## GAUNTLET 1: Catalan bijection family among decoys ##########');
  const catalanCast = catalanGauntletCast();
  for (const target of catalanCast)
    console.log(`  ${target.id.padEnd(6)} ${target.def.padEnd(40)} -> ${target.seqTerms!.slice(0, 7).join(',')}...`);
  const catalanRun = runAdaptive(catalanCast, SEQ_PROBES);
  console.log(`probe trace: ${catalanRun.trace.join('  |  ')}`);
  console.log(`clusters: ${catalanRun.clusters.map(cluster => '{' + cluster.map(target => target.id).join(',') + '}').join(' ')}`);
  const catalanHit = gauntletVerdict('G1', catalanCast, catalanRun.clusters);
  for (const cluster of catalanRun.clusters.filter(cluster => cluster.length > 1)) {
    const evidence = clusterEvidenceBits(catalanCast, cluster, SEQ_PROBES);
    console.log(`  confidence {${cluster.map(target => target.id).join(',')}}: empirical ${evidence.empiricalBits.toFixed(2)} bits over ${evidence.survivedCount} probes, valueBits ${evidence.valueBits.toFixed(1)}`);
  }
  // The Bell near-miss, explicitly:
  const bellTerms = catalanCast.find(target => target.id === 'BELL')!.seqTerms!;
  const dyckTerms = catalanCast.find(target => target.id === 'DYCK')!.seqTerms!;
  let sharedPrefixLength = 0;
  while (sharedPrefixLength < FAMILY_TERMS && bellTerms[sharedPrefixLength] === dyckTerms[sharedPrefixLength]) sharedPrefixLength++;
  console.log(`Bell-vs-Catalan natural near-miss: first ${sharedPrefixLength} terms agree (${bellTerms.slice(0, sharedPrefixLength + 1).join(',')} vs ${dyckTerms.slice(0, sharedPrefixLength + 1).join(',')})`);

  // ---------- GAUNTLET 2: groups of order 8 ----------
  console.log('\n########## GAUNTLET 2: the five groups of order 8, scrambled ##########');
  const order8Cast = order8GauntletCast();
  const order8Run = runAdaptive(order8Cast, GROUP_PROBES);
  console.log(`probe trace: ${order8Run.trace.join('  |  ')}`);
  console.log(`clusters: ${order8Run.clusters.map(cluster => '{' + cluster.map(target => target.id).join(',') + '}').join(' ')}`);
  const order8Hit = gauntletVerdict('G2', order8Cast, order8Run.clusters);
  // D4-vs-Q8 cheap-probe agreement, explicitly:
  const d4Probe = order8Cast.find(target => target.id === 'D4a')!, q8Probe = order8Cast.find(target => target.id === 'Q8a')!;
  console.log(`D4-vs-Q8 cheap agreement: abelian ${isAbelian(d4Probe.mulTable!)}/${isAbelian(q8Probe.mulTable!)}, conjClasses ${conjClassCount(d4Probe.mulTable!)}/${conjClassCount(q8Probe.mulTable!)}, centerSize ${centerSize(d4Probe.mulTable!)}/${centerSize(q8Probe.mulTable!)} — only orderMultiset splits: ${orderMultisetSig(d4Probe.mulTable!)} vs ${orderMultisetSig(q8Probe.mulTable!)}`);

  // ---------- DIRECTED REDUCTION GRAPH on the discovered Catalan cluster ----------
  console.log('\n########## REDUCTION GRAPH: honest proof economics on the Catalan cluster ##########');
  const catalanCluster = catalanRun.clusters.find(cluster => cluster.some(target => target.id === 'DYCK'))!;
  /* Hand-assigned ASYMMETRIC reduction costs (demo numbers, flagged):
     TREE is the textbook hub — cheap reductions outward; DYCK is concrete and
     cheap to prove but expensive to reduce FROM (its proofs don't generalize). */
  const reductionCostTable: Record<string, number> = {
    'TREE>DYCK': 1, 'TREE>TRIA': 2, 'TREE>MATCH': 2, 'TREE>AV123': 3,
    'DYCK>TREE': 6, 'TRIA>TREE': 3, 'MATCH>TREE': 3, 'AV123>TREE': 5,
  };
  const reductionCost: ReductionCostFn = (fromId, toId) =>
    reductionCostTable[fromId + '>' + toId] ?? 7; // unlisted pairs: expensive default
  const honestPlan = bestProofPlan(catalanCluster, reductionCost);
  const naiveCheapestCost = Math.min(...catalanCluster.map(target => target.proofCost));
  const bruteCost = catalanCluster.reduce((costSum, target) => costSum + target.proofCost, 0);
  console.log(`old free-transfer claim: prove cheapest member (${naiveCheapestCost}) and the rest "fall out free"`);
  console.log(`honest plan: root=${honestPlan.rootId} (prove from scratch), reductions: ${Object.entries(honestPlan.parentOf).map(([childId, parentId]) => parentId + '->' + childId).join(', ')}`);
  console.log(`honest total=${honestPlan.totalCost} vs brute(all five separately)=${bruteCost} vs old-naive-claim=${naiveCheapestCost}`);
  console.log(`root choice: cheapest-to-prove member is ${catalanCluster.reduce((cheapest, target) => target.proofCost < cheapest.proofCost ? target : cheapest).id}; optimal root is ${honestPlan.rootId} -> ${honestPlan.rootId === catalanCluster.reduce((cheapest, target) => target.proofCost < cheapest.proofCost ? target : cheapest).id ? 'same (transfer costs did not flip it)' : 'DIFFERENT — asymmetric transfer costs flipped the choice'}`);

  console.log(`\nRUNG 4 SUMMARY: G1 ${catalanHit ? 'HIT' : 'MISS'}, G2 ${order8Hit ? 'HIT' : 'MISS'} — hit rate ${(catalanHit ? 1 : 0) + (order8Hit ? 1 : 0)}/2`);
}

main();
