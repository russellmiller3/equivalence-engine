/* ============================================================================
   EQUIVALENCE ENGINE v5 — GAUNTLET RELIABILITY ROUND (Rung 4, trials 3-5)
   ----------------------------------------------------------------------------
   v4 scored 2/2 (Catalan family; groups of order 8). "Reliably" needs more
   trials. This round adds:
   G3: the five groups of ORDER 12 (Z12, Z6xZ2, A4, D6, Dic3), scrambled, two
       copies each. D6 vs Dic3 is the order-12 cousin of D4-vs-Q8: both
       nonabelian, same conjugacy-class count, same center size — only the
       element-order multiset splits them. A4 (even permutations, built by
       parity-filtering all 24) is algorithmically independent of the
       presentation-built Dic3.
   G4: the FIBONACCI family in costume, with a built-in OFFSET LESSON:
       - domino tilings of a 2xn strip            (1,1,2,3,5,...)
       - compositions of n into parts 1 and 2     (1,1,2,3,5,...) [DFS leaves]
       - binary strings with no adjacent 1s       (1,2,3,5,8,...) <- SHIFTED:
         same family, different indexing convention. Term probes must NOT
         merge it (it is literally a different sequence), but the
         shift-invariant probes (recurrence signature, growth ratio) define an
         honest COARSER granularity — "same dynamics" — where it joins, and
         where Lucas (same recurrence, different seed) also belongs.
       Decoys: Pell, Padovan, powers of 2.
       Two verdicts: FINE (exact sequences) and COARSE (same dynamics).
   Verdict count so far including v4: 5 trials.
   Run: node equivalence-engine-v5.ts
   ============================================================================ */

// ---------------------------------------------------------------------------
// Group machinery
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
/* Build a group table from generator permutations by BFS closure. */
function closureGroupTable(generatorPerms: number[][], degree: number): MulTable {
  const permKey = (perm: number[]) => perm.join(',');
  const identityPerm = Array.from({ length: degree }, (_, posIdx) => posIdx);
  const memberPerms: number[][] = [identityPerm];
  const seenKeys = new Set([permKey(identityPerm)]);
  let frontier = [identityPerm];
  while (frontier.length) {
    const nextFrontier: number[][] = [];
    for (const memberPerm of frontier)
      for (const generatorPerm of generatorPerms) {
        const composed = composePerm(generatorPerm, memberPerm);
        if (!seenKeys.has(permKey(composed))) {
          seenKeys.add(permKey(composed)); memberPerms.push(composed); nextFrontier.push(composed);
        }
      }
    frontier = nextFrontier;
  }
  const indexOfPerm: Record<string, number> = {};
  memberPerms.forEach((memberPerm, memberIdx) => indexOfPerm[permKey(memberPerm)] = memberIdx);
  return memberPerms.map(outerPerm => memberPerms.map(innerPerm => indexOfPerm[permKey(composePerm(outerPerm, innerPerm))]));
}
/* A4: filter all 24 permutations of 4 letters down to the even ones. */
function a4Table(): MulTable {
  const allPerms: number[][] = [];
  const workingPerm = [0, 1, 2, 3];
  const heaps = (depth: number) => {
    if (depth === 1) { allPerms.push(workingPerm.slice()); return; }
    for (let i = 0; i < depth; i++) {
      heaps(depth - 1);
      const swapIdx = depth % 2 === 0 ? i : 0;
      const held = workingPerm[swapIdx]; workingPerm[swapIdx] = workingPerm[depth - 1]; workingPerm[depth - 1] = held;
    }
  };
  heaps(4);
  const parityOf = (perm: number[]): number => {
    let inversionCount = 0;
    for (let i = 0; i < perm.length; i++) for (let j = i + 1; j < perm.length; j++)
      if (perm[i] > perm[j]) inversionCount++;
    return inversionCount % 2;
  };
  const evenPerms = allPerms.filter(perm => parityOf(perm) === 0);
  const permKey = (perm: number[]) => perm.join(',');
  const indexOfPerm: Record<string, number> = {};
  evenPerms.forEach((evenPerm, permIdx) => indexOfPerm[permKey(evenPerm)] = permIdx);
  return evenPerms.map(outerPerm => evenPerms.map(innerPerm => indexOfPerm[permKey(composePerm(outerPerm, innerPerm))]));
}
/* D6: closure of hexagon rotation + reflection. */
function d6Table(): MulTable {
  const rotation = [1, 2, 3, 4, 5, 0];
  const reflection = [0, 5, 4, 3, 2, 1];
  return closureGroupTable([rotation, reflection], 6);
}
/* Dic3 (dicyclic of order 12): a^6 = 1, b^2 = a^3, b a b^-1 = a^-1.
   Element = a^i b^j with i in 0..5, j in 0..1; index = j*6 + i. */
