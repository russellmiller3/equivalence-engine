# Miller's Conjecture

### A constraint-first framework for fundamental physics

**Version 4 · 2026-06-10 · supersedes all v3 documents (preserved in git history)**

Every claim in this document carries an honesty mark:
- **★** established mathematics or textbook physics — defensible on demand
- **◐** a real structure, stretched by motivated analogy — load-bearing but not proven here
- **○** the conjecture itself — the part on trial

The machinery is mostly ★. The claim that the machinery runs *backwards*, as a generative principle of nature, is ○. Keeping those separate is the whole game.

---

# Part I — The idea

## 1. Scores are shadows. Rules are the terrain.

Start with something familiar: optimization. Whenever you solve a problem — train a model, plan a route, derive a law of motion — you write down a **score** (a loss function, an energy, an action) and you minimize it.

Here is the conjecture's starting move: **the score was never the real thing.**

What's real are the **rules** — the constraints a solution has to satisfy. Think of a teacher grading an exam. Different teachers use different grading curves: strict, lenient, curved, pass/fail. But "made zero mistakes" looks identical on *every* curve. The mistakes are facts about the student. The curve is a choice made by the teacher.

In this picture:

- The **rules** (constraints) carve a terrain: every possible state of the world sits somewhere on it, and its altitude measures *how badly it breaks the rules*.
- A **score** is just one way of flattening that terrain into a single number — one shadow of it. There are infinitely many equally valid shadows.
- Anything that depends on *which* shadow you picked was never a fact about the world.

That last line is the conjecture's first principle, and it deserves a name:

> **Projection Invariance (PI) ○ — a claim is physical only if it survives swapping the score for any other admissible one.**

PI is to scoring functions what gauge invariance is to electromagnetic potentials: a filter that deletes artifacts of description. And it has immediate, uncomfortable consequences. "Why is the Higgs mass so unnaturally small?" and "why is the vacuum energy 10¹²⁰ times bigger than observed?" are questions about *magnitudes on a particular score*. PI says: not physical questions. Forty years of null results hunting for the particles that were supposed to fix the first one — that's not a crisis. That's data.

## 2. The earthquake test

Second move. Suppose a state satisfies every rule — it sits at "zero mistakes." There are two very different ways to be there:

- **Structural zero**: the rules are satisfied *identically*, by the shape of the thing. An arch stands because of its geometry. Push it; it stands.
- **Tuned zero**: the rules are satisfied by numerical coincidence — two errors cancelling. A plank balanced on two wobbly sticks. Breathe on it; it falls.

Now notice: in physics, something is always breathing on everything. Quantum fluctuation is a permanent, universal jiggle. A solution that exists only at one knife-edge point of parameter space is unfindable and unkeepable in a jiggling world.

> **Rigidity selection ○ — nature realizes the structurally consistent solutions, not the tuned ones. Whatever is, is earthquake-proof.**

These two principles — *only shadow-proof claims are real* and *only earthquake-proof solutions exist* — generate everything else in this document.

## 3. What the conjecture actually says

Stated compactly. Given a substrate **S** (the space of candidate possibilities) and a constraint set **C** (the rules):

1. S and C induce a **constraint manifold M** — the set of possibilities satisfying every rule exactly.
2. Every state x has a canonical **violation vector V(x)** — its per-rule report card.
3. Objective functions are not fundamental: every admissible score is a **monotone projection of V(x)** — a flattening that never calls a worse report card better.
4. Search — and dynamics is a search — operates on projections, never on the rules directly.
5. Therefore **the constraints determine the family of admissible objectives, which determines everything a search can find.** The terrain is fundamental; every score is a shadow.

One commitment makes the physics version well-posed: the substrate where selection operates is **theory-space** — each point is itself a candidate rulebook (a gauge group with matter content, a dimension and signature, a geometry). The conjecture is about *which laws exist*, not which states evolve. Dynamics within the chosen laws is a downstream application.

---

# Part II — This pattern already wins

Before any new machinery, an honest question: does nature actually behave as if constraints, not scores, are fundamental? Here is the track record — all ★, all textbook:

| Result | What the constraints do | What's left for the score |
|---|---|---|
| **Lovelock's theorem** | demand: respects relativity, second-order equations, conserved — in 4D this *forces* Einstein's equations + Λ | the famous "action" for gravity is optional bookkeeping, derivable after the fact |
| **Weinberg's soft theorems** | demand: quantum mechanics + special relativity + a massless spin-2 particle — *forces* it to couple like gravity, universally | the Lagrangian is a presentation, not an input |
| **Anomaly cancellation** | demand: quantum consistency of the Standard Model — nearly *forces* the electric charges of all known particles | nothing; the charges look "chosen" but are cornered |
| **General relativity's phase space** | the ADM constraints carve the space of allowed geometries; the metric structure of that space falls out of the constraints themselves | — |
| **String theory's dimension** | demand: the worldsheet constraint algebra closes after quantization — *forces* D = 26 (or 10 with supersymmetry) | the dimension of spacetime is read off a consistency condition |

Five times, in five different corners of physics, the same shape: **consistency requirements determine the structure; the "law" you write down afterward is one shadow of it.**

The conjecture's claim ○ is that this is not five coincidences. It is the only mechanism there is — and running it *forward*, as a generative principle rather than an after-the-fact check, turns it into a prediction engine.

---

# Part III — The machinery

Now we earn the claims. Each section adds one gear, with the intuition first and the mathematics after.

## 4. The violation vector, made precise

Let S be a smooth space of possibilities. Each constraint cᵢ comes with a **violation functional** vᵢ : S → ℝ≥0 — a ruler measuring how badly state x breaks rule i, with vᵢ(x) = 0 meaning "satisfied exactly." Stack the rulers into one object:

```
V(x) = (v₁(x), …, vₙ(x))        the report card
M = V⁻¹(0)                       the zero set: every rule satisfied
```

An **admissible objective** is any f = g∘V where g is monotone — improving a real violation can never make the score worse. This is the precise version of "every score is a shadow of the terrain."

Three results then hold — proved, not assumed (Appendix A):

- **A1 ★** Every admissible objective attains its minimum exactly on M. All shadows agree on where "perfect" is.
- **A2 ★** At any state, the directions that improve *every* admissible objective are determined by V alone. The shadows even agree on which way is downhill.
- **A3 ★** Therefore any statement invariant across the whole admissible family is a function of the violation geometry alone — PI has mathematical teeth. (Connoisseurs will recognize the Pareto structure of multi-objective optimization; PI is that structure promoted to a physical selection rule.)

## 5. The bonus nobody ordered: constraints generate geometry *and* forces

Here is where the conjecture stops being philosophy. Hand the mathematics a constraint set, and it hands you back two things you didn't ask for.

**Geometry.** The zero set M is a smooth surface whose dimension is fixed by counting independent constraints ★. Better: the constraints themselves induce a metric on it — the matrix of overlaps between constraint gradients (how much rule i and rule j "pull in the same direction") *is* a geometry, with a signature and curvature ★. You don't add geometry to the rules. The rules secrete it.

**Symmetry.** Compute how constraints interact (their bracket — the standard tool for "does applying rule i then j differ from j then i"). When the bracket of two constraints is again a constraint, the set **closes into an algebra** — and a closed constraint algebra *is* a symmetry group ★. In physics, a symmetry group of this kind is a **force**: the standard machinery (moment maps and symplectic reduction, for the connoisseurs) makes this identification exact, not poetic.

> **The two shadows:** geometry is the zero set of the constraints; force is the closure of their algebra. A "theory of physics" is not a choice of action. It is a choice of constraint set — and the action, the geometry, and the forces are all read off it. ○ as a principle of nature; ★ as mathematics.

This is why the conjecture can speak about gravity and grand unification at all: the objects physicists fit to data are, in this picture, *outputs* of the constraint structure.

## 6. Which shadows are even allowed: the canonical cone

A subtlety, and resolving it pays for itself twice. "Monotone projection" quietly assumes you know which direction counts as *worse* in violation space. Relabel the constraints — mix rule 1 and rule 2 into new combinations — and that "worse" direction rotates. A notion of admissibility you have to pick by hand is not a law.

The resolution ★: the violation vector does not live in a featureless number-space. Because the constraint set closes into an algebra (§5), V naturally lives in that algebra's dual space, and the algebra acts on it. There is exactly one cone invariant under that action — known to representation theorists as the **positive Weyl chamber**, the algebra's canonical notion of "dominance." Convexity theorems for moment maps force the image of V into precisely this chamber. *The same structure that fixes the force fixes the meaning of "worse."* Nothing is chosen by hand.

Two payoffs:

- **Objectives are quantized ◐.** The admissible monotone functionals correspond to **dominant weights** — which is to say, to *representations* of the symmetry group. Allowed scores form a discrete lattice, not a continuum. Couplings attach to representation labels. (Hold this thought; it detonates in Part IV.)
- **A number falls out ◐.** The chamber is defined by the algebra's natural inner product (the Killing form). Normalizing the weak-hypercharge direction inside a simple unified group with that same inner product fixes the weak mixing angle: **sin²θ_W = 3/8 at unification**. The structure that made "monotone" well-defined predicts a measured constant's high-energy value.

## 7. Two gates: which theories exist, and which are realized

The machinery now assembles into a sieve with two gates.

**Gate 1 — existence (the admissibility filter).** A candidate rulebook (S, C) is admissible iff ★:

1. **Closure** — the constraint algebra closes; otherwise the rules over-determine and M is empty.
2. **Anomaly-freedom** — closure survives quantization; this is where dimensions and charges get cornered.
3. **Unitarity** — probabilities stay positive; no ghost states.
4. **Non-degeneracy** — the induced geometry has definite dimension and signature.

These four are the working consistency conditions of constrained quantum field theory — physicists already use them to *kill* broken proposals. The ○ move: that killing is not housekeeping. It is the law.

**Gate 2 — selection (rigidity).** Among the survivors, run the earthquake test. Precisely (Appendix A4): deform the constraint system through a family of perturbations; a zero is **structural** if it persists under every small deformation (its defining equations remain solvable — transversality), **tuned** if it exists only on a measure-zero slice. Define rigidity ρ as the size of the largest deformation the zero survives.

> **Selection Conjecture ○: realized physics sits at the maximal-rigidity admissible zeros.**

The two gates interlock on a single worked example. The Standard Model's hypercharges satisfy anomaly cancellation by what looks like delicate arithmetic — a tuned zero, ρ ≈ 0. Embed everything in the unified group SO(10), and the *same* cancellation happens identically, for structural reasons, with one matter family filling exactly one spinor representation — a structural zero, ρ > 0 ★. Same fact, two lenses — and Gate 2 says nature is in the structural tier. That single sentence is doing enormous predictive work, as Part V shows.

---

# Part IV — Incompleteness for physics

This is the conjecture's deepest consequence, and the one that reframes what "a final theory" could even mean.

**Gödel** split mathematics into the provable and the undecidable — and the split itself was the theorem. The conjecture makes the same split for physics:

> **The two-class theorem ○: every dimensionless constant of nature is either *derivable exactly from structure* or *forever underivable*. There is no third class of "almost derivable" constants.**

Class 1 is discrete, representation-theoretic data: charge ratios, anomaly integers, sin²θ_W = 3/8, the dimension of spacetime. Class 2 is everything continuous that remains: the Yukawa couplings (particle mass ratios), the mixing angles. The claim is not that class 2 is *hard*. The claim is that it is **noise** — and provably beyond reach.

Three legs hold this up:

**Leg 1 — independence by models ◐.** In logic, you prove a statement undecidable by exhibiting two models that satisfy all the axioms but disagree on the statement. Physics already owns this artifact: the **string landscape** — vast numbers of vacua, all satisfying the consistency constraints, with *different* values for the class-2 constants. The community reads the landscape as an embarrassment ("the theory predicts nothing"). Read as a logician would: it is an **independence proof**. The constants vary across models of the axioms; therefore the axioms do not decide them. The field's biggest humiliation, inverted into Exhibit A.

**Leg 2 — the compression bound ◐.** Kolmogorov complexity measures a thing by its shortest description. Reality's full description is a **two-part code**: a short *program* (the laws — the constraint structure) plus *data* the program cannot compress (the class-2 constants). And Chaitin's theorem ★ — a system of finite complexity cannot certify randomness beyond its own complexity — explains the sociology: the mass-formula and flavor-symmetry industries can never terminate, because "this constant is noise, stop looking" is exactly the statement that can't be proven from inside. The failures are predictable; the closure of the case is not.

**Leg 3 — discreteness, delivered by the machinery ★→◐.** Legs 1 and 2 quietly assume that constraint-derivable data is discrete. Section 6 *proved* the relevant version: admissible labels are dominant weights — a lattice. What structure can determine, it determines exactly; everything else falls in the continuum between lattice points, unreachable.

**The slogan, formally backed:** *the laws are the compression; the constants are the incompressible residue.*

