/* ============================================================================
   EQUIVALENCE ENGINE v7 — ORDER 16: THE FIRST KNOWN-HARD NEAR-TRAP WE DIDN'T DESIGN
   ----------------------------------------------------------------------------
   v6 closed the "you curated the line-up" objection for orders 2..15 (200/200).
   Order 16 is where cheap fingerprints famously stop working: 14 isomorphism
   classes, several of which collide on the invariants the engine has been
   living on. The questions v7 answers, in order:
     Q1. Does the v6 probe kit (size, abelian, conjClasses, centerSize,
         orderMultiset) actually FAIL at order 16 — and on which pairs?
         (Run it, let it fail in public, name the false merges.)
     Q2. Given two stronger probes — powerMap (squaring fingerprint) and
         abelianization (kill all non-commutativity, classify what's left) —
         does the ADAPTIVE engine buy them only when needed and recover the
         full classification of ALL 41 classes of order 2..16?
     Q3. Does that hold across 200 PRNG-scrambled line-ups (parallel sweep,
         serial verdicts asserted identical)?
   Soundness guard: any pair still tied after ALL probes is adjudicated by a
   real isomorphism backtracker (feasible at order 16) — distinguishing
   "genuinely identical twins" (constructor bug) from "genuinely hard tie."
   Constructors are textbook-standard and parameter-enumerated (no hand-tuned
   tables): cyclic, direct product, dihedral, dicyclic, A4, cyclic-by-cyclic
   and V4-by-C4 semidirect products, and the D4∘C4 central product built as a
   quotient. Truth tags come from the classification (★ textbook); the engine
   never sees them.
   Run: node equivalence-engine-v7.ts        (Node >= 23, type stripping)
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
// Group constructors — the mechanical families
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
/* Dicyclic of order 4n: a^(2n)=1, b^2=a^n, b a b^-1 = a^-1. Q8=Dic2, Q16=Dic4. */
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
/* Semidirect product N ⋊ Z_m: actor generator acts on N by the automorphism
   `actionPerm`. Element (n, k) has index k*|N| + n.
   Multiplication: (n1,k1)(n2,k2) = (n1 · φ^k1(n2), k1+k2 mod m).
   The constructor ASSERTS actionPerm is an automorphism of N whose m-th power
   is the identity — a runtime guard against silently building a non-group. */
function semidirectTable(normalTable: MulTable, actorOrder: number, actionPerm: number[]): MulTable {
  const normalOrder = normalTable.length;
  for (let x = 0; x < normalOrder; x++) for (let y = 0; y < normalOrder; y++)
    if (actionPerm[normalTable[x][y]] !== normalTable[actionPerm[x]][actionPerm[y]])
      throw new Error('semidirectTable: actionPerm is not an automorphism of N');
  let iteratedAction = actionPerm;
  for (let applyCount = 1; applyCount < actorOrder; applyCount++) iteratedAction = composePerm(actionPerm, iteratedAction);
  if (iteratedAction.some((image, preimage) => image !== preimage))
    throw new Error('semidirectTable: actionPerm^m is not the identity');
  const actionPowers: number[][] = [Array.from({ length: normalOrder }, (_, elem) => elem)];
  for (let k = 1; k < actorOrder; k++) actionPowers.push(composePerm(actionPerm, actionPowers[k - 1]));
  const pairIndex = (normalElem: number, actorExp: number) => actorExp * normalOrder + normalElem;
  const productOrder = normalOrder * actorOrder;
  const semidirect = Array.from({ length: productOrder }, () => new Array(productOrder).fill(0));
  for (let n1 = 0; n1 < normalOrder; n1++) for (let k1 = 0; k1 < actorOrder; k1++)
    for (let n2 = 0; n2 < normalOrder; n2++) for (let k2 = 0; k2 < actorOrder; k2++)
      semidirect[pairIndex(n1, k1)][pairIndex(n2, k2)] =
        pairIndex(normalTable[n1][actionPowers[k1][n2]], (k1 + k2) % actorOrder);
  return semidirect;
}
/* Quotient G/N for a normal subgroup given as an element set. Mechanical:
   left cosets, induced multiplication, with a full well-definedness check
   (runtime guard: catches a non-normal N or an indexing bug immediately). */
