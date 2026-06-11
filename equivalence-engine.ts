/* ============================================================================
   THE EQUIVALENCE ENGINE  (working prototype — runs in the execute_typescript sandbox)
   ----------------------------------------------------------------------------
   What it is: a cross-domain, cost-aware, equivalence-CONJECTURING engine with
   adaptive probe selection (information-gain per unit cost) and branch-and-bound
   proof-propagation.

   The idea (Russell Miller's framework, applied to mathematics-as-search):
     - Encode each "proof target" as an object you can PROBE.
     - A probe maps object -> signature string. Each probe has a COST.
     - Objects whose signatures collide are CONJECTURED equivalent (same problem
       in a costume). The engine never PROVES; a human supplies the actual map.
     - Pick the next probe by max (pairs-split / cost): ask the cheapest question
       that most reduces ambiguity. STOP when no probe separates anything more.
     - Branch & bound: per conjectured class, prove only the CHEAPEST member;
       the rest fall out by the (conjectured) equivalence.

   KEY HONEST CAVEAT: signature-collision != equivalence. Cospectral graphs
   (Schwenk) are real false-positives. This is the arch/pencil problem and is
   PROVABLY unavoidable in general (Chaitin / undecidability). The engine manages
   the risk by adding probes; it never eliminates it. Tool proposes, human disposes.

   STATUS at handoff: validated on graphs (this file). Cross-domain extension
   (knots, finite groups, integer sequences) was the next build step — see
   HANDOFF.md "Next steps".
   ============================================================================ */

// ---- live symmetric eigensolver (cyclic Jacobi) — no external libs in sandbox ----
function eig(A: number[][]): number[] {
  const n = A.length, a = A.map(r => r.slice());
  for (let s = 0; s < 100; s++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] ** 2;
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), sn = t * c;
      for (let i = 0; i < n; i++) { const ip = a[i][p], iq = a[i][q]; a[i][p] = c*ip - sn*iq; a[i][q] = sn*ip + c*iq; }
      for (let i = 0; i < n; i++) { const pi = a[p][i], qi = a[q][i]; a[p][i] = c*pi - sn*qi; a[q][i] = sn*pi + c*qi; }
    }
  }
  return a.map((r, i) => r[i]).sort((x, y) => x - y);
}
function matpow3trace(A: number[][]): number { // trace(A^3) = 6 * #triangles
  const n = A.length; let tr = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) tr += A[i][j]*A[j][k]*A[k][i];
  return tr;
}
function G(n: number, e: [number, number][]): number[][] {
  const A = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const [u, v] of e) { A[u][v] = 1; A[v][u] = 1; } return A;
}
function relabel(A: number[][], p: number[]): number[][] {
  const n = A.length, B = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B[p[i]][p[j]] = A[i][j]; return B;
}

// ---- PROBES: object -> signature, each with a cost. THIS is the domain-agnostic part. ----
type Probe = { name: string; cost: number; sig: (A: number[][]) => string };
const probes: Probe[] = [
  { name: "vertexCount", cost: 1,  sig: A => "" + A.length },
  { name: "edgeCount",   cost: 1,  sig: A => "" + A.flat().reduce((s, v) => s + v, 0) / 2 },
  { name: "degreeSeq",   cost: 2,  sig: A => A.map(r => r.reduce((s, v) => s + v, 0)).sort((x, y) => y - x).join(".") },
  { name: "triangleCnt", cost: 3,  sig: A => "" + matpow3trace(A) / 6 },
  { name: "spectrum",    cost: 10, sig: A => eig(A).map(v => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(2)).join(",") },
];

type Node = { id: string; def: string; A: number[][]; cost: number; truth: string };

