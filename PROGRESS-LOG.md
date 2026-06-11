# PROGRESS LOG — Equivalence Engine (lab notebook)

> APPEND ONLY. Newest entries at the BOTTOM. This is the source of truth a fresh/compacted
> session reads FIRST (after HANDOFF.md). Every entry: DID / RESULT / LEARNED / CURRENT RUNG /
> NEXT / OPEN RISKS. See HANDOFF.md §2b-ii for the protocol.

---

## 2026-06-10 — Session 0 (baseline / project setup)

**DID:**
- Built the equivalence engine prototype (graphs): adaptive probe selection (max ambiguity-reduction
  per unit cost) + branch-and-bound proof-propagation. Source saved in `equivalence-engine.ts`.
- Validated on a 12-node graph maze (5 hidden classes in costume; seeded with cospectral mates
  STAR vs C4+isolated, and same-degree-sequence impostors C6 vs two-triangles).
- Packaged project folder + HANDOFF.md. Agreed strategy: MATH FIRST, climb the ladder, no skipping.

**RESULT (measured, real sandbox output):**
- Smart engine used probes: edgeCount, degreeSeq, triangleCnt — cost 6. Did NOT need spectrum (cost 10).
- Ambiguity 66 → 9 (true equivalence pairs). SOUND (0 false merges). 5 classes found.
- Branch&bound: brute=74 work units, toolkit=16 ⇒ **78% proof-effort saved**.
- Naive "spectrum-only" (cost 10): FALSE-MERGED cospectral STAR & C4K1 ⇒ unsound.
- => Smart adaptive engine was BOTH cheaper (6<10) AND sounder than the big-probe approach.

**LEARNED:**
- The arch/pencil false-positive is real and built into mathematics (Schwenk cospectral mates).
  More probes drive false-merge risk down but (Chaitin) can never eliminate it.
- "Searchability = geometry" (nontrivial metric ⟺ better-than-brute-force search) is ALREADY KNOWN:
  Levin universal search 1973, Solomonoff, Occam's-razor thm (Blumer 1987), Hutter AIXI, No-Free-Lunch
  (Wolpert-Macready 1997). Framework REDISCOVERED it = sanity check, NOT a new result. ◐
- Fresher framing that's more Russell's: cost is a QUASI-metric (asymmetric) ⇒ one-way functions ⇒
  "the framework predicts cryptography." ✦-leaning-◐.
- The engine CONJECTURES, never PROVES. Confirmed lens-not-machinery stance.

**CURRENT RUNG:** 1 (known-answer toys, single domain=graphs). Solid. Ready to climb to Rung 2.

**NEXT (concrete, start cold):**
1. Build interactive HTML for the engine — match forest·lake·mountain LIGHT theme of
   `Millers-Conjecture-ZeroToHero.html` (shared canvas palette object `C={}`). Show: objects,
   ambiguity dropping as probes are adaptively chosen, a false-merge appearing then dying when a
   probe is added, live brute-vs-toolkit cost. Could be a new "Level 7" or a sibling page.
2. Broaden engine to ≥1 NON-graph domain (integer sequences already prototyped; add knots via
   invariants [crossing#, Jones/Alexander coeffs, determinant] and/or finite groups via
   [order, abelian?, #conj classes, element-order multiset, character-table fingerprint]).
   Dream demo: cluster ACROSS domains (cyclic group ≅ cycle graph ≅ modular arithmetic) via a
   shared abstract signature = the "beats OEIS" payoff. Save as `equivalence-engine-v2.ts`.

**OPEN RISKS / honesty flags:**
- Cost model was hand-assigned here. Real "how-hard-to-prove" cost is itself often undecidable —
  the branch-and-bound bound is heuristic, not guaranteed. Flag this whenever reporting savings.
- "Sound" was checkable only because ground truth was planted. On real problems, soundness is
  unknowable — manage via more probes + calibrated confidence, never claim certainty.
- Do NOT climb past Rung 4 (credibility gauntlet) until the tool rediscovers KNOWN equivalences
  it was not told. No pointing at open problems before that.