function quotientTable(mulTable: MulTable, normalSubgroupElems: number[]): MulTable {
  const groupOrder = mulTable.length;
  const cosetIdOf = new Array(groupOrder).fill(-1);
  const cosetReps: number[] = [];
  for (let elem = 0; elem < groupOrder; elem++) {
    if (cosetIdOf[elem] >= 0) continue;
    const newCosetId = cosetReps.length; cosetReps.push(elem);
    for (const subgroupElem of normalSubgroupElems) cosetIdOf[mulTable[elem][subgroupElem]] = newCosetId;
  }
  const quotient = cosetReps.map(leftRep => cosetReps.map(rightRep => cosetIdOf[mulTable[leftRep][rightRep]]));
  for (let x = 0; x < groupOrder; x++) for (let y = 0; y < groupOrder; y++)
    if (cosetIdOf[mulTable[x][y]] !== quotient[cosetIdOf[x]][cosetIdOf[y]])
      throw new Error('quotientTable: multiplication not well-defined on cosets (N not normal?)');
  return quotient;
}
function relabelTable(mulTable: MulTable, newLabelOf: number[]): MulTable {
  const groupOrder = mulTable.length;
  const relabeledTable = Array.from({ length: groupOrder }, () => new Array(groupOrder).fill(0));
  for (let i = 0; i < groupOrder; i++) for (let j = 0; j < groupOrder; j++)
    relabeledTable[newLabelOf[i]][newLabelOf[j]] = newLabelOf[mulTable[i][j]];
  return relabeledTable;
}

// ---------------------------------------------------------------------------
// Basic table utilities (also used by probes)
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
/* Full group-axiom audit: closure shape, identity, inverses, associativity.
   Run on every library table at build time — a constructor bug dies HERE,
   not three result-tables later. O(n^3) is fine at n=16. */
function assertGroupAxioms(mulTable: MulTable, tag: string): void {
  const groupOrder = mulTable.length;
  for (let i = 0; i < groupOrder; i++) for (let j = 0; j < groupOrder; j++) {
    const product = mulTable[i][j];
    if (!Number.isInteger(product) || product < 0 || product >= groupOrder)
      throw new Error(`${tag}: table entry out of range at (${i},${j})`);
  }
  const identity = identityOf(mulTable);
  for (let elem = 0; elem < groupOrder; elem++) inverseOf(mulTable, elem, identity);
  for (let x = 0; x < groupOrder; x++) for (let y = 0; y < groupOrder; y++) for (let z = 0; z < groupOrder; z++)
    if (mulTable[mulTable[x][y]][z] !== mulTable[x][mulTable[y][z]])
      throw new Error(`${tag}: associativity fails at (${x},${y},${z})`);
}