// ---- ENGINE ----
function clustersFor(nodes: Node[], applied: Probe[]): string[][] {
  const key = (A: number[][]) => applied.map(p => p.sig(A)).join("§");
  const g: Record<string, string[]> = {};
  nodes.forEach(n => (g[key(n.A)] ||= []).push(n.id));
  return Object.values(g).map(c => c.sort());
}
function ambiguity(cs: string[][]): number {
  return cs.reduce((s, c) => s + c.length * (c.length - 1) / 2, 0);
}
function runEngine(nodes: Node[]) {
  const used: Probe[] = [], remaining = probes.slice(), trace: any[] = [];
  let amb = ambiguity(clustersFor(nodes, used));
  const startAmb = amb;
  while (remaining.length) {
    let best: { p: Probe; gain: number; ratio: number; idx: number } | null = null;
    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      const hyp = ambiguity(clustersFor(nodes, [...used, cand]));
      const gain = amb - hyp, ratio = gain / cand.cost;
      if (gain > 0 && (!best || ratio > best.ratio)) best = { p: cand, gain, ratio, idx: i };
    }
    if (!best) break;                       // STOP: no probe separates anything more
    used.push(best.p); remaining.splice(best.idx, 1);
    amb = ambiguity(clustersFor(nodes, used));
    trace.push({ chose: best.p.name, cost: best.p.cost, pairsSplit: best.gain, ambiguityNow: amb });
  }
  const final = clustersFor(nodes, used);
  const truthOf = (id: string) => nodes.find(n => n.id === id)!.truth;
  const costOf  = (id: string) => nodes.find(n => n.id === id)!.cost;
  return {
    trace,
    probesUsed: used.map(p => p.name),
    probeCost: used.reduce((s, p) => s + p.cost, 0),
    clusters: final,
    sound: final.every(c => new Set(c.map(truthOf)).size === 1),
    bruteWork: nodes.reduce((s, n) => s + n.cost, 0),
    toolkitWork: final.reduce((s, c) => s + Math.min(...c.map(costOf)), 0),
    startAmb, endAmb: amb,
  };
}

// ---- DEMO MAZE (graphs in costume; includes cospectral + same-degree traps) ----
function demoNodes(): Node[] {
  const STAR = G(5, [[0,1],[0,2],[0,3],[0,4]]);
  const C4K1 = G(5, [[0,1],[1,2],[2,3],[3,0]]);            // cospectral with STAR
  const C5   = G(5, [[0,1],[1,2],[2,3],[3,4],[4,0]]);
  const C6   = G(6, [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]]);
  const TWOC3= G(6, [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]]); // same degree seq as C6
  return [
    { id:"P1", def:"K(1,4) star",          A:STAR,                        cost:9,  truth:"STAR" },
    { id:"P2", def:"star, relabeled",      A:relabel(STAR,[3,0,4,1,2]),   cost:7,  truth:"STAR" },
    { id:"P3", def:"C4+isolated",          A:C4K1,                        cost:3,  truth:"C4K1" },
    { id:"P4", def:"C4+iso, relabeled",    A:relabel(C4K1,[2,4,0,1,3]),   cost:11, truth:"C4K1" },
    { id:"P5", def:"C6 hexagon",           A:C6,                          cost:8,  truth:"C6" },
    { id:"P6", def:"C6, relabeled",        A:relabel(C6,[2,5,0,3,1,4]),   cost:4,  truth:"C6" },
    { id:"P7", def:"two triangles",        A:TWOC3,                       cost:6,  truth:"2C3" },
    { id:"P8", def:"two triangles, relbl", A:relabel(TWOC3,[4,0,5,1,3,2]),cost:2,  truth:"2C3" },
    { id:"P9", def:"C5 pentagon",          A:C5,                          cost:8,  truth:"C5" },
    { id:"P10",def:"C5, relabeled",        A:relabel(C5,[1,3,0,4,2]),     cost:2,  truth:"C5" },
    { id:"P11",def:"star, relabeled again",A:relabel(STAR,[4,3,2,1,0]),   cost:5,  truth:"STAR" },
    { id:"P12",def:"two triangles, relbl2",A:relabel(TWOC3,[2,0,3,1,4,5]),cost:9,  truth:"2C3" },
  ];
}

// To run in the sandbox: wrap the call below in `async function run(){ ... return ...; }`
// const result = runEngine(demoNodes());
//
// LAST VALIDATED RESULT (2026-06-10):
//   probes used: edgeCount, degreeSeq, triangleCnt   (spectrum NOT needed)
//   probe cost spent: 6   |  sound: true   |  ambiguity 66 -> 9
//   branch&bound: brute=74, toolkit=16  => 78% proof-effort saved, 5 classes found
//   naive "spectrum only" (cost 10): FALSE-MERGED cospectral STAR & C4K1 -> unsound
//   => smart adaptive engine was BOTH cheaper (6<10) AND sounder than the big-probe.
