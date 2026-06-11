/* ============================================================================
   EQUIVALENCE ENGINE v6 — AUTO-GENERATED LIBRARY GAUNTLET, PARALLEL EDITION
   ----------------------------------------------------------------------------
   The standing objection to v4/v5: "the equivalences were nature's, but YOU
   picked the line-up." v6 removes the curation at small scale:
   - The library is GENERATED MECHANICALLY: every group of order 2..15 — the
     complete classification, 27 isomorphism classes — built from five standard
     constructors only (cyclic Zn, direct products, dihedral Dn, dicyclic Dic_n,
     and A4 via parity-filtering all 24 permutations). No group is hand-tuned.
   - Scrambles come from a SEEDED PRNG (mulberry32 + Fisher-Yates), not from
     hand-written permutations. Change the seed, the whole line-up changes.
   - PARALLEL (new in this edition): a worker pool (node:worker_threads) runs
       Axis A — within one run, each probe's signature column computes on its
                own core (the matrix is cached; the serial draft recomputed
                every candidate signature every round, so this is strictly
                less work with identical information);
       Axis B — the stability sweep fans out to MANY seeds at once. Parallelism
                converts "2 seeds checked" into "200 seeds checked" for similar
                wall-clock — a far stronger no-curation claim.
     Honesty: parallelism changes WALL CLOCK only. Every trial is deterministic
     per seed; the sweep runs the same seeds serially and parallel and asserts
     the verdicts are identical. Adaptive probe SELECTION stays sequential by
     design — it models which questions a human must pay for (cost economy),
     not compute scheduling.
   Known mathematical structure being tested against (not told to the engine):
     orders 4: Z4,V4 | 6: Z6,D3 | 8: Z8,Z4xZ2,Z2^3,D4,Q8(=Dic2) | 9: Z9,Z3xZ3
     10: Z10,D5 | 12: Z12,Z6xZ2,D6,Dic3,A4 | 14: Z14,D7 | 15: Z15 | primes: Zp
   Note: order 16 (14 groups, incl. the famous Z8xZ2-vs-modular-group
   element-order-multiset TIE) is deliberately the NEXT step — it needs a
   stronger probe and is queued separately.
   Run: node equivalence-engine-v6.ts        (Node >= 23, type stripping)
   ============================================================================ */

import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32) + Fisher-Yates — scrambles are mechanical, not curated
// ---------------------------------------------------------------------------
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
function randomPermutation(size: number, nextRandom: () => number): number[] {
  const permutation = Array.from({ length: size }, (_, posIdx) => posIdx);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(nextRandom() * (i + 1));
    const held = permutation[i]; permutation[i] = permutation[j]; permutation[j] = held;
  }
  return permutation;
}

// ---------------------------------------------------------------------------
// Group constructors (the five mechanical families)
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
function dihedralTable(sideCount: number): MulTable {
  const rotation = Array.from({ length: sideCount }, (_, vertexIdx) => (vertexIdx + 1) % sideCount);
  const reflection = Array.from({ length: sideCount }, (_, vertexIdx) => (sideCount - vertexIdx) % sideCount);
  return closureGroupTable([rotation, reflection], sideCount);
}
/* Dicyclic of order 4n: a^(2n)=1, b^2=a^n, b a b^-1 = a^-1. Element a^i b^j, index j*2n+i. */
function dicyclicTable(halfOrder: number): MulTable {
  const cycleLen = 2 * halfOrder;
  const indexOf = (rotPart: number, flipPart: number) => flipPart * cycleLen + ((rotPart % cycleLen) + cycleLen) % cycleLen;
  const dicyclic = Array.from({ length: 2 * cycleLen }, () => new Array(2 * cycleLen).fill(0));
  for (let leftRot = 0; leftRot < cycleLen; leftRot++) for (let leftFlip = 0; leftFlip < 2; leftFlip++)
    for (let rightRot = 0; rightRot < cycleLen; rightRot++) for (let rightFlip = 0; rightFlip < 2; rightFlip++) {
      let productRot: number, productFlip: number;
      if (leftFlip === 0) { productRot = leftRot + rightRot; productFlip = rightFlip; }
      else if (rightFlip === 0) { productRot = leftRot - rightRot; productFlip = 1; }
      else { productRot = leftRot - rightRot + halfOrder; productFlip = 0; } // b^2 = a^n
      dicyclic[indexOf(leftRot, leftFlip)][indexOf(rightRot, rightFlip)] = indexOf(productRot, productFlip);
    }
  return dicyclic;
}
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
function relabelTable(mulTable: MulTable, newLabelOf: number[]): MulTable {
  const groupOrder = mulTable.length;
  const relabeledTable = Array.from({ length: groupOrder }, () => new Array(groupOrder).fill(0));
  for (let i = 0; i < groupOrder; i++) for (let j = 0; j < groupOrder; j++)
    relabeledTable[newLabelOf[i]][newLabelOf[j]] = newLabelOf[mulTable[i][j]];
  return relabeledTable;
}