// ---------------------------------------------------------------------------
// THE LIBRARY: complete classification, orders 2..16 — 41 classes, generated
// mechanically. Order-16 roster (★ textbook): 5 abelian (Z16, Z4xZ4, Z8xZ2,
// Z4xZ2xZ2, Z2^4) + 9 nonabelian (D8, Q16, SD16, M16, Z4⋊Z4, V4⋊C4, D4xZ2,
// Q8xZ2, D4∘C4 the Pauli-group central product).
// ---------------------------------------------------------------------------
function generateLibrary(): { tag: string; mulTable: MulTable }[] {
  const library: { tag: string; mulTable: MulTable }[] = [];
  for (let order = 2; order <= 16; order++) library.push({ tag: 'Z' + order, mulTable: znTable(order) });
  // non-cyclic abelian, orders <= 16
  library.push({ tag: 'Z2xZ2',    mulTable: directProduct(znTable(2), znTable(2)) });
  library.push({ tag: 'Z4xZ2',    mulTable: directProduct(znTable(4), znTable(2)) });
  library.push({ tag: 'Z2cubed',  mulTable: directProduct(directProduct(znTable(2), znTable(2)), znTable(2)) });
  library.push({ tag: 'Z3xZ3',    mulTable: directProduct(znTable(3), znTable(3)) });
  library.push({ tag: 'Z6xZ2',    mulTable: directProduct(znTable(6), znTable(2)) });
  library.push({ tag: 'Z4xZ4',    mulTable: directProduct(znTable(4), znTable(4)) });
  library.push({ tag: 'Z8xZ2',    mulTable: directProduct(znTable(8), znTable(2)) });
  library.push({ tag: 'Z4xZ2xZ2', mulTable: directProduct(directProduct(znTable(4), znTable(2)), znTable(2)) });
  library.push({ tag: 'Z2fourth', mulTable: directProduct(directProduct(directProduct(znTable(2), znTable(2)), znTable(2)), znTable(2)) });
  // dihedral: D3(6), D4(8), D5(10), D6(12), D7(14), D8(16)
  for (const sideCount of [3, 4, 5, 6, 7, 8]) library.push({ tag: 'D' + sideCount, mulTable: dihedralTable(sideCount) });
  // dicyclic: Q8(8), Dic3(12), Q16(16)
  library.push({ tag: 'Q8',   mulTable: dicyclicTable(2) });
  library.push({ tag: 'Dic3', mulTable: dicyclicTable(3) });
  library.push({ tag: 'Q16',  mulTable: dicyclicTable(4) });
  library.push({ tag: 'A4', mulTable: a4Table() });
  // order-16 semidirect products (action = multiply-by-r automorphism of Z8)
  const multiplyByModPerm = (factor: number, modulus: number): number[] =>
    Array.from({ length: modulus }, (_, elem) => (elem * factor) % modulus);
  library.push({ tag: 'SD16', mulTable: semidirectTable(znTable(8), 2, multiplyByModPerm(3, 8)) }); // semidihedral
  library.push({ tag: 'M16',  mulTable: semidirectTable(znTable(8), 2, multiplyByModPerm(5, 8)) }); // modular max-cyclic
  library.push({ tag: 'Z4sZ4', mulTable: semidirectTable(znTable(4), 4, multiplyByModPerm(3, 4)) }); // C4 inverted by C4
  // V4 ⋊ C4: the actor swaps V4's two generators (V4 indexed (x,y) -> 2x+y, swap = [0,2,1,3])
  library.push({ tag: 'V4sC4', mulTable: semidirectTable(directProduct(znTable(2), znTable(2)), 4, [0, 2, 1, 3]) });
  // nonabelian direct products
  library.push({ tag: 'D4xZ2', mulTable: directProduct(dihedralTable(4), znTable(2)) });
  library.push({ tag: 'Q8xZ2', mulTable: directProduct(dicyclicTable(2), znTable(2)) });
  // D4 ∘ C4 central product (the Pauli group): quotient of D4 x C4 by the
  // diagonal central Z2 = <(z, 2)>, z = the unique non-identity central elem of D4
  const d4 = dihedralTable(4);
  const d4Identity = identityOf(d4);
  let d4CentralInvolution = -1;
  for (let elem = 0; elem < d4.length; elem++) {
    if (elem === d4Identity) continue;
    let commutesWithAll = true;
    for (let other = 0; other < d4.length; other++)
      if (d4[elem][other] !== d4[other][elem]) { commutesWithAll = false; break; }
    if (commutesWithAll) { d4CentralInvolution = elem; break; }
  }
  if (d4CentralInvolution < 0) throw new Error('D4 central involution not found');
  const d4TimesC4 = directProduct(d4, znTable(4));
  const diagonalCentralZ2 = [d4Identity * 4 + 0, d4CentralInvolution * 4 + 2];
  library.push({ tag: 'PauliD4oC4', mulTable: quotientTable(d4TimesC4, diagonalCentralZ2) });

  for (const species of library) assertGroupAxioms(species.mulTable, species.tag);
  return library;
}