One asymmetry makes physics luckier than mathematics: Gödel's undecidable statements stay unsettled forever, but underivable constants are still **measurable**. Experiment is the oracle that proof cannot be. The constants are undecidable — not unknowable.

---

# Part V — Predictions

## 8. The recipe

```
INPUT : a class of candidate rulebooks (substrate S, constraint set C)
1. Form the violation vector V and the constraint bracket.
2. GATE 1 — admissibility: closure · anomaly-freedom · unitarity · non-degeneracy.
3. Read GEOMETRY off the zero set: dimension, signature, metric.
4. Read FORCES off the bracket closure: gauge group, matter representations.
5. GATE 2 — rank survivors by rigidity; structural beats tuned.
6. Read RELATIONS: one violation vector, many projections ⇒ forced
   relations among couplings (sin²θ_W = 3/8 lives here).
7. PI CHECK at every step: any answer that changes under an admissible
   re-scoring is an artifact — recompute at the violation level.
OUTPUT: dimension · forces · matter · coupling relations · ranked
        candidates — each with a dated kill condition.
```

## 9. The bets

A prediction earns a row only if a credible mainstream program bets the other way. Dated, numbered versions with grade-by dates live in the **[prediction register](miller-prediction-register.md)** — eleven bets, scoring rules, and a pre-committed suicide clause: **if the five decade-gradeable rows go 0-for-5 by 2035, the selection principle is declared wrong, in writing.**

| Prediction | Why the framework forces it | What kills it | Who bets the other way |
|---|---|---|---|
| **Dark energy is dynamical, relaxing toward zero** | a frozen Λ = 10⁻¹²² is the ultimate tuned magnitude; Λ = 0 is the structural equation | DESI yr-5 + Euclid reconverge on a perfect constant | ΛCDM orthodoxy (DESI 2024–25 already leans our way, 3–4σ) |
| **No primordial B-modes** (r ≪ 10⁻³) | the initial state must be structural — an equation (Weyl ≡ 0), not a tuned patch | CMB-S4 / LiteBIRD detect tensor modes | high-scale inflation |
| **Spatial curvature exactly zero** | k = 0 is an equation; 10⁻⁵ is a residue | any confirmed Ω_k ≠ 0 | eternal-inflation cosmology (wants slight openness) |
| **Equivalence principle exact; constants never drift; no fifth force** | rigid geometry has no leftover dials (no moduli) | any confirmed EP violation or drifting constant | string phenomenology (expects violations at 10⁻¹³–10⁻¹⁸) |
| **Quantum mechanics is a rigid island — collapse models die** | every known deformation of QM breaks a consistency rule; there is no neighbor to find | a confirmed Born-rule or linearity deviation | the objective-collapse program (GRW/CSL, under test now) |
| **SO(10)-type unification; right-handed neutrino structural** | the filter + rigidity both single it out: anomaly-free by group structure, one family per 16-spinor | the true group is fundamentally a tuned product group | SM-forever conservatism |
| **Neutrinos are Majorana ⇒ neutrinoless double-beta decay exists** | gauged B−L + seesaw is the structural chain | neutrinos established Dirac | half the neutrino model space |
| **Σm_ν at the minimal floor (~0.06 eV), normal ordering** | two-class theorem forbids extra flavor structure; seesaw at the unification scale | inverted ordering, or a sum well above the floor | degenerate/inverted scenarios |
| **Couplings unify; sin²θ_W = 3/8 at the unification scale** | three couplings are projections of one number | precision running excludes any admissible meeting | non-unified model space |
| **The Koide mass formula breaks; every flavor-symmetry program fails** | class-2 constants are incompressible noise — patterns in them are coincidences | a structural derivation of the formula that also postdicts quark masses | the mass-formula lineage; A₄/modular flavor industry (already lost once: θ₁₃ ≠ 0, 2012) |
| **No naturalness partners; Higgs-lifetime estimates never converge** | objective magnitudes aren't physical; rates exponential in them aren't computable | partners found where fine-tuning demanded them | the naturalness program (LHC nulls = 15 years of our evidence) |
| **Effective dimension runs 4 → 2 near the Planck scale** | with infrared constraints decoupled, the rigid zero of the remainder is two-dimensional | a consistent UV completion with spectral dimension ≠ 2 | (weakest row: quantum-gravity programs *find* this numerically; here it is derived) |

---

# Part VI — Honesty