function dic3Table(): MulTable {
  const indexOf = (rotPart: number, flipPart: number) => flipPart * 6 + ((rotPart % 6) + 6) % 6;
  const dicyclicTable = Array.from({ length: 12 }, () => new Array(12).fill(0));
  for (let leftRot = 0; leftRot < 6; leftRot++) for (let leftFlip = 0; leftFlip < 2; leftFlip++)
    for (let rightRot = 0; rightRot < 6; rightRot++) for (let rightFlip = 0; rightFlip < 2; rightFlip++) {
      let productRot: number, productFlip: number;
      if (leftFlip === 0) { productRot = leftRot + rightRot; productFlip = rightFlip; }
      else if (rightFlip === 0) { productRot = leftRot - rightRot; productFlip = 1; }
      else { productRot = leftRot - rightRot + 3; productFlip = 0; } // b^2 = a^3
      dicyclicTable[indexOf(leftRot, leftFlip)][indexOf(rightRot, rightFlip)] = indexOf(productRot, productFlip);
    }
  return dicyclicTable;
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
// Fibonacci-family enumerators + decoys
// ---------------------------------------------------------------------------
const SEQ_TERMS = 11;
/* domino tilings of a 2xn strip: place a vertical domino (n-1) or two horizontals (n-2) */
function dominoTilingCounts(): number[] {
  const tilingsByWidth = [1, 1];
  for (let widthIdx = 2; widthIdx < SEQ_TERMS; widthIdx++)
    tilingsByWidth.push(tilingsByWidth[widthIdx - 1] + tilingsByWidth[widthIdx - 2]);
  return tilingsByWidth;
}
/* compositions of n into parts 1 and 2: explicit DFS, counting leaves */
function compositionCounts(): number[] {
  const countCompositions = (remaining: number): number => {
    if (remaining === 0) return 1;
    let leafCount = countCompositions(remaining - 1);
    if (remaining >= 2) leafCount += countCompositions(remaining - 2);
    return leafCount;
  };
  return Array.from({ length: SEQ_TERMS }, (_, sizeIdx) => countCompositions(sizeIdx));
}
/* binary strings of length n with no two adjacent 1s: full enumeration + filter.
   Counts F(n+2) — SHIFTED Fibonacci (the offset lesson). */
function noAdjacentOnesCounts(): number[] {
  return Array.from({ length: SEQ_TERMS }, (_, lengthIdx) => {
    let validCount = 0;
    for (let bitstring = 0; bitstring < (1 << lengthIdx); bitstring++)
      if ((bitstring & (bitstring >> 1)) === 0) validCount++;
    return validCount;
  });
}
function lucasCounts(): number[] {
  const lucasTerms = [2, 1];
  while (lucasTerms.length < SEQ_TERMS) lucasTerms.push(lucasTerms[lucasTerms.length - 1] + lucasTerms[lucasTerms.length - 2]);
  return lucasTerms;
}
function pellCounts(): number[] {
  const pellTerms = [1, 2];
  while (pellTerms.length < SEQ_TERMS) pellTerms.push(2 * pellTerms[pellTerms.length - 1] + pellTerms[pellTerms.length - 2]);
  return pellTerms;
}
function padovanCounts(): number[] {
  const padovanTerms = [1, 1, 1];
  while (padovanTerms.length < SEQ_TERMS) padovanTerms.push(padovanTerms[padovanTerms.length - 2] + padovanTerms[padovanTerms.length - 3]);
  return padovanTerms;
}
function powersOf2Counts(): number[] {
  return Array.from({ length: SEQ_TERMS }, (_, termIdx) => 1 << termIdx);
}
/* Minimal integer linear recurrence (order <= 3) — the shift-invariant probe. */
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
// Engine core
// ---------------------------------------------------------------------------
type Domain = 'seq' | 'group';
type ProofTarget = {
  id: string; domain: Domain; def: string; proofCost: number;
  truth: string;        // fine granularity (exact sequence / group iso class)
  dynTruth: string;     // coarse granularity (same dynamics) — sequences only
  seqTerms?: number[]; mulTable?: MulTable;
};
type Probe = {
  name: string; cost: number;
  appliesTo: (target: ProofTarget) => boolean;
  sig: (target: ProofTarget) => string;
};
const firstTermsProbe = (termCount: number, cost: number): Probe => ({
  name: 'first' + termCount, cost,
  appliesTo: target => target.domain === 'seq',
  sig: target => target.seqTerms!.slice(0, termCount).join(','),
});
const FINE_SEQ_PROBES: Probe[] = [
  firstTermsProbe(3, 1), firstTermsProbe(6, 2), firstTermsProbe(9, 3),
  { name: 'recurrence',  cost: 4, appliesTo: target => target.domain === 'seq',
    sig: target => recurrenceSig(target.seqTerms!) },
  { name: 'growthRatio', cost: 3, appliesTo: target => target.domain === 'seq',
    sig: target => (target.seqTerms![SEQ_TERMS - 1] / target.seqTerms![SEQ_TERMS - 2]).toFixed(3) },
];
const DYNAMICS_PROBES: Probe[] = FINE_SEQ_PROBES.filter(probe => probe.name === 'recurrence' || probe.name === 'growthRatio');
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
function runAdaptive(cast: ProofTarget[], probeMenu: Probe[]): { clusters: ProofTarget[][]; probeCost: number; trace: string[] } {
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
  return { clusters: currentClusters, trace,
    probeCost: appliedProbes.reduce((costSum, probe) => costSum + probe.cost, 0) };
}
function gauntletVerdict(label: string, cast: ProofTarget[], clusters: ProofTarget[][], truthKey: 'truth' | 'dynTruth'): boolean {
  const truthPartition: Record<string, string[]> = {};
  cast.forEach(target => (truthPartition[target[truthKey]] || (truthPartition[target[truthKey]] = [])).push(target.id));
  const truthKeySet = new Set(Object.values(truthPartition).map(memberIds => memberIds.sort().join(',')));
  const foundKeySet = new Set(clusters.map(cluster => cluster.map(target => target.id).sort().join(',')));
  const exactMatch = truthKeySet.size === foundKeySet.size && [...truthKeySet].every(partKey => foundKeySet.has(partKey));
  console.log(`${label} VERDICT: ${exactMatch ? 'HIT' : 'MISS'} — clusters ${exactMatch ? 'exactly match' : 'differ from'} mathematical truth at this granularity`);
  return exactMatch;
}

// ---------------------------------------------------------------------------
// Casts
// ---------------------------------------------------------------------------
function order12GauntletCast(): ProofTarget[] {
  const menagerie: { tag: string; mulTable: MulTable; proofCost: number }[] = [
    { tag: 'Z12',  mulTable: znTable(12),                            proofCost: 5 },
    { tag: 'Z6Z2', mulTable: directProduct(znTable(6), znTable(2)),  proofCost: 6 },
    { tag: 'A4',   mulTable: a4Table(),                              proofCost: 9 },
    { tag: 'D6',   mulTable: d6Table(),                              proofCost: 8 },
    { tag: 'Dic3', mulTable: dic3Table(),                            proofCost: 10 },
  ];
  const scrambleA = [7, 2, 9, 4, 11, 0, 5, 10, 1, 8, 3, 6];
  const scrambleB = [4, 8, 0, 11, 2, 6, 10, 1, 9, 5, 7, 3];
  const gauntletCast: ProofTarget[] = [];
  for (const species of menagerie) {
    gauntletCast.push({ id: species.tag + 'a', domain: 'group', def: species.tag + ' scrambled A', dynTruth: species.tag,
      proofCost: species.proofCost, truth: species.tag, mulTable: relabelTable(species.mulTable, scrambleA) });
    gauntletCast.push({ id: species.tag + 'b', domain: 'group', def: species.tag + ' scrambled B', dynTruth: species.tag,
      proofCost: species.proofCost + 2, truth: species.tag, mulTable: relabelTable(species.mulTable, scrambleB) });
  }
  return gauntletCast;
}
function fibonacciGauntletCast(): ProofTarget[] {
  return [
    { id: 'TILE',  domain: 'seq', def: 'domino tilings of 2xn',          proofCost: 5, truth: 'FIB',   dynTruth: 'FIBDYN', seqTerms: dominoTilingCounts() },
    { id: 'COMP',  domain: 'seq', def: 'compositions into 1s and 2s',    proofCost: 6, truth: 'FIB',   dynTruth: 'FIBDYN', seqTerms: compositionCounts() },
    { id: 'STR11', domain: 'seq', def: 'bitstrings, no adjacent 1s',     proofCost: 7, truth: 'FIB+2', dynTruth: 'FIBDYN', seqTerms: noAdjacentOnesCounts() },
    { id: 'LUC',   domain: 'seq', def: 'Lucas numbers',                  proofCost: 4, truth: 'LUC',   dynTruth: 'FIBDYN', seqTerms: lucasCounts() },
    { id: 'PELL',  domain: 'seq', def: 'Pell numbers',                   proofCost: 6, truth: 'PELL',  dynTruth: 'PELLDYN', seqTerms: pellCounts() },
    { id: 'PADO',  domain: 'seq', def: 'Padovan sequence',               proofCost: 6, truth: 'PADO',  dynTruth: 'PADODYN', seqTerms: padovanCounts() },
    { id: 'POW2',  domain: 'seq', def: 'powers of 2',                    proofCost: 2, truth: 'POW2',  dynTruth: 'POW2DYN', seqTerms: powersOf2Counts() },
  ];
}

function main(): void {
  console.log('EQUIVALENCE ENGINE v5 — gauntlet reliability round, ' + new Date().toISOString());

  // ---------- G3: groups of order 12 ----------
  console.log('\n########## G3: the five groups of order 12, scrambled ##########');
  const order12Cast = order12GauntletCast();
  const order12Run = runAdaptive(order12Cast, GROUP_PROBES);
  console.log(`probe trace: ${order12Run.trace.join('  |  ')}`);
  console.log(`clusters: ${order12Run.clusters.map(cluster => '{' + cluster.map(target => target.id).join(',') + '}').join(' ')}`);
  const g3Hit = gauntletVerdict('G3', order12Cast, order12Run.clusters, 'truth');
  const d6Sample = order12Cast.find(target => target.id === 'D6a')!, dic3Sample = order12Cast.find(target => target.id === 'Dic3a')!;
  console.log(`D6-vs-Dic3 cheap agreement: abelian ${isAbelian(d6Sample.mulTable!)}/${isAbelian(dic3Sample.mulTable!)}, conjClasses ${conjClassCount(d6Sample.mulTable!)}/${conjClassCount(dic3Sample.mulTable!)}, centerSize ${centerSize(d6Sample.mulTable!)}/${centerSize(dic3Sample.mulTable!)} — orderMultiset: ${orderMultisetSig(d6Sample.mulTable!)} vs ${orderMultisetSig(dic3Sample.mulTable!)}`);

  // ---------- G4: Fibonacci family, fine granularity ----------
  console.log('\n########## G4-fine: Fibonacci family, exact sequences ##########');
  const fibCast = fibonacciGauntletCast();
  for (const target of fibCast)
    console.log(`  ${target.id.padEnd(6)} ${target.def.padEnd(34)} -> ${target.seqTerms!.slice(0, 8).join(',')}...`);
  const fineRun = runAdaptive(fibCast, FINE_SEQ_PROBES);
  console.log(`probe trace: ${fineRun.trace.join('  |  ')}`);
  console.log(`clusters: ${fineRun.clusters.map(cluster => '{' + cluster.map(target => target.id).join(',') + '}').join(' ')}`);
  const g4FineHit = gauntletVerdict('G4-fine', fibCast, fineRun.clusters, 'truth');
  console.log(`offset lesson: STR11 counts F(n+2) — same family, different indexing. Term probes must keep it separate at fine granularity (and did: ${fineRun.clusters.some(cluster => cluster.length === 1 && cluster[0].id === 'STR11') ? 'yes' : 'NO — check!'}).`);

  // ---------- G4: coarse granularity — "same dynamics" ----------
  console.log('\n########## G4-coarse: same-dynamics granularity (shift-invariant probes only) ##########');
  const coarseRun = runAdaptive(fibCast, DYNAMICS_PROBES);
  console.log(`probe trace: ${coarseRun.trace.join('  |  ')}`);
  console.log(`clusters: ${coarseRun.clusters.map(cluster => '{' + cluster.map(target => target.id).join(',') + '}').join(' ')}`);
  const g4CoarseHit = gauntletVerdict('G4-coarse', fibCast, coarseRun.clusters, 'dynTruth');
  console.log(`expected: {TILE,COMP,STR11,LUC} reunite (same recurrence ord2:[1,1], same growth 1.618) — Lucas BELONGS here (same dynamics, different seed).`);

  console.log(`\nRUNNING GAUNTLET TALLY (v4+v5): G1 HIT, G2 HIT, G3 ${g3Hit ? 'HIT' : 'MISS'}, G4-fine ${g4FineHit ? 'HIT' : 'MISS'}, G4-coarse ${g4CoarseHit ? 'HIT' : 'MISS'}`);
}

main();