// ---------------------------------------------------------------------------
// Probes — the v6 five, plus two stronger ones for the order-16 wall:
//   powerMap     — multiset of (order of x, order of x^2): the squaring fingerprint
//   abelianization — quotient by the commutator subgroup; for the abelian
//                    result, the element-order multiset IS a complete invariant (★)
// ---------------------------------------------------------------------------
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
function powerMapSig(mulTable: MulTable): string {
  const identity = identityOf(mulTable);
  return mulTable.map((_, element) =>
      elementOrder(mulTable, element, identity) + '>' + elementOrder(mulTable, mulTable[element][element], identity))
    .sort().join('.');
}
function subgroupClosure(mulTable: MulTable, generatorElems: number[], identity: number): number[] {
  const memberFlags = new Array(mulTable.length).fill(false);
  memberFlags[identity] = true;
  let frontier = [identity];
  while (frontier.length) {
    const nextFrontier: number[] = [];
    for (const memberElem of frontier)
      for (const generatorElem of generatorElems) {
        const extended = mulTable[memberElem][generatorElem];
        if (!memberFlags[extended]) { memberFlags[extended] = true; nextFrontier.push(extended); }
      }
    frontier = nextFrontier;
  }
  return memberFlags.flatMap((isMember, elem) => isMember ? [elem] : []);
}
function abelianizationSig(mulTable: MulTable): string {
  const identity = identityOf(mulTable);
  const commutatorGenerators: number[] = [];
  const seenCommutators = new Set<number>();
  for (let x = 0; x < mulTable.length; x++) for (let y = 0; y < mulTable.length; y++) {
    const commutator = mulTable[mulTable[mulTable[x][y]][inverseOf(mulTable, x, identity)]][inverseOf(mulTable, y, identity)];
    if (!seenCommutators.has(commutator)) { seenCommutators.add(commutator); commutatorGenerators.push(commutator); }
  }
  const derivedSubgroup = subgroupClosure(mulTable, commutatorGenerators, identity);
  const abelianized = quotientTable(mulTable, derivedSubgroup);
  return orderMultisetSig(abelianized); // complete invariant for finite abelian groups (★)
}

type ProbeName = 'size' | 'abelian' | 'conjClasses' | 'centerSize' | 'orderMultiset' | 'powerMap' | 'abelianization';
const PROBE_COST: Record<ProbeName, number> = {
  size: 1, abelian: 1, conjClasses: 2, centerSize: 2, orderMultiset: 3, powerMap: 4, abelianization: 5,
};
const OLD_PROBE_MENU: ProbeName[] = ['size', 'abelian', 'conjClasses', 'centerSize', 'orderMultiset'];
const FULL_PROBE_MENU: ProbeName[] = [...OLD_PROBE_MENU, 'powerMap', 'abelianization'];
function signatureOf(probeName: ProbeName, mulTable: MulTable): string {
  switch (probeName) {
    case 'size':           return '' + mulTable.length;
    case 'abelian':        return isAbelian(mulTable) ? 'yes' : 'no';
    case 'conjClasses':    return '' + conjClassCount(mulTable);
    case 'centerSize':     return '' + centerSize(mulTable);
    case 'orderMultiset':  return orderMultisetSig(mulTable);
    case 'powerMap':       return powerMapSig(mulTable);
    case 'abelianization': return abelianizationSig(mulTable);
  }
}

