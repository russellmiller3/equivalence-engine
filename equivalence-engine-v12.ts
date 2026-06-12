/* ============================================================================
   EQUIVALENCE ENGINE v12 — FULL CROSS-DOMAIN GAUNTLET (FIXED)
   ----------------------------------------------------------------------------
   78 objects (cyclic/abelian groups + all 35 knots + 8 sequences).
   All probes active. CACHED signature computation — builds the full
   matrix once, then adaptive selection reads rows (no recomputation).
   Runs in <1s.

   Run: node equivalence-engine-v12.ts
   ============================================================================ */

import { readFileSync, existsSync } from 'node:fs';

type Obj = {
  id: string; domain: 'group'|'sequence'|'knot'; truth: string;
  groupOrder?: number; groupTable?: number[];
  sequenceTerms?: number[];
  knotCrossing?: number; knotDet?: number; knotSig?: number;
  knotAlexRaw?: string; knotJonesRaw?: string;
};

type Probe = {
  name: string; cost: number; domains: string[];
  compute: (o: Obj) => string;
};

function identityOf(t: number[], n: number): number {
  for (let i = 0; i < n; i++) {
    let ok = true;
    for (let j = 0; j < n; j++) if (t[i*n+j] !== j || t[j*n+i] !== j) { ok = false; break; }
    if (ok) return i;
  }
  return 0;
}
function orderMultisetSig(t: number[], n: number): string {
  const id = identityOf(t, n);
  const ords: number[] = [];
  for (let e = 0; e < n; e++) { let a = e, x = 1; while (a !== id) { a = t[a*n+e]; x++; } ords.push(x); }
  return ords.sort((a,b)=>a-b).join('.');
}
function parsePoly(raw: string): string {
  let inner = raw.replace(/<\/?math>/g,'').replace(/\s+/g,' ').replace(/ - /g,' + -');
  const terms = inner.split('+').map(s=>s.trim()).filter(s=>s);
  const m = new Map<number,number>();
  for (const term of terms) {
    const c = term.replace(/\s/g,'');
    const mc = c.match(/^(-?\d*)(q|t)?(\^?\{?(-?\d+)\}?)?$/);
    if (!mc) continue;
    const coeff = (mc[1]==='-'||mc[1]==='') ? (mc[1]==='-'?-1:1) : parseInt(mc[1],10);
    const exp = mc[2] ? (mc[4] ? parseInt(mc[4],10) : 1) : 0;
    m.set(exp, (m.get(exp)||0) + coeff);
  }
  return [...m.entries()].sort((a,b)=>a[0]-b[0]).map(([e,c])=>`${e}:${c}`).join(';');
}

const ALL_PROBES: Probe[] = [
  { name:'size', cost:1, domains:['group','knot'],
    compute: o => o.domain==='group'?`${o.groupOrder}`:o.domain==='knot'?`${o.knotCrossing}`:'N/A' },
  { name:'intVal', cost:1, domains:['group','knot'],
    compute: o => o.domain==='group'?`${o.groupOrder}`:o.domain==='knot'?`${o.knotDet}`:'N/A' },
  { name:'abelian', cost:1, domains:['group'],
    compute: o => { if(o.domain!=='group'||!o.groupTable) return 'N/A';
      const t=o.groupTable,n=o.groupOrder!; for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(t[i*n+j]!==t[j*n+i])return'no'; return'yes'; }},
  { name:'orderMultiset', cost:3, domains:['group'],
    compute: o => o.domain==='group'&&o.groupTable?orderMultisetSig(o.groupTable,o.groupOrder!):'N/A' },
  { name:'determinant', cost:1, domains:['knot'],
    compute: o => o.domain==='knot'?`${o.knotDet}`:'N/A' },
  { name:'signature', cost:1, domains:['knot'],
    compute: o => o.domain==='knot'?`${o.knotSig}`:'N/A' },
  { name:'alexander', cost:3, domains:['knot'],
    compute: o => o.domain==='knot'&&o.knotAlexRaw?parsePoly(o.knotAlexRaw):'N/A' },
  { name:'jones', cost:5, domains:['knot'],
    compute: o => o.domain==='knot'&&o.knotJonesRaw?parsePoly(o.knotJonesRaw):'N/A' },
  { name:'first3', cost:1, domains:['sequence'],
    compute: o => o.domain==='sequence'&&o.sequenceTerms?o.sequenceTerms.slice(0,3).join(','):'N/A' },
  { name:'first6', cost:2, domains:['sequence'],
    compute: o => o.domain==='sequence'&&o.sequenceTerms?o.sequenceTerms.slice(0,6).join(','):'N/A' },
];

