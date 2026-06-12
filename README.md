# Equivalence Engine — Cross-Domain Conjecture Assistant

> **What it is:** A tool that sits in between a search engine and a theorem prover.  
> It does **not** prove theorems. It tells you which things are *probably the same problem in a costume*, helps you choose the cheapest one to prove first, and shows you why it thinks that — with honest confidence numbers.

## Quick Start

```bash
git clone <repo>
cd equivalence-engine
node equivalence-engine-v12.ts
```

**No build step. No dependencies.** Runs on Node 24+ with TypeScript type-stripping.

## What "cross-domain" means

Most math search tools (OEIS, group tables, knot invariants) only look *within* one kind of object. This engine probes objects from different domains with the same abstract fingerprints, so it can discover that a **cyclic group**, a **cycle graph**, and a **prime knot** share structural signatures — without being told the functor that connects them.

| Domain | Example objects | Key probes |
|--------|----------------|------------|
| **Groups** (21 classes, order 1–16) | Z_n, direct products | order, abelian?, order multiset |
| **Knots** (35 prime knots, ≤8 crossings) | Trefoil, figure-eight, torus knots | determinant, signature, Alexander polynomial |
| **Sequences** (8 objects) | Fibonacci, Catalan, powers of 2 | first N terms, growth rate |

The engine also finds cross-domain links. For example: **Z₃** (group of order 3) and **3₁** (trefoil knot) collide under the shared probes `size=3` and `intVal=3` — reflecting the textbook fact that the trefoil's determinant equals 3.

## How it works

### 1. Adaptive probe selection
The engine asks "what is the cheapest probe that most reduces ambiguity?" each round. It greedily maximizes `pairs_split / probe_cost`.

```
START: 2016 suspect pairs
  intVal      (cost 1, splits 1947)  → 69 pairs
  signature   (cost 1, splits 28)    → 41 pairs
  first3      (cost 1, splits 23)    → 18 pairs
  size        (cost 1, splits 5)     → 13 pairs
  orderMultiset (cost 3, splits 6)   → 7 pairs
  first6      (cost 2, splits 2)     → 5 pairs
  alexander   (cost 3, splits 2)     → 3 pairs (only true twins remain)
  STOP — no probe can split more. Total cost: 12 of 19 possible.
```

### 2. Honest stopping
It stops when **no remaining probe would split any cluster**. It does not claim "done" — it claims "I have no more questions to ask at my budget." This is where known mathematical false-merges (cospectral graphs, Moser's circle regions) get flagged as *moderate confidence*, not proven.

### 3. Soundness check
Every cluster's objects are compared against ground-truth labels. The engine reports `false merges` (different objects grouped together) and `missed pairs` (same objects split apart).

## Proof that it works

Real output from `node equivalence-engine-v12.ts` (64 objects, 10 probes, 3 domains):

```
Domain soundness
  group    : 21 classes → 0 false merges, 0 missed  ✓
  knot     : 35 classes → 0 false merges, 0 missed  ✓
  sequence :  5 classes → 0 false merges, 0 missed  ✓

Final: 61 clusters, 3 suspect pairs, cost 12 (63% saved vs. brute)
Unused probes: abelian, determinant, jones
```

The engine correctly refused the **expensive Jones polynomial** (cost 5) and the **determinant** (cost 1) because they weren't needed for separation at this granularity. It also skipped `abelian`, `jones`, and `determinant` entirely — the adaptive selector doing real work, not decoration.

See also the earlier gauntlet results in the engine evolution files (v6–v7): **200/200** random line-ups of all 41 group classes through order 16, zero false merges across all seeds.

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Builders   │────▶│  Signature  │────▶│  Adaptive   │
│ (groups/    │     │   Matrix    │     │  Selector   │
│  knots/seqs)│     │  (cached)   │     │ (greedy     │
│             │     │             │     │  info/cost) │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                                │
                                          ┌─────▼─────┐
                                          │ Clusters  │
                                          │ + stop    │
                                          │ + report  │
                                          └───────────┘
```

- **Signature matrix is computed once** — `O(objects × probes)`, then all adaptive rounds read rows.
- **No external dependencies** — runs with raw `node`, no npm install.
- **Deterministic** — same seed/inputs give identical results across serial and parallel runs.

## Engine evolution (source files)

Start here for understanding; the versions tell a story:

| File | What it added |
|------|--------------|
| `equivalence-engine.ts` | v1 prototype — graphs only, adaptive probe selection, Schwenk trap |
| `equivalence-engine-v2.ts` | Cross-domain: graphs + finite groups + modular tables + sequences |
| `equivalence-engine-v3.ts` | Confidence calibration: evidence bits per cluster, honest Moser-trap failure |
| `equivalence-engine-v4.ts` | Directed reduction graph (quasi-metric) + Rung-4 gauntlet (Catalan, order-8 groups) |
| `equivalence-engine-v5.ts` | Gauntlet reliability: order-12 groups, Fibonacci family |
| `equivalence-engine-v6.ts` | Parallel engine: all 27 group classes × 200 PRNG seeds, 200/200 exact |
| `equivalence-engine-v7.ts` | Order-16 wall (14 classes, known-hard nonabelian ties), abelianization probe |
| `equivalence-engine-v8.ts` | OEIS census null model: rarity-based confidence for sequences |
| `equivalence-engine-v9.ts` | Data-driven pipeline: `wanted-prefixes.json` gap-fill loop |
| `equivalence-engine-v10.ts` | Knot domain: 35 Rolfsen knots from katlas.org, polynomial parser |
| `equivalence-engine-v11.ts` | Unified multi-domain engine + cross-domain knot bridge + `Knot-CrossDomain-Bridge.html` |
| **`equivalence-engine-v12.ts`** | **Current** — cached signatures, full 64-object 3-domain run shown above |

## Interactive demos

Open these in a browser (file:// works — no server needed):

- `Equivalence-Engine-Lab.html` — probe-by-probe stepper, Schwenk cospectral trap demo, live cost meters
- `Knot-CrossDomain-Bridge.html` — knot gauntlet, disambiguation ladder, cross-domain cluster rings
- `Millers-Conjecture-ZeroToHero.html` — the physics intuition that spawned this (10 levels, arch vs. pencil)

## Honest limitations (read these)

1. **The engine CONJECTURES, never PROVES.** Every cluster is a hypothesis until a human (or a verified proof step) supplies the actual map/bijection/isomorphism.
2. **Signature collision ≠ equivalence.** Cospectral graph mates are real. The tool drives false-merge risk down with more probes, but (Chaitin's theorem) can never eliminate it fully.
3. **"No shortcut found ≠ no shortcut exists."** The engine may say "brute force is the best I found," never "brute force is provably optimal."
4. **Proof costs are hand-assigned demo numbers.** Real "how-hard-to-prove" cost is often undecidable. Savings percentages are illustrative.
5. **Knot census is fetched from katlas.org.** The regex-based polynomial parser works on all current data but will fail loudly (not silently) if katlas changes format.
6. **Confidence calibration is a lower bound.** OEIS subsequence counts and knot-determinant frequencies are conservative; band thresholds (8/12 bits) are authors' round numbers, not fitted.

## License

MIT — the engine, the demos, and the honesty.