// ---------------------------------------------------------------------------
// Isomorphism oracle (backtracking on generator images) — the soundness judge
// for residual ties. Feasible at order 16; used ONLY to adjudicate suspicious
// pairs, never as an engine probe (it IS the expensive truth the engine is
// trying to avoid paying for).
// ---------------------------------------------------------------------------
function greedyGeneratingSet(mulTable: MulTable, identity: number): number[] {
  const generators: number[] = [];
  let generated = [identity];
  while (generated.length < mulTable.length) {
    let bestElem = -1, bestSize = generated.length;
    for (let candidate = 0; candidate < mulTable.length; candidate++) {
      if (generated.includes(candidate)) continue;
      const grownSize = subgroupClosure(mulTable, [...generators, candidate], identity).length;
      if (grownSize > bestSize) { bestSize = grownSize; bestElem = candidate; }
    }
    generators.push(bestElem);
    generated = subgroupClosure(mulTable, generators, identity);
  }
  return generators;
}
function areIsomorphic(tableA: MulTable, tableB: MulTable): boolean {
  if (tableA.length !== tableB.length) return false;
  const identityA = identityOf(tableA), identityB = identityOf(tableB);
  const generatorsA = greedyGeneratingSet(tableA, identityA);
  // expression of every A-element as (earlier elem) * (generator) — BFS spanning words
  const builtFrom: ({ parentElem: number; generatorIdx: number } | null)[] = new Array(tableA.length).fill(null);
  const bfsOrder: number[] = [identityA];
  {
    const visitedFlags = new Array(tableA.length).fill(false);
    visitedFlags[identityA] = true;
    let frontier = [identityA];
    while (frontier.length) {
      const nextFrontier: number[] = [];
      for (const reachedElem of frontier)
        generatorsA.forEach((generatorElem, generatorIdx) => {
          const extended = tableA[reachedElem][generatorElem];
          if (!visitedFlags[extended]) {
            visitedFlags[extended] = true;
            builtFrom[extended] = { parentElem: reachedElem, generatorIdx };
            bfsOrder.push(extended); nextFrontier.push(extended);
          }
        });
      frontier = nextFrontier;
    }
  }
  const orderOfA = generatorsA.map(generatorElem => elementOrder(tableA, generatorElem, identityA));
  const candidateImagesPerGenerator = orderOfA.map(generatorOrder =>
    tableB.map((_, candidate) => candidate)
      .filter(candidate => elementOrder(tableB, candidate, identityB) === generatorOrder));
  const imageOf = new Array(tableA.length).fill(-1);
  imageOf[identityA] = identityB;
  const tryAssign = (generatorPos: number): boolean => {
    if (generatorPos === generatorsA.length) {
      // fill images along BFS words, then verify full homomorphism + bijection
      for (const builtElem of bfsOrder) {
        const recipe = builtFrom[builtElem];
        if (recipe) imageOf[builtElem] = tableB[imageOf[recipe.parentElem]][imageOf[generatorsA[recipe.generatorIdx]]];
      }
      if (new Set(imageOf).size !== tableA.length) return false;
      for (let x = 0; x < tableA.length; x++) for (let y = 0; y < tableA.length; y++)
        if (imageOf[tableA[x][y]] !== tableB[imageOf[x]][imageOf[y]]) return false;
      return true;
    }
    for (const candidateImage of candidateImagesPerGenerator[generatorPos]) {
      imageOf[generatorsA[generatorPos]] = candidateImage;
      if (tryAssign(generatorPos + 1)) return true;
    }
    imageOf[generatorsA[generatorPos]] = -1;
    return false;
  };
  return tryAssign(0);
}

// ---------------------------------------------------------------------------
// Engine core — adaptive selection over a CACHED signature matrix (v6 design)
// ---------------------------------------------------------------------------
type ProofTarget = { id: string; truth: string; mulTable: MulTable };
type SigMatrix = Partial<Record<ProbeName, string[]>>;