## 10. What this framework is not

- **Not a theory of everything.** It is a **theory of admissible theories** — a sieve over rulebooks, plus a ranking. A sieve is not an oracle.
- **Not yet able to say why these rules.** The substrate and constraint class are inputs. Why *this* kind of rulebook-space exists is the open frontier, deliberately walled off so the predictions in Part V stand without it.
- **Not entitled to its boldest claims.** The machinery (Parts III) is ★. The inversion — consistency-filtering *as the generative law* — is ○ and on trial in the register.

## 11. Open problems, ranked by sharpness

1. **The deformation family.** Rigidity ρ depends on which deformations of a rulebook you allow. The canonical cone fixes part of this (the algebra dictates its own geometry), but the family itself still traces back to the substrate problem. Sharpest unsolved problem in the framework.
2. **The substrate problem.** Why this theory-space? Every answer currently flirts with either anthropics or regress. Quarantined.
3. **Counting ambiguity.** Dimension predictions depend on what counts as an independent constraint; without a canonical substrate this is partly reverse-engineerable.
4. **Basin invariance.** The tiebreak in Gate 2 (size of attraction basins) needs a proof that it is itself PI-invariant.
5. **The compression theorem.** Turn Leg 2 of Part IV into a real theorem: a precise model of "derivation from a constraint set of complexity K," then the bound. The most tractable item on this list, and the one a mathematician could start tomorrow.

---

# Appendix A — proofs and precise definitions

Setting: S a smooth finite-dimensional manifold; each vᵢ : S → ℝ≥0 smooth; V = (v₁…vₙ); M = V⁻¹(0) nonempty. Admissible objective: f = g∘V with g smooth and strictly monotone (v ≥ w, v ≠ w ⇒ g(v) > g(w)).

**Theorem A1 (shared zero set ★).** Every admissible f attains its global minimum exactly on M.
*Proof.* For x ∈ M, f(x) = g(0). For any y, V(y) ≥ 0, so monotonicity gives g(V(y)) ≥ g(0), equality iff V(y) = 0. ∎

**Theorem A2 (objective-invariant descent ★).** Let A(x) = {i : vᵢ(x) > 0}. (i) Any direction d with ⟨∇vᵢ(x), d⟩ < 0 for all i ∈ A(x) strictly descends every admissible f. (ii) Every admissible gradient is a nonnegative combination of active violation gradients: ∇f = Σ (∂g/∂vᵢ) ∇vᵢ.
*Proof.* Chain rule; monotonicity makes every weight nonnegative, strictly positive on active coordinates. ∎

**Corollary A3 (PI ★).** Any statement invariant under the full admissible family is a function of the violation data alone; the reachable minima form exactly the Pareto frontier of V.

**Definition A4 (rigidity = transversality).** Deform the constraint system through a normed family V_δ, V₀ = V. A zero x* is **structural** iff zeros persist for all small δ — guaranteed when the linearization DV(x*) is surjective (the zero is transversal); **tuned** iff zeros exist only on a measure-zero slice of deformation space. Rigidity: ρ(x*) = sup{ r : every ‖δ‖ < r admits a continuous zero branch x(δ) }.

**Translation:** "anomaly-free by group structure" (the SO(10) spinor — the obstruction vanishes identically over the family) = transversal, ρ > 0. "Anomaly-free by arithmetic" (hand-set hypercharges — the zero sits at one point of a parameter line) = non-transversal, ρ = 0. The GUT ranking is a theorem-shaped claim: fix the family, check transversality, read the tier.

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
  (dimension, signature, metric)    (gauge group, matter reps)
            │                                   │
            └──────────────┬────────────────────┘
                GATE 1 — ADMISSIBILITY
        closure · anomaly · unitarity · non-degeneracy
                           │
                GATE 2 — RIGIDITY
        structural zeros ≻ tuned zeros (earthquake test)
                           │
        PI — only score-swap-invariant claims are physical
                           │
        ┌──────────────────┼──────────────────────┐
   class-1 constants   class-2 constants     dated predictions
   (derivable: 3/8,    (incompressible       (register: dark energy,
   charges, dimension)  noise: Yukawas,       B-modes, 0νββ, Σm_ν …)
                        mixing angles)
```

---

*Russell Miller · rmiller@zavient.com · pre-registered 2026-06-09/10 · the register is the accountability surface: predictions logged before data, graded as experiments report, never edited retroactively.*
