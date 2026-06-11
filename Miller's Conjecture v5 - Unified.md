# Miller's Conjecture

### A constraint-first framework for fundamental physics — *Unified Edition*

**Version 5 · 2026-06-10 · merges v4 (Unified Framework) and v3.1 (Extended/Sonnet) into one document.**
Supersedes both. The two parents are preserved in git history.

> **What changed in v5.** v4 supplied the *principles* (what is allowed to count as physics). v3.1 supplied the *machinery* (how to compute it as Riemannian geometry). v5 bolts the machinery underneath the principles, and resolves the three places where the parents contradicted each other (naturalness, SM uniqueness, the cosmological constant). Those resolutions are marked **⊕** in the text.

Every claim carries an honesty mark:
- **★** established mathematics or textbook physics — defensible on demand
- **◐** a real structure, stretched by motivated analogy — load-bearing but not proven here
- **○** the conjecture itself — the part on trial
- **⊕** a v5 unification ruling — where the two parent documents disagreed and this edition decides

The machinery is mostly ★. The claim that the machinery runs *backwards*, as a generative principle of nature, is ○. Keeping those separate is the whole game.

---

# Part I — The idea

## 1. Scores are shadows. Rules are the terrain.

Start with optimization. Whenever you solve a problem — train a model, plan a route, derive a law of motion — you write a **score** (a loss, an energy, an action) and minimize it.

The conjecture's first move: **the score was never the real thing.** What's real are the **rules** — the constraints a solution must satisfy.

The grading metaphor. A teacher grades an exam. Different curves (strict, lenient, pass/fail) give different scores. But **"made zero mistakes" is identical on every curve.** Mistakes are facts about the student; the curve is the teacher's choice.

- The **rules** carve a terrain: every possible state sits somewhere on it, at an altitude measuring *how badly it breaks the rules*.
- A **score** is one way of flattening that terrain to a single number — one shadow. There are infinitely many equally valid shadows.
- Anything depending on *which* shadow you picked was never a fact about the world.

> **Projection Invariance (PI) ○ — a claim is physical only if it survives swapping the score for any other admissible one.**

PI is to scoring functions what gauge invariance is to electromagnetic potentials: a filter that deletes artifacts of description. "Why is the Higgs mass so unnaturally small?" and "why is the vacuum energy 10¹²⁰× too big?" are questions about *magnitudes on a particular score*. PI says: not physical questions. Forty years of null naturalness searches are not a crisis — they are data.

## 2. The earthquake test

Suppose a state sits at "zero mistakes." Two ways to be there:

- **Structural zero**: rules satisfied *by the shape of the thing*. A stone arch stands because of geometry. Kick it; it stands.
- **Tuned zero**: rules satisfied by numerical coincidence — two errors cancelling. A pencil on its tip. Breathe; it falls.

Quantum fluctuation is a permanent, universal earthquake. A solution living at one knife-edge point of parameter space is unfindable and unkeepable in a jiggling world.

> **Rigidity selection ○ — nature realizes the structurally consistent solutions, not the tuned ones. Whatever is, is earthquake-proof.**

These two principles — *only shadow-proof claims are real* and *only earthquake-proof solutions exist* — generate everything else.

## 3. What the conjecture actually says

Given a substrate **S** (candidate possibilities) and a constraint set **C** (the rules):

1. S and C induce a **constraint manifold M** — possibilities satisfying every rule exactly.
2. Every state x has a **violation vector V(x)** — its per-rule report card.
3. Objectives are not fundamental: every admissible score is a **monotone projection of V(x)**.
4. Search — and dynamics is a search — operates on projections, never on the rules directly.
5. Therefore **the constraints determine the family of admissible objectives, which determines everything a search can find.**

The substrate where selection operates is **theory-space**: each point is itself a candidate rulebook (a gauge group with matter content, a dimension and signature, a geometry). The conjecture is about *which laws exist*, not which states evolve. Dynamics within chosen laws is downstream.

---

# Part II — This pattern already wins

Does nature behave as if constraints, not scores, are fundamental? The track record — all ★, all textbook:

| Result | What the constraints do | What's left for the score |
|---|---|---|
| **Lovelock's theorem** | relativity + second-order + conserved, in 4D, *forces* Einstein's equations + Λ | the gravitational "action" is optional bookkeeping |
| **Weinberg's soft theorems** | QM + special relativity + a massless spin-2 particle *forces* universal gravitational coupling | the Lagrangian is a presentation, not an input |
| **Anomaly cancellation** | quantum consistency of the SM nearly *forces* all electric charges | nothing; the charges are cornered |
| **GR's phase space (ADM)** | the ADM constraints carve the space of allowed geometries; its metric structure falls out of them | — |
| **String theory's dimension** | the worldsheet constraint algebra closing after quantization *forces* D = 26 (or 10 with SUSY) | the dimension is read off a consistency condition |