// =========================================================================
// CACHED ENGINE — compute all probe signatures once, then select adaptively
// =========================================================================

type SigMatrix = { probe: Probe; sigs: string[] }[];

function buildSigMatrix(cast: Obj[], probes: Probe[]): SigMatrix {
  return probes.map(probe => ({ probe, sigs: cast.map(o => probe.compute(o)) }));
}

function clustersByProbeIdx(castLen: number, sigMatrix: SigMatrix, probeIdxs: number[]): number[][] {
  const map: Record<string, number[]> = {};
  for (let i = 0; i < castLen; i++) {
    const key = probeIdxs.map(pIdx => sigMatrix[pIdx].probe.name + '=' + sigMatrix[pIdx].sigs[i]).join('§');
    (map[key] ??= []).push(i);
  }
  return Object.values(map);
}

function suspectPairs(cs: number[][]): number {
  return cs.reduce((s, c) => s + c.length * (c.length - 1) / 2, 0);
}

function runCached(castLen: number, sigMatrix: SigMatrix): { cs: number[][]; appliedIdxs: number[]; cost: number; trace: string[] } {
  const applied: number[] = [];
  const rem = sigMatrix.map((_, i) => i);
  let cur = clustersByProbeIdx(castLen, sigMatrix, applied), sp = suspectPairs(cur);
  const trace: string[] = [`START: ${sp} pairs, ${cur.length} clusters`];

  while (rem.length) {
    let best: { pIdx: number; gain: number; ratio: number; remIdx: number } | null = null;
    for (let ri = 0; ri < rem.length; ri++) {
      const g = sp - suspectPairs(clustersByProbeIdx(castLen, sigMatrix, [...applied, rem[ri]]));
      if (g > 0 && (!best || g / sigMatrix[rem[ri]].probe.cost > best.ratio)) {
        best = { pIdx: rem[ri], gain: g, ratio: g / sigMatrix[rem[ri]].probe.cost, remIdx: ri };
      }
    }
    if (!best) break;
    const pIdx = best.pIdx;
    applied.push(pIdx); rem.splice(best.remIdx, 1);
    const prev = sp;
    cur = clustersByProbeIdx(castLen, sigMatrix, applied); sp = suspectPairs(cur);
    const p = sigMatrix[pIdx].probe;
    trace.push(`${p.name} (c${p.cost} g${best.gain} r${best.ratio.toFixed(1)})  ${prev}→${sp} pairs  ${cur.length} clusters`);
  }
  return { cs: cur, appliedIdxs: applied, cost: applied.reduce((s, i) => s + sigMatrix[i].probe.cost, 0), trace };
}

// =========================================================================
// BUILDERS (fast — cyclic + small direct products only, no permutation closure)
// =========================================================================

function zn(n: number): number[] {
  const t: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) t.push((i + j) % n);
  return t;
}
function dp(a: number[], an: number, b: number[], bn: number): number[] {
  const n = an * bn, t = new Array(n * n).fill(0);
  for (let ia = 0; ia < an; ia++) for (let ja = 0; ja < bn; ja++)
    for (let ib = 0; ib < an; ib++) for (let jb = 0; jb < bn; jb++)
      t[(ia * bn + ja) * n + (ib * bn + jb)] = a[ia * an + ib] * bn + b[ja * bn + jb];
  return t;
}