// ---------------------------------------------------------------------------
// THE LIBRARY: complete classification, orders 2..15, generated mechanically
// ---------------------------------------------------------------------------
function generateLibrary(): { tag: string; mulTable: MulTable }[] {
  const library: { tag: string; mulTable: MulTable }[] = [];
  // cyclic groups for every order 2..15
  for (let order = 2; order <= 15; order++) library.push({ tag: 'Z' + order, mulTable: znTable(order) });
  // non-cyclic abelian: direct products (up to isomorphism, orders <= 15)
  library.push({ tag: 'Z2xZ2',   mulTable: directProduct(znTable(2), znTable(2)) });          // order 4
  library.push({ tag: 'Z4xZ2',   mulTable: directProduct(znTable(4), znTable(2)) });          // order 8
  library.push({ tag: 'Z2cubed', mulTable: directProduct(directProduct(znTable(2), znTable(2)), znTable(2)) }); // order 8
  library.push({ tag: 'Z3xZ3',   mulTable: directProduct(znTable(3), znTable(3)) });          // order 9
  library.push({ tag: 'Z6xZ2',   mulTable: directProduct(znTable(6), znTable(2)) });          // order 12
  // dihedral (nonabelian for n >= 3): D3(ord 6), D4(8), D5(10), D6(12), D7(14)
  for (const sideCount of [3, 4, 5, 6, 7]) library.push({ tag: 'D' + sideCount, mulTable: dihedralTable(sideCount) });
  // dicyclic: Dic2 = Q8 (order 8), Dic3 (order 12)
  library.push({ tag: 'Q8',   mulTable: dicyclicTable(2) });
  library.push({ tag: 'Dic3', mulTable: dicyclicTable(3) });
  // alternating
  library.push({ tag: 'A4', mulTable: a4Table() });
  return library;
}