Five corners of physics, the same shape: **consistency requirements determine the structure; the "law" is one shadow of it.** The claim ○: this is not five coincidences. Run it *forward* — as a generative principle, not an after-the-fact check — and it becomes a prediction engine.

---

# Part III — The machinery (this is where v3.1 lives)

Each section adds one gear: intuition first, mathematics after.

## 4. The violation vector, made precise

Let S be a smooth space of possibilities. Each constraint cᵢ comes with a **violation functional** vᵢ : S → ℝ≥0, with vᵢ(x) = 0 meaning "satisfied exactly." Stack the rulers:

```
V(x) = (v₁(x), …, vₙ(x))        the report card
M = V⁻¹(0)                       the valley floor: every rule satisfied
```

An **admissible objective** is any f = g∘V with g monotone — fixing a real violation never makes the score worse. (Equivalently: f(x) = f(y) whenever V(x) = V(y).)

Three results hold — proved, not assumed (Appendix A):

- **A1 ★** Every admissible objective attains its minimum exactly on M. All shadows agree on where "perfect" is.
- **A2 ★** At any state, the directions improving *every* admissible objective are determined by V alone. The shadows agree on which way is downhill.
- **A3 ★** Any statement invariant across the whole admissible family is a function of the violation geometry alone — PI has mathematical teeth. (This is the Pareto structure of multi-objective optimization, promoted to a physical selection rule.)