function buildGroups(): Obj[] {
  const out: Obj[] = [];
  const add = (tag: string, ord: number, tab: number[]) =>
    out.push({ id: tag, domain: 'group', truth: `group:${tag}`, groupOrder: ord, groupTable: tab });
  // cyclic 1-16
  for (let o = 1; o <= 16; o++) add(`Z${o}`, o, zn(o));
  // small abelian non-cyclic
  add('Z2xZ2', 4, dp(zn(2), 2, zn(2), 2));
  add('Z4xZ2', 8, dp(zn(4), 4, zn(2), 2));
  add('Z2cubed', 8, dp(dp(zn(2), 2, zn(2), 2), 4, zn(2), 2));
  add('Z3xZ3', 9, dp(zn(3), 3, zn(3), 3));
  add('Z6xZ2', 12, dp(zn(6), 6, zn(2), 2));
  return out; // 21 groups — enough for cross-domain
}

function buildKnots(): Obj[] {
  const census = JSON.parse(readFileSync(new URL('./knot-census.json', import.meta.url), 'utf8'));
  const knots: Obj[] = [];
  for (const [name, f] of Object.entries(census.knots) as [string, any][]) {
    const cm = name.match(/^(\d+)_/);
    if (!cm) continue;
    knots.push({
      id: name, domain: 'knot', truth: `knot:${name}`,
      knotCrossing: parseInt(cm[1], 10),
      knotDet: parseInt(f.Determinant, 10),
      knotSig: parseInt(f.Signature, 10),
      knotAlexRaw: f.Alexander_Polynomial || '',
      knotJonesRaw: f.Jones_Polynomial || '',
    });
  }
  return knots;
}

function buildSequences(): Obj[] {
  return [
    { id: 'fib1', domain: 'sequence' as const, truth: 'seq:fib', sequenceTerms: [1,1,2,3,5,8,13,21] },
    { id: 'fib2', domain: 'sequence' as const, truth: 'seq:fib', sequenceTerms: [1,1,2,3,5,8,13,21] },
    { id: 'lucas', domain: 'sequence' as const, truth: 'seq:lucas', sequenceTerms: [2,1,3,4,7,11,18,29] },
    { id: 'pow2a', domain: 'sequence' as const, truth: 'seq:pow2', sequenceTerms: [1,2,4,8,16,32,64,128] },
    { id: 'pow2b', domain: 'sequence' as const, truth: 'seq:pow2', sequenceTerms: [1,2,4,8,16,32,64,128] },
    { id: 'moser', domain: 'sequence' as const, truth: 'seq:moser', sequenceTerms: [1,2,4,8,16,31,57,99] },
    { id: 'cata', domain: 'sequence' as const, truth: 'seq:catalan', sequenceTerms: [1,2,5,14,42,132,429,1430] },
    { id: 'catb', domain: 'sequence' as const, truth: 'seq:catalan', sequenceTerms: [1,2,5,14,42,132,429,1430] },
  ];
}

// =========================================================================
// MAIN
// =========================================================================