function clustersByApplied(targetCount: number, appliedProbes: ProbeName[], sigMatrix: SigMatrix): number[][] {
  const clustersBySignature: Record<string, number[]> = {};
  for (let targetIdx = 0; targetIdx < targetCount; targetIdx++) {
    const signatureKey = appliedProbes.map(probeName => probeName + '=' + sigMatrix[probeName]![targetIdx]).join('§');
    (clustersBySignature[signatureKey] || (clustersBySignature[signatureKey] = [])).push(targetIdx);
  }
  return Object.values(clustersBySignature);
}
const countSuspectPairs = (clusterList: number[][]): number =>
  clusterList.reduce((pairSum, cluster) => pairSum + cluster.length * (cluster.length - 1) / 2, 0);

function runAdaptiveCached(targetCount: number, sigMatrix: SigMatrix, probeMenu: ProbeName[]):
  { clusterIdxLists: number[][]; probeCost: number; trace: string[]; appliedProbes: ProbeName[] } {
  const appliedProbes: ProbeName[] = [], unappliedProbes = probeMenu.slice(), trace: string[] = [];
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
function computeSigMatrixSerial(cast: ProofTarget[], probeMenu: ProbeName[]): SigMatrix {
  const sigMatrix: SigMatrix = {};
  for (const probeName of probeMenu)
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
function gauntletTrial(seed: number, copiesPerClass: number, probeMenu: ProbeName[]): TrialVerdict {
  const startedAt = performance.now();
  const cast = buildScrambledCast(seed, copiesPerClass);
  const sigMatrix = computeSigMatrixSerial(cast, probeMenu);
  const adaptiveRun = runAdaptiveCached(cast.length, sigMatrix, probeMenu);
  const verdict = scoreAgainstTruth(cast, adaptiveRun.clusterIdxLists);
  return {
    seed, exact: verdict.exact, clusterCount: adaptiveRun.clusterIdxLists.length,
    truthCount: verdict.truthCount, falseMergePairs: verdict.falseMergePairs,
    missedTruePairs: verdict.missedTruePairs, probeOrder: adaptiveRun.appliedProbes,
    probeCost: adaptiveRun.probeCost, ms: performance.now() - startedAt,
  };
}

// ---------------------------------------------------------------------------
// Worker pool (v6 design; this file is its own worker script)
// ---------------------------------------------------------------------------
type PoolJob =
  | { kind: 'sigColumn'; probeName: ProbeName; tables: MulTable[] }
  | { kind: 'trial'; seed: number; copiesPerClass: number; probeMenu: ProbeName[] };
type PoolReply =
  | { kind: 'sigColumn'; probeName: ProbeName; signatures: string[] }
  | { kind: 'trial'; trialVerdict: TrialVerdict };

if (!isMainThread) {
  parentPort!.on('message', (poolJob: PoolJob) => {
    if (poolJob.kind === 'sigColumn') {
      const signatures = poolJob.tables.map(scrambledTable => signatureOf(poolJob.probeName, scrambledTable));
      parentPort!.postMessage({ kind: 'sigColumn', probeName: poolJob.probeName, signatures } satisfies PoolReply);
    } else {
      parentPort!.postMessage({
        kind: 'trial',
        trialVerdict: gauntletTrial(poolJob.seed, poolJob.copiesPerClass, poolJob.probeMenu),
      } satisfies PoolReply);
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
// THE RUN
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  const showcaseSeed = 20260611;
  const copiesPerClass = 2;
  const workerCount = Math.max(1, Math.min(availableParallelism() - 1, 8));
  console.log(`EQUIVALENCE ENGINE v7 — order-16 wall, ` + new Date().toISOString());

  console.log(`\nPHASE 0 — library build + full group-axiom audit (mechanical constructors only)`);
  const library = generateLibrary(); // throws if any table fails the axioms
  const orderTally: Record<number, number> = {};
  for (const species of library) orderTally[species.mulTable.length] = (orderTally[species.mulTable.length] || 0) + 1;
  console.log(`  ${library.length} classes, orders 2..16 — order 16 count: ${orderTally[16]} (textbook: 14)`);
  if (orderTally[16] !== 14) throw new Error('order-16 roster incomplete — constructor list wrong');

  const cast = buildScrambledCast(showcaseSeed, copiesPerClass);
  console.log(`  cast: ${cast.length} PRNG-scrambled tables (seed ${showcaseSeed}, ${copiesPerClass} per class)`);

  // ---- PHASE 1: let the v6 toolkit fail in public --------------------------
  console.log(`\nPHASE 1 — the v6 probe kit alone (size, abelian, conjClasses, centerSize, orderMultiset)`);
  const oldKitMatrix = computeSigMatrixSerial(cast, OLD_PROBE_MENU);
  const oldKitRun = runAdaptiveCached(cast.length, oldKitMatrix, OLD_PROBE_MENU);
  const oldKitVerdict = scoreAgainstTruth(cast, oldKitRun.clusterIdxLists);
  console.log(`  probe trace: ${oldKitRun.trace.join('  |  ')}`);
  console.log(`  clusters: ${oldKitRun.clusterIdxLists.length} (truth ${oldKitVerdict.truthCount})   false-merge pairs: ${oldKitVerdict.falseMergePairs}`);
  const impureClusters = oldKitRun.clusterIdxLists.filter(cluster =>
    new Set(cluster.map(idx => cast[idx].truth)).size > 1);
  for (const impureCluster of impureClusters) {
    const tiedClassTags = [...new Set(impureCluster.map(idx => cast[idx].truth))];
    console.log(`  TIED after all old probes: {${tiedClassTags.join(' vs ')}}`);
    // soundness oracle: genuinely different groups, or a constructor accidentally
    // built the same group twice? Adjudicate with real isomorphism backtracking.
    for (let a = 0; a < tiedClassTags.length; a++) for (let b = a + 1; b < tiedClassTags.length; b++) {
      const speciesA = library.find(species => species.tag === tiedClassTags[a])!;
      const speciesB = library.find(species => species.tag === tiedClassTags[b])!;
      const oracleSaysIso = areIsomorphic(speciesA.mulTable, speciesB.mulTable);
      console.log(`    iso-oracle ${speciesA.tag} ≅ ${speciesB.tag}? ${oracleSaysIso ? 'YES — CONSTRUCTOR BUG' : 'no — genuinely hard tie, needs a stronger probe'}`);
      if (oracleSaysIso) throw new Error('two library tags are the same group — fix constructors');
    }
  }
  console.log(`  PHASE 1 verdict: ${oldKitVerdict.exact
    ? 'old kit UNEXPECTEDLY sufficient at order 16'
    : `old kit FAILS at order 16 (as literature predicts) — ${impureClusters.length} unresolved cluster(s)`}`);

  // ---- PHASE 2: full menu — does the engine buy the right probe? ----------
  console.log(`\nPHASE 2 — full menu (+powerMap cost 4, +abelianization cost 5), same cast`);
  const fullMatrix = computeSigMatrixSerial(cast, FULL_PROBE_MENU);
  const fullRun = runAdaptiveCached(cast.length, fullMatrix, FULL_PROBE_MENU);
  const fullVerdict = scoreAgainstTruth(cast, fullRun.clusterIdxLists);
  console.log(`  probe trace: ${fullRun.trace.join('  |  ')}`);
  console.log(`  clusters: ${fullRun.clusterIdxLists.length} (truth ${fullVerdict.truthCount})   false-merge: ${fullVerdict.falseMergePairs}   missed: ${fullVerdict.missedTruePairs}`);
  console.log(`  probes never purchased: ${FULL_PROBE_MENU.filter(probeName => !fullRun.appliedProbes.includes(probeName)).join(', ') || 'none'}`);
  console.log(`  PHASE 2 verdict: ${fullVerdict.exact
    ? `HIT — all ${fullVerdict.truthCount} classes of order 2..16 recovered exactly, cost ${fullRun.probeCost} of ${FULL_PROBE_MENU.reduce((costSum, probeName) => costSum + PROBE_COST[probeName], 0)}`
    : 'MISS — full menu insufficient, see ties above'}`);

  // ---- PHASE 3: 200-seed sweep, serial then parallel ----------------------
  const sweepSeeds: number[] = [showcaseSeed, 777];
  for (let i = 0; sweepSeeds.length < 200; i++) sweepSeeds.push(1000 + i * 7919);
  console.log(`\nPHASE 3 — stability sweep: ${sweepSeeds.length} seeds, full menu, fresh scrambles each`);

  const serialSweepStart = performance.now();
  const serialTrials: TrialVerdict[] = [];
  for (const sweepSeed of sweepSeeds) {
    serialTrials.push(gauntletTrial(sweepSeed, copiesPerClass, FULL_PROBE_MENU));
    if (serialTrials.length % 50 === 0)
      console.log(`  serial: ${serialTrials.length}/${sweepSeeds.length} (${(performance.now() - serialSweepStart).toFixed(0)}ms)`);
  }
  const serialSweepMs = performance.now() - serialSweepStart;

  const pool = new WorkerPool(workerCount);
  try {
    const parallelSweepStart = performance.now();
    let parallelDoneCount = 0;
    const sweepReplies = await Promise.all(sweepSeeds.map(sweepSeed =>
      pool.submit({ kind: 'trial', seed: sweepSeed, copiesPerClass, probeMenu: FULL_PROBE_MENU }).then(sweepReply => {
        parallelDoneCount++;
        if (parallelDoneCount % 50 === 0)
          console.log(`  parallel: ${parallelDoneCount}/${sweepSeeds.length} (${(performance.now() - parallelSweepStart).toFixed(0)}ms)`);
        return sweepReply;
      })));
    const parallelSweepMs = performance.now() - parallelSweepStart;
    const parallelTrials = sweepReplies
      .map(sweepReply => sweepReply.kind === 'trial' ? sweepReply.trialVerdict : null)
      .filter((trialOrNull): trialOrNull is TrialVerdict => trialOrNull !== null);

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
    const probeOrderHistogram: Record<string, number> = {};
    for (const sweptTrial of parallelTrials) {
      const orderKey = sweptTrial.probeOrder.join(' -> ');
      probeOrderHistogram[orderKey] = (probeOrderHistogram[orderKey] || 0) + 1;
    }
    console.log(`\n  sweep verdicts: ${hitCount}/${sweepSeeds.length} exact, zero-false-merge in ${parallelTrials.filter(sweptTrial => sweptTrial.falseMergePairs === 0).length}/${sweepSeeds.length}`);
    if (missSeeds.length) console.log(`  MISS seeds: ${missSeeds.join(', ')}`);
    console.log(`  probe-order histogram: ${Object.entries(probeOrderHistogram).map(([orderKey, seedTally]) => `[${orderKey}] x${seedTally}`).join('   ')}`);
    console.log(`  serial/parallel agreement: ${divergentSeeds === 0 ? 'identical on all seeds' : divergentSeeds + ' DIVERGENT (BUG)'}`);
    if (divergentSeeds > 0) throw new Error('parallel sweep diverged from serial — nondeterminism bug');
    console.log(`  wall-clock: serial ${serialSweepMs.toFixed(0)}ms vs parallel ${parallelSweepMs.toFixed(0)}ms (x${(serialSweepMs / parallelSweepMs).toFixed(1)} on ${workerCount} workers)`);
    console.log(`\nG6 FINAL: ${hitCount === sweepSeeds.length && fullVerdict.exact
      ? `HIT — order-16 wall passed: ${sweepSeeds.length}/${sweepSeeds.length} line-ups, all 41 classes, zero false merges`
      : `partial — phase2 exact: ${fullVerdict.exact}, sweep ${hitCount}/${sweepSeeds.length}`}`);
  } finally {
    await pool.shutdown();
  }
}

if (isMainThread) main();