// ---------------------------------------------------------------------------
// Probes (identity hoisted once per table — scale hygiene for order 16+)
// ---------------------------------------------------------------------------
function identityOf(mulTable: MulTable): number {
  for (let candidate = 0; candidate < mulTable.length; candidate++) {
    let actsAsIdentity = true;
    for (let i = 0; i < mulTable.length; i++)
      if (mulTable[candidate][i] !== i || mulTable[i][candidate] !== i) { actsAsIdentity = false; break; }
    if (actsAsIdentity) return candidate;
  }
  throw new Error('no identity — not a group table');
}
function inverseOf(mulTable: MulTable, element: number, identity: number): number {
  for (let candidate = 0; candidate < mulTable.length; candidate++)
    if (mulTable[element][candidate] === identity) return candidate;
  throw new Error('no inverse');
}
function elementOrder(mulTable: MulTable, element: number, identity: number): number {
  let accumulated = element, exponent = 1;
  while (accumulated !== identity) { accumulated = mulTable[accumulated][element]; exponent++; }
  return exponent;
}
function orderMultisetSig(mulTable: MulTable): string {
  const identity = identityOf(mulTable);
  return mulTable.map((_, element) => elementOrder(mulTable, element, identity))
    .sort((x, y) => x - y).join('.');
}
function isAbelian(mulTable: MulTable): boolean {
  for (let i = 0; i < mulTable.length; i++) for (let j = i + 1; j < mulTable.length; j++)
    if (mulTable[i][j] !== mulTable[j][i]) return false;
  return true;
}
function conjClassCount(mulTable: MulTable): number {
  const groupOrder = mulTable.length;
  const identity = identityOf(mulTable);
  const alreadyClassed = new Array(groupOrder).fill(false);
  let classCount = 0;
  for (let element = 0; element < groupOrder; element++) {
    if (alreadyClassed[element]) continue;
    classCount++;
    for (let conjugator = 0; conjugator < groupOrder; conjugator++)
      alreadyClassed[mulTable[mulTable[conjugator][element]][inverseOf(mulTable, conjugator, identity)]] = true;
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

type ProbeName = 'size' | 'abelian' | 'conjClasses' | 'centerSize' | 'orderMultiset';
const PROBE_COST: Record<ProbeName, number> = {
  size: 1, abelian: 1, conjClasses: 2, centerSize: 2, orderMultiset: 3,
};
const PROBE_NAMES: ProbeName[] = ['size', 'abelian', 'conjClasses', 'centerSize', 'orderMultiset'];
function signatureOf(probeName: ProbeName, mulTable: MulTable): string {
  switch (probeName) {
    case 'size':          return '' + mulTable.length;
    case 'abelian':       return isAbelian(mulTable) ? 'yes' : 'no';
    case 'conjClasses':   return '' + conjClassCount(mulTable);
    case 'centerSize':    return '' + centerSize(mulTable);
    case 'orderMultiset': return orderMultisetSig(mulTable);
  }
}

// ---------------------------------------------------------------------------
// Engine core — adaptive selection over a CACHED signature matrix.
// (The serial draft recomputed every candidate signature every round; the cache
// is the same information, computed once. Cost accounting is unchanged: the
// engine still only "pays" for probes it APPLIES — that models human effort.)
// ---------------------------------------------------------------------------
type ProofTarget = { id: string; truth: string; mulTable: MulTable };
type SigMatrix = Record<ProbeName, string[]>; // probe -> signature per target index

function clustersByApplied(targetCount: number, appliedProbes: ProbeName[], sigMatrix: SigMatrix): number[][] {
  const clustersBySignature: Record<string, number[]> = {};
  for (let targetIdx = 0; targetIdx < targetCount; targetIdx++) {
    const signatureKey = appliedProbes.map(probeName => probeName + '=' + sigMatrix[probeName][targetIdx]).join('§');
    (clustersBySignature[signatureKey] || (clustersBySignature[signatureKey] = [])).push(targetIdx);
  }
  return Object.values(clustersBySignature);
}
const countSuspectPairs = (clusterList: number[][]): number =>
  clusterList.reduce((pairSum, cluster) => pairSum + cluster.length * (cluster.length - 1) / 2, 0);

function runAdaptiveCached(targetCount: number, sigMatrix: SigMatrix):
  { clusterIdxLists: number[][]; probeCost: number; trace: string[]; appliedProbes: ProbeName[] } {
  const appliedProbes: ProbeName[] = [], unappliedProbes = PROBE_NAMES.slice(), trace: string[] = [];
  let currentClusters = clustersByApplied(targetCount, appliedProbes, sigMatrix);
  let suspectPairs = countSuspectPairs(currentClusters);
  while (unappliedProbes.length) {
    let bestCandidate: { probeName: ProbeName; gain: number; ratio: number; idx: number } | null = null;
    for (let i = 0; i < unappliedProbes.length; i++) {
      const hypotheticalPairs = countSuspectPairs(
        clustersByApplied(targetCount, [...appliedProbes, unappliedProbes[i]], sigMatrix));
      const gain = suspectPairs - hypotheticalPairs, ratio = gain / PROBE_COST[unappliedProbes[i]];
      if (gain > 0 && (bestCandidate === null || ratio > bestCandidate.ratio))
        bestCandidate = { probeName: unappliedProbes[i], gain, ratio, idx: i };
    }
    if (!bestCandidate) break;
    appliedProbes.push(bestCandidate.probeName); unappliedProbes.splice(bestCandidate.idx, 1);
    currentClusters = clustersByApplied(targetCount, appliedProbes, sigMatrix);
    suspectPairs = countSuspectPairs(currentClusters);
    trace.push(`${bestCandidate.probeName} (cost ${PROBE_COST[bestCandidate.probeName]}, split ${bestCandidate.gain}, pairs -> ${suspectPairs})`);
  }
  return { clusterIdxLists: currentClusters, trace, appliedProbes,
    probeCost: appliedProbes.reduce((costSum, probeName) => costSum + PROBE_COST[probeName], 0) };
}

function computeSigMatrixSerial(cast: ProofTarget[]): SigMatrix {
  const sigMatrix = {} as SigMatrix;
  for (const probeName of PROBE_NAMES)
    sigMatrix[probeName] = cast.map(target => signatureOf(probeName, target.mulTable));
  return sigMatrix;
}

// ---------------------------------------------------------------------------
// One full gauntlet trial for a given seed (deterministic; runs anywhere)
// ---------------------------------------------------------------------------
type TrialVerdict = {
  seed: number; exact: boolean; clusterCount: number; truthCount: number;
  falseMergePairs: number; missedTruePairs: number;
  probeOrder: string[]; probeCost: number; ms: number;
};
function buildScrambledCast(seed: number, copiesPerClass: number): ProofTarget[] {
  const library = generateLibrary();
  const nextRandom = mulberry32(seed);
  const scrambledCast: ProofTarget[] = [];
  for (const species of library)
    for (let copyIdx = 0; copyIdx < copiesPerClass; copyIdx++)
      scrambledCast.push({
        id: species.tag + '#' + copyIdx,
        truth: species.tag,
        mulTable: relabelTable(species.mulTable, randomPermutation(species.mulTable.length, nextRandom)),
      });
  return scrambledCast;
}
function scoreAgainstTruth(cast: ProofTarget[], clusterIdxLists: number[][]):
  { exact: boolean; falseMergePairs: number; missedTruePairs: number; truthCount: number } {
  const truthPartition: Record<string, string[]> = {};
  cast.forEach(target => (truthPartition[target.truth] || (truthPartition[target.truth] = [])).push(target.id));
  const truthKeySet = new Set(Object.values(truthPartition).map(memberIds => memberIds.sort().join(',')));
  const foundKeySet = new Set(clusterIdxLists.map(cluster => cluster.map(idx => cast[idx].id).sort().join(',')));
  const exact = truthKeySet.size === foundKeySet.size && [...truthKeySet].every(partKey => foundKeySet.has(partKey));
  let falseMergePairs = 0, missedTruePairs = 0;
  for (const cluster of clusterIdxLists)
    for (let i = 0; i < cluster.length; i++) for (let j = i + 1; j < cluster.length; j++)
      if (cast[cluster[i]].truth !== cast[cluster[j]].truth) falseMergePairs++;
  const clusterOf: Record<string, number> = {};
  clusterIdxLists.forEach((cluster, clusterIdx) => cluster.forEach(idx => clusterOf[cast[idx].id] = clusterIdx));
  for (const memberIds of Object.values(truthPartition))
    for (let i = 0; i < memberIds.length; i++) for (let j = i + 1; j < memberIds.length; j++)
      if (clusterOf[memberIds[i]] !== clusterOf[memberIds[j]]) missedTruePairs++;
  return { exact, falseMergePairs, missedTruePairs, truthCount: Object.keys(truthPartition).length };
}
function gauntletTrial(seed: number, copiesPerClass: number): TrialVerdict {
  const startedAt = performance.now();
  const cast = buildScrambledCast(seed, copiesPerClass);
  const sigMatrix = computeSigMatrixSerial(cast);
  const adaptiveRun = runAdaptiveCached(cast.length, sigMatrix);
  const verdict = scoreAgainstTruth(cast, adaptiveRun.clusterIdxLists);
  return {
    seed, exact: verdict.exact, clusterCount: adaptiveRun.clusterIdxLists.length,
    truthCount: verdict.truthCount, falseMergePairs: verdict.falseMergePairs,
    missedTruePairs: verdict.missedTruePairs, probeOrder: adaptiveRun.appliedProbes,
    probeCost: adaptiveRun.probeCost, ms: performance.now() - startedAt,
  };
}

// ---------------------------------------------------------------------------
// Worker pool — generic job queue drained by N workers (this same file is the
// worker script; the isMainThread branch below decides which role runs).
// ---------------------------------------------------------------------------
type PoolJob =
  | { kind: 'sigColumn'; probeName: ProbeName; tables: MulTable[] }
  | { kind: 'trial'; seed: number; copiesPerClass: number };
type PoolReply =
  | { kind: 'sigColumn'; probeName: ProbeName; signatures: string[] }
  | { kind: 'trial'; trialVerdict: TrialVerdict };

if (!isMainThread) {
  parentPort!.on('message', (poolJob: PoolJob) => {
    if (poolJob.kind === 'sigColumn') {
      const signatures = poolJob.tables.map(scrambledTable => signatureOf(poolJob.probeName, scrambledTable));
      parentPort!.postMessage({ kind: 'sigColumn', probeName: poolJob.probeName, signatures } satisfies PoolReply);
    } else {
      parentPort!.postMessage({ kind: 'trial', trialVerdict: gauntletTrial(poolJob.seed, poolJob.copiesPerClass) } satisfies PoolReply);
    }
  });
}

class WorkerPool {
  private workers: Worker[] = [];
  private idleWorkers: Worker[] = [];
  private waiters: ((freedWorker: Worker) => void)[] = [];
  readonly workerCount: number;
  constructor(workerCount: number) {
    this.workerCount = workerCount;
    for (let i = 0; i < workerCount; i++) {
      const poolWorker = new Worker(fileURLToPath(import.meta.url));
      this.workers.push(poolWorker); this.idleWorkers.push(poolWorker);
    }
  }
  private acquire(): Promise<Worker> {
    const idleWorker = this.idleWorkers.pop();
    if (idleWorker) return Promise.resolve(idleWorker);
    return new Promise(resolveWaiter => this.waiters.push(resolveWaiter));
  }
  private release(freedWorker: Worker): void {
    const nextWaiter = this.waiters.shift();
    if (nextWaiter) nextWaiter(freedWorker); else this.idleWorkers.push(freedWorker);
  }
  submit(poolJob: PoolJob): Promise<PoolReply> {
    return this.acquire().then(assignedWorker => new Promise<PoolReply>((resolve, reject) => {
      const onReply = (poolReply: PoolReply) => {
        assignedWorker.off('error', onWorkerError); this.release(assignedWorker); resolve(poolReply);
      };
      const onWorkerError = (workerError: Error) => {
        assignedWorker.off('message', onReply); this.release(assignedWorker); reject(workerError);
      };
      assignedWorker.once('message', onReply); assignedWorker.once('error', onWorkerError);
      assignedWorker.postMessage(poolJob);
    }));
  }
  async shutdown(): Promise<void> { await Promise.all(this.workers.map(poolWorker => poolWorker.terminate())); }
}

// ---------------------------------------------------------------------------
// THE RUN — Phase 1: single-seed deep run (Axis A, parallel signature matrix).
//           Phase 2: 200-seed sweep, serial THEN parallel (Axis B), verdicts
//           asserted identical, wall-clock compared. Progress streams as
//           chunks complete (no silent long job).
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  const showcaseSeed = 20260611;
  const copiesPerClass = 2;
  const workerCount = Math.max(1, Math.min(availableParallelism() - 1, 8));
  console.log(`EQUIVALENCE ENGINE v6 (parallel) — auto-generated library gauntlet, ` + new Date().toISOString());
  console.log(`worker pool: ${workerCount} workers (of ${availableParallelism()} logical cores)`);

  const pool = new WorkerPool(workerCount);
  try {
    // ---- PHASE 1: one seed, signature matrix computed across the pool -----
    const library = generateLibrary();
    console.log(`\nPHASE 1 — seed ${showcaseSeed}: library = ${library.length} isomorphism classes (orders 2..15, complete)`);
    const cast = buildScrambledCast(showcaseSeed, copiesPerClass);
    console.log(`cast: ${cast.length} PRNG-scrambled tables (${copiesPerClass} per class, scrambles not hand-chosen)`);

    const serialMatrixStart = performance.now();
    const serialMatrix = computeSigMatrixSerial(cast);
    const serialMatrixMs = performance.now() - serialMatrixStart;

    const parallelMatrixStart = performance.now();
    const scrambledTables = cast.map(target => target.mulTable);
    const columnReplies = await Promise.all(
      PROBE_NAMES.map(probeName => pool.submit({ kind: 'sigColumn', probeName, tables: scrambledTables })));
    const parallelMatrix = {} as SigMatrix;
    for (const columnReply of columnReplies)
      if (columnReply.kind === 'sigColumn') parallelMatrix[columnReply.probeName] = columnReply.signatures;
    const parallelMatrixMs = performance.now() - parallelMatrixStart;

    const matrixIdentical = PROBE_NAMES.every(probeName =>
      serialMatrix[probeName].join('|') === parallelMatrix[probeName].join('|'));
    console.log(`signature matrix: serial ${serialMatrixMs.toFixed(1)}ms vs pool ${parallelMatrixMs.toFixed(1)}ms — identical: ${matrixIdentical ? 'yes' : 'NO (BUG)'}`);
    if (!matrixIdentical) throw new Error('parallel signature matrix diverged from serial');

    const showcaseRun = runAdaptiveCached(cast.length, parallelMatrix);
    const showcaseVerdict = scoreAgainstTruth(cast, showcaseRun.clusterIdxLists);
    console.log(`probe trace: ${showcaseRun.trace.join('  |  ')}`);
    console.log(`clusters found: ${showcaseRun.clusterIdxLists.length} (truth: ${showcaseVerdict.truthCount})`);
    console.log(`false-merge pairs: ${showcaseVerdict.falseMergePairs}   missed true pairs: ${showcaseVerdict.missedTruePairs}`);
    console.log(`probe cost spent: ${showcaseRun.probeCost} of ${PROBE_NAMES.reduce((costSum, probeName) => costSum + PROBE_COST[probeName], 0)} available`);
    console.log(`G5 VERDICT (seed ${showcaseSeed}): ${showcaseVerdict.exact
      ? 'HIT — full classification of groups of order <16 recovered from PRNG-scrambled tables'
      : 'MISS — see diagnostics above'}`);

    // ---- PHASE 2: the sweep — 200 seeds, serial then parallel -------------
    const sweepSeeds: number[] = [showcaseSeed, 777];
    for (let i = 0; sweepSeeds.length < 200; i++) sweepSeeds.push(1000 + i * 7919); // 7919 = 1000th prime, arbitrary stride
    console.log(`\nPHASE 2 — stability sweep: ${sweepSeeds.length} seeds, every line-up freshly PRNG-scrambled`);

    const serialSweepStart = performance.now();
    const serialTrials: TrialVerdict[] = [];
    for (const sweepSeed of sweepSeeds) {
      serialTrials.push(gauntletTrial(sweepSeed, copiesPerClass));
      if (serialTrials.length % 50 === 0)
        console.log(`  serial: ${serialTrials.length}/${sweepSeeds.length} trials done (${(performance.now() - serialSweepStart).toFixed(0)}ms)`);
    }
    const serialSweepMs = performance.now() - serialSweepStart;

    const parallelSweepStart = performance.now();
    let parallelDoneCount = 0;
    const sweepReplies = await Promise.all(sweepSeeds.map(sweepSeed =>
      pool.submit({ kind: 'trial', seed: sweepSeed, copiesPerClass }).then(sweepReply => {
        parallelDoneCount++;
        if (parallelDoneCount % 50 === 0)
          console.log(`  parallel: ${parallelDoneCount}/${sweepSeeds.length} trials done (${(performance.now() - parallelSweepStart).toFixed(0)}ms)`);
        return sweepReply;
      })));
    const parallelSweepMs = performance.now() - parallelSweepStart;
    const parallelTrials = sweepReplies
      .map(sweepReply => sweepReply.kind === 'trial' ? sweepReply.trialVerdict : null)
      .filter((trialOrNull): trialOrNull is TrialVerdict => trialOrNull !== null);

    // determinism assertion: parallel must agree with serial on every seed
    const serialTrialBySeed = new Map(serialTrials.map(serialTrial => [serialTrial.seed, serialTrial]));
    let divergentSeeds = 0;
    for (const parallelTrial of parallelTrials) {
      const serialTwin = serialTrialBySeed.get(parallelTrial.seed)!;
      if (serialTwin.exact !== parallelTrial.exact ||
          serialTwin.falseMergePairs !== parallelTrial.falseMergePairs ||
          serialTwin.probeOrder.join(',') !== parallelTrial.probeOrder.join(',')) divergentSeeds++;
    }

    const hitCount = parallelTrials.filter(sweptTrial => sweptTrial.exact).length;
    const missSeeds = parallelTrials.filter(sweptTrial => !sweptTrial.exact).map(sweptTrial => sweptTrial.seed);
    const cleanTrialCount = parallelTrials.filter(sweptTrial => sweptTrial.falseMergePairs === 0).length;
    const probeOrderHistogram: Record<string, number> = {};
    for (const sweptTrial of parallelTrials) {
      const orderKey = sweptTrial.probeOrder.join(' -> ');
      probeOrderHistogram[orderKey] = (probeOrderHistogram[orderKey] || 0) + 1;
    }
    console.log(`\nsweep verdicts: ${hitCount}/${sweepSeeds.length} exact recoveries, zero-false-merge in ${cleanTrialCount}/${sweepSeeds.length}`);
    if (missSeeds.length) console.log(`  MISS seeds: ${missSeeds.join(', ')}`);
    console.log(`probe-order histogram: ${Object.entries(probeOrderHistogram).map(([orderKey, seedTally]) => `[${orderKey}] x${seedTally}`).join('   ')}`);
    console.log(`serial/parallel agreement: ${divergentSeeds === 0 ? 'identical on all seeds' : divergentSeeds + ' DIVERGENT SEEDS (BUG)'}`);
    if (divergentSeeds > 0) throw new Error('parallel sweep diverged from serial — nondeterminism bug');
    console.log(`wall-clock: serial ${serialSweepMs.toFixed(0)}ms vs parallel ${parallelSweepMs.toFixed(0)}ms ` +
      `(speedup x${(serialSweepMs / parallelSweepMs).toFixed(1)} on ${workerCount} workers)`);
    console.log(`\nG5 FINAL: ${hitCount === sweepSeeds.length
      ? `HIT at scale — ${sweepSeeds.length}/${sweepSeeds.length} PRNG line-ups fully classified, zero false merges, zero curation`
      : `${hitCount}/${sweepSeeds.length} — investigate MISS seeds above`}`);
  } finally {
    await pool.shutdown();
  }
}

if (isMainThread) main();