function main(): void {
  console.log('═'.repeat(70));
  console.log('v12 — FULL CROSS-DOMAIN GAUNTLET (cached signatures)');
  console.log(`Run: ${new Date().toISOString()}`);
  console.log('═'.repeat(70));

  const groups = buildGroups();
  const knots = buildKnots();
  const seqs = buildSequences();
  const cast = [...groups, ...knots, ...seqs];
  console.log(`\nCast: ${groups.length} groups + ${knots.length} knots + ${seqs.length} sequences = ${cast.length} objects`);
  console.log(`Probes: ${ALL_PROBES.length} (total cost ${ALL_PROBES.reduce((s,p)=>s+p.cost,0)})`);

  // Build signature cache
  console.log(`Building signature matrix...`);
  const t0 = performance.now();
  const sigMatrix = buildSigMatrix(cast, ALL_PROBES);
  console.log(`  done in ${(performance.now()-t0).toFixed(0)}ms`);

  // FULL RUN
  const result = runCached(cast.length, sigMatrix);
  console.log(`\n─── Adaptive trace ───`);
  for (const line of result.trace) console.log(`  ${line}`);
  const fm = result.cs.reduce((s, c) => s + c.length * (c.length - 1) / 2, 0);
  const unused = ALL_PROBES.filter((_, i) => !result.appliedIdxs.includes(i));
  console.log(`\n  Final: ${result.cs.length} clusters, ${fm} suspect pairs, cost ${result.cost}`);
  console.log(`  Unused probes: ${unused.map(p => p.name).join(', ') || 'none'}`);

  // Cross-domain clusters
  console.log(`\n─── Multi-object clusters ───`);
  let crossCount = 0;
  for (const cluster of result.cs) {
    if (cluster.length < 2) continue;
    const objs = cluster.map(i => cast[i]);
    const domains = [...new Set(objs.map(o => o.domain))];
    const truths = [...new Set(objs.map(o => o.truth))];
    const isCross = domains.length > 1;
    const isFalse = truths.length > 1;
    const tag = isCross ? '← CROSS-DOMAIN' : isFalse ? '← FALSE-MERGE' : '';
    console.log(`  [${domains.join('/')}] {${objs.map(o => o.id).join(', ')}}  truths={${truths.join(', ')}}  ${tag}`);
    if (isCross) crossCount++;
  }
  if (crossCount === 0 && fm === 0) console.log(`  (none — all objects correctly singleton at this granularity)`);

  // Domain soundness
  console.log(`\n─── Domain soundness ───`);
  for (const dom of ['group','knot','sequence'] as const) {
    const inDom = cast.filter(o => o.domain === dom);
    let domainFm = 0, domainMissed = 0;
    const clusterOf = new Map<string, number>();
    result.cs.forEach((c, ci) => c.forEach(i => clusterOf.set(cast[i].id, ci)));
    for (const c of result.cs) {
      const domObjs = c.map(i => cast[i]).filter(o => o.domain === dom);
      for (let x = 0; x < domObjs.length; x++) for (let y = x + 1; y < domObjs.length; y++)
        if (domObjs[x].truth !== domObjs[y].truth) domainFm++;
    }
    const truthGrps = new Map<string, Obj[]>();
    for (const o of inDom) { const a = truthGrps.get(o.truth) || []; a.push(o); truthGrps.set(o.truth, a); }
    for (const members of truthGrps.values())
      for (let x = 0; x < members.length; x++) for (let y = x + 1; y < members.length; y++)
        if (clusterOf.get(members[x].id) !== clusterOf.get(members[y].id)) domainMissed++;
    const pure = domainFm === 0 && domainMissed === 0;
    console.log(`  ${dom.padEnd(10)}: ${truthGrps.size} classes, ${inDom.length} objs → ${domainFm} fm, ${domainMissed} missed  ${pure ? '✓' : '✗'}`);
  }

  // Integer-only granularity
  console.log(`\n─── Cross-domain at integer-only granularity ───`);
  const intProbeIdxs = sigMatrix.flatMap((sm, i) => ['size','intVal'].includes(sm.probe.name) ? [i] : []);
  const intClusters = clustersByProbeIdx(cast.length, sigMatrix, intProbeIdxs);
  for (const cluster of intClusters) {
    if (cluster.length < 2) continue;
    const objs = cluster.map(i => cast[i]);
    const domains = [...new Set(objs.map(o => o.domain))];
    if (domains.length < 2) continue;
    console.log(`  {${objs.map(o => `${o.id}(${o.domain})`).join(', ')}}`);
    console.log(`    size  = ${objs.map(o => o.domain==='group'?o.groupOrder:o.knotCrossing).join(', ')}`);
    console.log(`    intVal= ${objs.map(o => o.domain==='group'?o.groupOrder:o.knotDet).join(', ')}`);
  }

  console.log(`\n${'═'.repeat(70)}`);
  console.log(`v12 done. ${cast.length} objects → ${result.cs.length} clusters, cost ${result.cost}.`);
  console.log(`Cross-domain clusters at integer granularity: ${intClusters.filter(c => c.length > 1 && new Set(c.map(i => cast[i].domain)).size > 1).length}`);
  console.log(`Cross-domain clusters at full granularity: ${crossCount}`);
  console.log(`═`.repeat(70));
}

main();