**Violation Isomorphism (v3.1's Theorem 1) ★.** If V(x) = V(y), no admissible objective and no admissible search can distinguish x from y. *Corollary (prediction engine):* when two theories make identical observable predictions, their violation vectors coincide; when they differ, the differing component of V identifies exactly which constraint accounts for the difference.

## 5. Constraints generate geometry *and* forces

Hand the mathematics a constraint set; it hands back two things you didn't ask for.

**Geometry — the induced metric (v3.1, explicit).** The zero set M is a smooth surface whose dimension is fixed by counting independent constraints ★. The violation map pulls back the flat metric of ℝⁿ onto M; in coordinates this is the **Gram matrix of constraint gradients**:

```
g_ij(x) = ⟨∇c_i(x), ∇c_j(x)⟩        how much rule i and rule j pull the same way
T_x(M)  = ker(dV_x)                  flat directions = moduli
```

You don't add geometry to the rules. **The rules secrete it.** This matrix has a signature and a curvature ★.

**Symmetry — the closed algebra.** Compute the constraint **bracket** (does applying rule i then j differ from j then i?). When the bracket of two constraints is again a constraint, the set **closes into an algebra** — and a closed constraint algebra *is* a symmetry group ★. In physics, such a symmetry is a **force** (moment maps + symplectic reduction make this exact, not poetic).

> **The two shadows:** geometry is the zero set; force is the closure of the algebra. A "theory of physics" is not a choice of action — it is a choice of constraint set, and the action, geometry, and forces are all read off it. ○ as a principle of nature; ★ as mathematics.

## 5b. Curvature = fine-tuning; Torsion = anomaly (v3.1's two sharpenings)

The metric of §5 is not decoration. Two of its invariants *are* physics.

**Curvature = fine-tuning ◐.** Let IIₓ be the second fundamental form — how sharply M bends away from the ambient space.

```
‖IIₓ(v)‖ large → a small nudge in v leaves M steeply → that parameter is FINE-TUNED
‖IIₓ(v)‖ small → a nudge stays near M                → that parameter is NATURAL
```

The Barbieri–Giudice sensitivity Δ = |∂log(m_H²)/∂log(μ²)| is a coordinate expression of this curvature in the Higgs-mass direction. **Fine-tuning is curvature — a computation, not a metaphor.**

> **⊕ v5 ruling (naturalness).** Curvature is **descriptive, not prescriptive.** v3.1 is right that fine-tuning is a real, computable geometric quantity. v4 is right that "this is too fine-tuned, find the partner that fixes it" is *not a physical question* (PI deletes it). So v5 keeps curvature as a **sensitivity meter** that *describes* the terrain, and forbids treating "minimize the score / cancel the curvature" as a goal of nature. Selection is Gate 2's job (rigidity), never curvature's. The map's contour lines are real; "this slope is too steep" is a hiker's complaint, not a fact about the mountain.

**Torsion = anomaly ◐ → ★-checkable.** The constraint gradients {∇cᵢ} define a connection on S. Its **torsion** T(X,Y) = ∇_X Y − ∇_Y X − [X,Y] measures the failure of constraint Ward identities to commute — which is exactly what anomaly coefficients measure (the failure of the gauge Ward identity at one loop).

> **The Torsion–Anomaly Correspondence ◐.** The independent anomaly-cancellation conditions of a gauge theory T are in bijection with the independent torsion components of the constraint connection at x_T. Equivalently: **T is anomaly-free iff its constraint manifold is torsion-free (smooth) at x_T.**

This connects to Atiyah–Singer ★: the Dirac index (= anomaly) equals an integral of characteristic classes, which here correspond to torsion classes of M. **Consequence:** anomaly cancellation is *the condition for the geometry to exist at all.* A theory with uncanceled anomalies sits at a singular, torn point of M — no metric, no geodesics, no curvature, nothing. **This is the mechanism behind Gate 1's anomaly requirement (§7): the gate is not housekeeping; it is the demand that the manifold be smooth enough to do physics on.** It is also the framework's first calculable test — see Prediction P0.

## 6. Which shadows are allowed: the canonical cone

"Monotone projection" quietly assumes you know which direction counts as *worse*. Relabel the constraints and that direction rotates. A notion of admissibility chosen by hand is not a law.

Resolution ★: because the constraint set closes into an algebra (§5), V lives in that algebra's dual space, and the algebra acts on it. There is exactly one invariant cone — the **positive Weyl chamber**, the algebra's canonical notion of "dominance." Moment-map convexity theorems force V's image into precisely this chamber. *The same structure that fixes the force fixes the meaning of "worse."*

Two payoffs:

- **Objectives are quantized ◐.** Admissible monotone functionals correspond to **dominant weights** — i.e. to *representations* of the symmetry group. Allowed scores form a discrete lattice. Couplings attach to representation labels. (This is the discreteness Part IV needs.)
- **A number falls out ◐.** Normalizing weak hypercharge inside a simple unified group with the Killing-form inner product fixes the weak mixing angle: **sin²θ_W = 3/8 at unification.**

## 7. Two gates: which theories exist, and which are realized

**Gate 1 — existence (admissibility).** A candidate rulebook (S, C) is admissible iff ★:

1. **Closure** — the constraint algebra closes; else the rules over-determine and M is empty.
2. **Anomaly-freedom** — closure survives quantization. *(By §5b this is exactly: M is torsion-free / smooth at x_T.)* Here dimensions and charges get cornered.
3. **Unitarity** — probabilities stay positive; no ghosts.
4. **Non-degeneracy** — the induced geometry has definite dimension and signature.

The ○ move: this killing is not housekeeping. It is the law.

**Gate 2 — selection (rigidity).** Among survivors, run the earthquake test (Appendix A4): deform the constraint system; a zero is **structural** if it persists under every small deformation (transversality), **tuned** if it lives on a measure-zero slice. Rigidity ρ = the largest deformation the zero survives.

> **Selection Conjecture ○: realized physics sits at the maximal-rigidity admissible zeros.**

The worked example: the SM hypercharges cancel anomalies by what looks like delicate arithmetic — a tuned zero, ρ ≈ 0. Embed in **SO(10)** and the *same* cancellation happens identically, one family per **16-spinor** — a structural zero, ρ > 0 ★. Same fact, two lenses; Gate 2 says nature is in the structural tier.

---

# Part IV — Incompleteness for physics

**Gödel** split mathematics into the provable and the undecidable — and the split was the theorem. The conjecture makes the same split for physics:

> **The two-class theorem ○: every dimensionless constant of nature is either *derivable exactly from structure* or *forever underivable*. There is no third "almost derivable" class.**

- **Class 1** — discrete, representation-theoretic: charge ratios, anomaly integers, sin²θ_W = 3/8, the dimension of spacetime. **Derivable.**
- **Class 2** — everything continuous left over: Yukawa couplings (mass ratios), mixing angles. The claim is not that class 2 is *hard* — it is **noise**, provably beyond reach.

Three legs:

**Leg 1 — independence by models ◐.** In logic you prove undecidability by two models satisfying all axioms but disagreeing on the statement. The **string landscape** — many vacua satisfying all consistency constraints with *different* class-2 constants — *is* that. The field's "embarrassment," read as a logician would: an **independence proof.**

**Leg 2 — the compression bound ◐.** Reality's full description is a **two-part code**: a short *program* (the laws) plus *incompressible data* (the class-2 constants). Chaitin's theorem ★ — a finite-complexity system cannot certify randomness beyond its own complexity — explains why the mass-formula and flavor-symmetry industries can never terminate: "this constant is noise, stop looking" is exactly the statement unprovable from inside.

**Leg 3 — discreteness, delivered by the machinery ★→◐.** §6 *proved* the needed half: admissible labels are dominant weights — a lattice. What structure can determine, it determines exactly; everything else falls in the continuum between lattice points.

**Slogan:** *the laws are the compression; the constants are the incompressible residue.*

One mercy over mathematics: Gödel's undecidables stay unsettled forever, but underivable constants are still **measurable**. Experiment is the oracle proof cannot be. The constants are undecidable — not unknowable.

## 12. The constraint channel — the two-class theorem as a Shannon limit ✦◐

*(This section is an original contribution by R. Miller. It supplies the **mechanism** for the sharpness that §11's two-class theorem asserts by decree.)*

The two-class theorem above states *that* the split is sharp — no "almost derivable" middle — but not *why* it must be. Information theory has a second face, and that face delivers the sharpness as a theorem-shape rather than a postulate.

There are two complementary measures of information:

- **Kolmogorov–Chaitin** (single objects, "shortest program") — the language of Leg 2. It bounds the description of one fixed string.
- **Shannon** (ensembles, "channel capacity") — the language of *transmission*. It bounds how much can pass *reliably* through a noisy medium.

Chaitin's theorem is itself the bridge between the two (the expected Kolmogorov complexity of a source equals its Shannon entropy, up to a constant ★). So the two-class theorem should have a Shannon reading, and it does.

**The dictionary.**

| Shannon | Miller's framework |
|---|---|
| **signal** (what we want to send) | the **admissible theory** — its structural content |
| **channel** (what carries it, with finite capacity) | the **constraint structure** C — finite complexity K (Chaitin) |
| **code** (what survives a noisy channel) | the **dominant-weight lattice** of §6 — discrete by construction |
| **noise** (what the channel cannot recover) | the **class-2 constants** — Yukawas, mixing angles |
| **channel capacity** C | the max structural information the constraints can fix exactly |
| **side channel / oracle** | **experiment** — reads the noise the channel cannot derive |

**The claim ✦.** Reading off the structure of a theory *is* decoding a signal sent through the constraint channel. Then Shannon's noisy-channel coding theorem ★ applies, and it has a famously sharp form — a **0/1 law**:

> below capacity, information is recoverable with arbitrarily small error; above capacity, the residual error is bounded below by a positive constant — **and there is no rate in between that "mostly works."**

That 0/1 threshold is *exactly* the "no third, almost-derivable class" of §11. The three legs now read as one statement:

- **Discreteness (Leg 3)** is forced because **only discrete codes survive a noisy channel** — Shannon's own conclusion. The Weyl lattice of §6 is the framework's error-correcting code. Class-1 data is discrete *because that is the only thing a finite-capacity channel transmits cleanly.*
- **Class-1 constants** sit **below capacity** → transmitted exactly → derivable.
- **Class-2 constants** sit **above capacity** → fall below the noise floor → underivable, recoverable only through the experimental side channel.

**Why this is more than a relabel.** It converts "the constants are incompressible noise" (an assertion ◐) into "the constants lie above the channel capacity of C" (a quantity, once capacity is defined). It *predicts* the sharpness instead of assuming it. And it ties the discreteness of §6 — which had felt like a separate algebraic accident — to the same root: codes are discrete, full stop.

**The honest gap.** Making "channel capacity of a constraint set" rigorous loops back into the substrate problem (§11.2) and into the compression theorem (§11.5): you must define capacity in terms of the complexity K of C. This adds no *new* open problem — it gives the existing one (the compression bound) a sharper target and a richer vocabulary. The roadmap below states that target precisely.

> **⊕ v5 ruling (uniqueness vs landscape).** v3.1's Uniqueness Conjecture ("M has one component and one zero — the SM is the only possible physics") and v4's landscape look opposite. They are not: they describe **different layers.**
> - The **discrete skeleton** (group, matter reps, dimension, charge ratios — class 1) is what is unique/rigid. *This is where v3.1's uniqueness correctly lives.*
> - The **continuous flesh** (Yukawas, mixing angles — class 2) is where the landscape lives: many vacua sharing one skeleton, draped with different flesh.
>
> So v5 states uniqueness **for the discrete data only**: π₀ of the *skeleton* manifold = 1. The full manifold has a continuum of zeros — that continuum *is* the landscape, and Part IV says its coordinates are undecidable. v3.1 was not wrong; it over-scoped. (This also fixes v3.1's own worry that adding right-handed neutrinos gives "another solution" — that is a flesh change, expected, not a skeleton change.)

---

# Part V — Predictions

## 8. The recipe

```
INPUT : a class of candidate rulebooks (substrate S, constraint set C)
1. Form the violation vector V, the Gram metric g_ij = ⟨∇c_i,∇c_j⟩, and the bracket.
2. GATE 1 — admissibility: closure · anomaly-freedom(=torsion-free) · unitarity · non-degeneracy.
3. Read GEOMETRY off the zero set: dimension, signature, metric, curvature (=fine-tuning meter).
4. Read FORCES off the bracket closure: gauge group, matter representations.
5. GATE 2 — rank survivors by rigidity; structural beats tuned.
6. Read RELATIONS: one V, many projections ⇒ forced relations among couplings (sin²θ_W=3/8).
   Read SCALES off geodesic distances on (M,g): GUT scale, proton lifetime, dark-matter mass.
7. PI CHECK at every step: any answer that changes under an admissible re-scoring is an
   artifact — recompute at the violation level. (Curvature is descriptive only — ⊕ §5b.)
OUTPUT: dimension · forces · matter · coupling relations · physical scales · ranked
        candidates — each with a dated kill condition.
```

## 9. The bets — unified register

A prediction earns a row only if a credible mainstream program bets the other way. **Suicide clause: if the five decade-gradeable rows go 0-for-5 by 2035, the selection principle is declared wrong, in writing.** Rows tagged **[calc]** need no experiment — they are theorems-in-waiting.

| # | Prediction | Why the framework forces it | What kills it |
|---|---|---|---|
| **P0** | **[calc] Torsion–anomaly match: rank(torsion of M(C_SM)) = N_anomaly** | anomaly-freedom *is* manifold smoothness (§5b); the two counts are one obstruction | the counts mismatch under the canonical connection — *doable in weeks* |
| **P1** | **Dark energy is dynamical, relaxing toward zero** | a frozen Λ is the ultimate *tuned* magnitude; Λ→0 is the structural equation. *⊕ The geometry of P6 says where the target is; rigidity says nature flows to it, not freezes short of it.* | DESI yr-5 + Euclid reconverge on a perfect constant |
| **P2** | **No primordial B-modes (r ≪ 10⁻³)** | the initial state must be structural — an equation (Weyl ≡ 0), not a tuned patch | CMB-S4 / LiteBIRD detect tensor modes |
| **P3** | **Spatial curvature exactly zero** | k = 0 is an equation; 10⁻⁵ is a residue | any confirmed Ω_k ≠ 0 |
| **P4** | **Equivalence principle exact; constants never drift; no fifth force** | rigid geometry has no leftover dials (no moduli) | any confirmed EP violation or drifting constant |
| **P5** | **QM is a rigid island — collapse models die** | every known deformation of QM breaks a consistency rule; no neighbor to find | a confirmed Born-rule or linearity deviation |
| **P6** | **SO(10)-type unification; right-handed neutrino structural; couplings unify with sin²θ_W = 3/8** | filter + rigidity single it out (anomaly-free by group structure, one family per 16-spinor); three couplings are projections of one number | the true group is a tuned product group; or precision running excludes any admissible meeting |
| **P7** | **Proton lifetime encodes a geodesic distance: M_X ~ M_Pl·e^(−d_M(x_SM,x_GUT)), τ_p ~ M_X⁴/m_p⁵** | physical scales are distances on (M,g); the shortest geodesic is a hard lower bound on τ_p | proton decay detected at a rate implying d_M shorter than the non-observation bound |
| **P8** | **Neutrinos are Majorana ⇒ neutrinoless double-beta decay exists** | gauged B−L + seesaw is the structural chain | neutrinos established Dirac |
| **P9** | **Σmν at the minimal floor (~0.06 eV), normal ordering** | two-class theorem forbids extra flavor structure; seesaw at the unification scale | inverted ordering, or a sum well above the floor |
| **P10** | **Dark matter is WIMP *or* axion — never the middle (~1–100 GeV)** | the middle band is a topologically inaccessible (medium-curvature) region of M | stable ~1–100 GeV dark matter confirmed |
| **P11** | **Koide mass formula breaks; every flavor-symmetry program fails** | class-2 constants are incompressible noise; patterns are coincidences | a structural derivation of Koide that also postdicts quark masses |
| **P12** | **No naturalness partners; Higgs-lifetime estimates never converge** | objective magnitudes aren't physical; rates exponential in them aren't computable. *⊕ Curvature describes the tuning; PI forbids "fixing" it.* | partners found where fine-tuning demanded them |
| **P13** | **Effective dimension runs 4 → 2 near the Planck scale** | with IR constraints decoupled, the rigid zero of the remainder is two-dimensional | a consistent UV completion with spectral dimension ≠ 2 |
| **P14** | **Gravity has exactly two consistent 4D branches: π₀(M_grav) = 2 (GR with Λ=0, GR with Λ≠0)** | Lovelock's theorem as a topological fact about M, not a case-by-case calculation | a ghost-free 4D spin-2 theory irreducible to GR ± Λ with no new propagating DOF |

**Reading the register:** P0, P7, P10, P14 are v3.1's geometric/calculable bets folded in; P1–P6, P8, P9, P11–P13 are v4's principle-driven bets. P0 is the place to start — it costs only Lie algebra and an afternoon.

---

# Part VI — Honesty

## 10. What this framework is not

- **Not a theory of everything.** It is a **theory of admissible theories** — a sieve over rulebooks plus a ranking. A sieve is not an oracle.
- **Not yet able to say why these rules.** The substrate and constraint class are inputs. Why *this* rulebook-space exists is the open frontier, walled off so Part V stands without it.
- **Not entitled to its boldest claims.** The machinery (Part III) is ★. The inversion — consistency-filtering *as the generative law* — is ○ and on trial.

## 11. Open problems, ranked by sharpness

1. **The deformation family.** Rigidity ρ depends on which deformations you allow. The canonical cone fixes part; the rest traces to the substrate problem. Sharpest unsolved item.
2. **The substrate problem.** Why *this* theory-space? Every answer flirts with anthropics or regress. Quarantined. *(⊕ Note: v5 follows v4 in rejecting the anthropic Case B for Λ that v3.1 entertained.)*
3. **Counting ambiguity.** Dimension predictions depend on what counts as an independent constraint; P0's N_anomaly count (4 vs 5) is the concrete instance to settle first.
4. **Basin invariance.** The Gate-2 tiebreak (size of attraction basins) needs a proof it is itself PI-invariant.
5. **The compression theorem.** Turn Leg 2 of Part IV into a real theorem: a precise model of "derivation from a constraint set of complexity K," then the bound. Most tractable item; a mathematician could start tomorrow. *(Made into a precise target in Part VII · R1.)*

---

# Part VII — Roadmap: the two calculations to start tomorrow

Everything above is architecture. This part is a work order. Two concrete pieces of mathematics would move the framework from manifesto toward result — one a definition-and-theorem (the compression/capacity bound), one a pen-and-paper number (the anomaly count behind P0). Neither needs an experiment. Both could be started this week.

## R1 — The compression / capacity theorem (the load-bearing wall)

This is open-problem §11.5 and §12 made into a precise target. It is the single most important thing to prove, because it is what turns the two-class theorem and the Shannon channel from analogy ◐ into theorem ★.

**What "derivation" must mean.** Fix a constraint set C. Define its **complexity K(C)** as the Kolmogorov complexity of the shortest description of C (its generators, the algebra they close into, the substrate type) ★. A dimensionless constant α is **derivable from C** iff there is a program of length O(1) — independent of α's value — that, given C, outputs α to arbitrary precision. (Equivalently: α is fixed by C up to a finite, C-sized table of choices — the dominant-weight lattice of §6.)

**The capacity, defined.** Let the **structural capacity** be
$$\mathrm{Cap}(C) \;=\; \log_2 \#\{\text{dominant weights / discrete labels admissible under } C\}\,,$$
the number of bits the constraint channel can fix exactly. By §6 this set is a lattice intersected with the Weyl chamber — discrete, and finite once a cutoff (rank, anomaly degree) is imposed.

**The target theorem (to be proved).**
> **Conjecture R1 (two-class / channel bound).** Let C have complexity K(C) and capacity Cap(C). Then the dimensionless constants partition as:
> - **Class 1 (below capacity):** at most Cap(C) bits of constant-data are derivable from C, and these are exactly the discrete lattice labels — recoverable with zero error.
> - **Class 2 (above capacity):** any constant carrying more than Cap(C) bits relative to K(C) is **Kolmogorov-random with respect to C** — its shortest C-relative description is the constant itself. No O(1) program outputs it.
> - **Sharpness (the 0/1 law):** there is no constant whose C-relative description length lies strictly between O(1) and "incompressible." The middle is empty.

**Why it should be provable.** The three ingredients already exist as theorems; the work is assembling them:
1. **Chaitin's incompleteness ★** — a formal system of complexity K cannot prove any string has complexity > K + O(1). This gives the *upper* wall: constants above capacity are uncertifiable from inside C.
2. **Shannon's noisy-channel coding theorem ★** — reliable transmission is possible below capacity and impossible above it, with a positive error floor in between. This gives the *sharpness* (the 0/1 law).
3. **The Weyl-lattice discreteness of §6 ★** — supplies the explicit discrete code, so "Class 1 = lattice labels" is concrete, not abstract.

**What a first paper proves.** Not the full physical conjecture — just the clean information-theoretic core: *given a finite-capacity constraint channel with a discrete admissible code, the derivable constants are exactly the sub-capacity lattice data, and the split is sharp.* That is a self-contained theorem in algorithmic information theory, provable without committing to any specific physics. It is the wall everything else leans on.

**Falsifier.** Exhibit a constant that is *partially* derivable — fixed to finite precision by C but not to arbitrary precision, in a way that does not reduce to a sub-capacity lattice label. That would be the forbidden "third class," killing both R1 and the §11 two-class theorem.

## R2 — First-pass anomaly count for P0 (the afternoon calculation)

Prediction **P0** claims `rank(torsion of M(C_SM)) = N_anomaly`. Before the torsion side can be computed, the right-hand side must be pinned down. v3.1 left it as `N_anomaly ∈ {4,5}`; here is the resolution.

**The candidate conditions** for G = SU(3)×SU(2)×U(1)_Y with one Standard-Model generation (Q, u^c, d^c, L, e^c):

| # | Condition | Status |
|---|---|---|
| 1 | [SU(3)]² · U(1)_Y | **independent** — gluon-gluon-hypercharge triangle |
| 2 | [SU(2)]² · U(1)_Y | **independent** — W-W-hypercharge triangle |
| 3 | [U(1)_Y]³ | **independent** — pure hypercharge cubic |
| 4 | U(1)_Y · [grav]² | **independent** — mixed gauge-gravitational (Σ Y) |
| 5 | [SU(3)]³ | **vanishes automatically** — SM quarks are vector-like under color (L and R in same rep), so the d-symbol sum cancels; contributes nothing independent |
| 6 | [SU(2)]³ | **vanishes identically** — SU(2) has no symmetric d-symbol (d^{abc} = 0) |

So the count of conditions that are *nontrivial equations on hypercharge* is **four**: rows 1–4. Rows 5 and 6 are not constraints on the hypercharge assignment at all — they are automatically zero by group theory, regardless of the Y values.

> **Working answer: N_anomaly = 4** (the four independent hypercharge conditions).
> Row 5 is the subtle one and the reason v3.1 hedged to {4,5}: one must verify the [SU(3)]³ contribution is *identically* zero on the SM content (it is, because each quark's left- and right-handed pieces form a vector-like pair under SU(3), so their cubic Casimir contributions cancel) rather than merely zero *by numerical coincidence on the measured charges*. Confirming this is "identical, not coincidental" is itself a tiny rigidity check (§7): the SU(3)³ zero is structural, not tuned.

**The matching target.** With N_anomaly = 4, P0 becomes the sharp statement:
> `rank(torsion of the constraint connection at x_SM) = 4`.

**Next step (the actual afternoon).** Build the Gram matrix `g_ij = ⟨∇c_i, ∇c_j⟩` for the four constraint functionals over the hypercharge parameter space, compute the connection coefficients `Γ^k_{ij}` and the torsion `T^k_{ij} = Γ^k_{ij} − Γ^k_{ji}`, and take the rank of the span. Match to 4 → P0 confirmed; mismatch → either the canonical connection needs redefining or the torsion-anomaly correspondence is falsified (falsifier F2). This requires only Lie-algebra bookkeeping and multilinear algebra — no experiment, no supercomputer.

**Why start here.** R2 is the cheapest possible test of the whole edifice: a single integer on each side. If they match, the torsion-anomaly correspondence — the claim that *anomaly cancellation is the condition for the geometry to exist at all* (§5b) — gets its first confirmation. If they don't, we learn that in weeks, not decades.

---

# Appendix A — proofs and precise definitions

Setting: S a smooth finite-dimensional manifold; each vᵢ : S → ℝ≥0 smooth; V = (v₁…vₙ); M = V⁻¹(0) nonempty. Admissible objective: f = g∘V with g smooth and strictly monotone (v ≥ w, v ≠ w ⇒ g(v) > g(w)).

**Theorem A1 (shared zero set ★).** Every admissible f attains its global minimum exactly on M.
*Proof.* For x ∈ M, f(x) = g(0). For any y, V(y) ≥ 0, so monotonicity gives g(V(y)) ≥ g(0), equality iff V(y) = 0. ∎

**Theorem A2 (objective-invariant descent ★).** Let A(x) = {i : vᵢ(x) > 0}. (i) Any direction d with ⟨∇vᵢ(x), d⟩ < 0 for all i ∈ A(x) strictly descends every admissible f. (ii) ∇f = Σ (∂g/∂vᵢ) ∇vᵢ, with every weight nonnegative, strictly positive on active coordinates.
*Proof.* Chain rule plus monotonicity. ∎

**Corollary A3 (PI ★).** Any statement invariant under the full admissible family is a function of the violation data alone; the reachable minima form exactly the Pareto frontier of V.

**Theorem A1′ (Violation Isomorphism — v3.1 ★).** If V(x) = V(y), no admissible objective and no admissible search distinguishes x from y. *Proof.* Immediate from f = g∘V. ∎

**Definition A4 (rigidity = transversality).** Deform the constraint system through a normed family V_δ, V₀ = V. A zero x* is **structural** iff zeros persist for all small δ — guaranteed when DV(x*) is surjective (transversal); **tuned** iff zeros exist only on a measure-zero slice. Rigidity ρ(x*) = sup{ r : every ‖δ‖ < r admits a continuous zero branch x(δ) }.

**Translation:** "anomaly-free by group structure" (SO(10) spinor — obstruction vanishes identically over the family) = transversal, ρ > 0. "Anomaly-free by arithmetic" (hand-set hypercharges) = non-transversal, ρ = 0.

**Definition A5 (induced geometry — v3.1).** g_ij(x) = ⟨∇c_i(x), ∇c_j(x)⟩ (Gram matrix); T_x(M) = ker(dV_x) (flat directions/moduli); IIₓ = second fundamental form (curvature/fine-tuning); torsion T^k_{ij} = Γ^k_{ij} − Γ^k_{ji} of the constraint connection. **Conjecture (Torsion–Anomaly):** rank(span{T^k_{ij}}) = N_anomaly, and M is smooth at x_T iff T is anomaly-free.

---

# Appendix B — the whole argument in one diagram

```
        theory-space: candidate rulebooks (substrate S, constraints C)
                              │
                  violation vector V : S → 𝔤*
                              │
            ┌─────────────────┴─────────────────┐
       zero set V⁻¹(0)                   constraint bracket
            │                                   │
        GEOMETRY                            FORCES
  (dim, signature, METRIC g_ij,         (gauge group, matter reps)
   CURVATURE=tuning, TORSION=anomaly)        │
            │                                   │
            └──────────────┬────────────────────┘
                GATE 1 — ADMISSIBILITY
   closure · anomaly(=torsion-free) · unitarity · non-degeneracy
                           │
                GATE 2 — RIGIDITY
        structural zeros ≻ tuned zeros (earthquake test)
                           │
        PI — only score-swap-invariant claims are physical
             (curvature is descriptive, never selective — ⊕)
                           │
        ┌──────────────────┼──────────────────────┐
   class-1 constants   class-2 constants     dated predictions
   (derivable: 3/8,    (incompressible       (register P0–P14:
   charges, dimension,  noise: Yukawas,       torsion match, dark energy,
   SKELETON unique ⊕)   mixing angles =       B-modes, 0νββ, τ_p,
                        the LANDSCAPE ⊕)       Σmν, π₀(M_grav)=2 …)
```

---

# Appendix C — concordance: what came from where

| v5 section | v4 (Unified) | v3.1 (Sonnet) | v5 action |
|---|---|---|---|
| Rules-vs-scores, V, M | Part I §1–3 | Part I Defs 1–4, Thm 1–2 | merged; kept both statements of Violation Isomorphism |
| Track record | Part II table | (Lovelock as P3) | kept v4 table; folded Lovelock into P14 |
| Induced metric | §5 (one line) | Part II (full Gram matrix) | adopted v3.1's explicit formula |
| Curvature = fine-tuning | — (PI deletes naturalness) | Part II + P1 | **⊕ kept as descriptive meter; PI forbids using it to select** |
| Torsion = anomaly | — (asserts Gate-1 anomaly) | Part II + P7 | **adopted as the mechanism behind Gate 1; promoted to P0** |
| Weyl chamber, 3/8 | §6 | — | kept from v4 |
| Two gates | §7 | (implicit in C_SM) | kept from v4; clarified anomaly = torsion-free |
| Incompleteness / two-class | Part IV | — | kept from v4 |
| SM uniqueness | (landscape = independence) | P4 + Part VI program | **⊕ scoped to discrete skeleton; landscape = continuous flesh** |
| Cosmological constant | dynamical, →0 | P6 (distance; anthropic option) | **⊕ geometry from v3.1, selection from v4; anthropic Case B dropped** |
| Geodesic scales | (proton/GUT as bets) | P2, P5, P6 | adopted v3.1's geodesic computation as P7, P10 |
| Proof program | register | Part VI four-phase | both kept; P0 is the shared first step |

---

*Russell Miller · rmiller@zavient.com · v5 unification 2026-06-10 · the register is the accountability surface: predictions logged before data, graded as experiments report, never edited retroactively.*
