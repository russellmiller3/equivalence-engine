# Miller Prediction Register

**Pre-registered: 2026-06-09.** Source: *Miller's Conjecture v3 — Prediction Framework* (§11). Substrate commitment: theory-space. This page is the accountability ledger — predictions logged **before** the data, graded as experiments report, never edited retroactively. Amendments go in the changelog, not in the rows.

## Scoring rules

1. A row is graded only when the named experiment reports at the named sensitivity.
2. **WIN** = data matches the bet. **LOSS** = falsifier fires. **VOID** = experiment cancelled/inconclusive at stated sensitivity.
3. One-sided rows (marked †) can lose but never fully win — a null is a *point*, not a proof.
4. No new rows may be backdated. New predictions enter with their own registration date.
5. Standing rule from v3 §11: if the five decade-gradeable rows go 0-for-5, the rigidity selection principle is declared wrong.

## The register

| # | Bet (the number) | Verdict comes from | Grade by | Kill condition | Status |
|---|---|---|---|---|---|
| R1 | **No primordial B-modes**: r < 10⁻³ | LiteBIRD (σ_r ≈ 10⁻³, launch ~2032); CMB-S4 (σ_r ≈ 5×10⁻⁴) | **2035** | r detected ≥ 10⁻³ | OPEN |
| R2 | **Spatial curvature exactly zero**: no Ω_k detection † | DESI full survey + CMB-S4 cross (σ ≈ 10⁻³–10⁻⁴) | **2030** | any confirmed Ω_k ≠ 0 | OPEN |
| R3 | **Dark energy is dynamical**, relaxing toward Λ = 0; DESI's evolving-DE hint strengthens | DESI year-5 (~2027) + Euclid (~2030): w₀, wₐ ≠ (−1, 0) at ≥5σ | **2030** | data reconverges on w ≡ −1 | OPEN — 2026 status: 3–4σ in v3's favor |
| R4 | **Σm_ν at the minimal floor (~0.06 eV), normal ordering** | DESI+CMB neutrino-mass constraint (σ ≈ 0.02 eV); JUNO mass ordering (~3σ by 2032) | **2032** | inverted ordering, or Σm_ν ≫ 0.07 eV | OPEN — 2026 bound < 0.072 eV, consistent |
| R5 | **Equivalence principle exact; constants never drift** † | next-gen EP tests beyond MICROSCOPE's 10⁻¹⁵; clock α-drift bounds < 10⁻¹⁹/yr | rolling | any confirmed fifth force, EP violation, or varying constant | OPEN — all null to date |
| R6 | **Collapse models extinguished**: GRW/CSL space squeezed to zero, no deviation found † | levitated optomechanics, matter-wave interferometry, X-ray spontaneous-emission bounds | rolling → **2032** | confirmed Born-rule/linearity deviation | OPEN — CSL space already heavily eaten |
| R7 | **Neutrinoless double-beta decay exists** (Majorana ν) ‡ | LEGEND-1000, nEXO (cover inverted band by ~2035) | **2035+** | neutrinos established Dirac | OPEN |
| R8 | **Proton decay exists** (simple-group embedding) ‡ | Hyper-Kamiokande (sensitivity ~10³⁵ yr over its run) | **2040** | — (null only raises the scale; detection = major win) | OPEN |
| R9 | **Koide relation breaks**: no mass formula survives proper renormalization; no quark/neutrino extension works | theory-side audit; running-mass evaluations | **2030** (review) | a constraint-level derivation of Q = 2/3 that also postdicts quark masses | OPEN — running masses already drift off 2/3 |
| R10 | **Higgs-lifetime estimates never converge** (rates are objective-gauge) | the metastability literature itself: spread of published lifetimes vs 2026 | **2036** (review) | estimates stabilize input-robustly | OPEN |
| R11 | **Couplings unify**: g₃, g₂, g₁ are projections of one coupling; sin²θ_W = 3/8 at the unification scale ‡ | precision electroweak running + any new matter content | **2040** (rolling) | precision running excludes the three couplings meeting under any admissible field content | OPEN — registered 2026-06-10 |

† one-sided: can lose, never fully win. ‡ asymmetric: a null by the grade date does NOT kill (normal-hierarchy m_ββ may sit below reach; proton lifetime may exceed sensitivity); only the named kill condition counts as a loss.

## The five that decide (the 0-for-5 clause)

**R1 tensors · R2 curvature · R3 dark energy · R4 neutrinos · R5 equivalence principle.** All report by ~2035. R3 is the nearest and sharpest: mainstream ΛCDM on the other side, data already leaning, resolution ~2027–2030.

## Changelog

- **2026-06-09** — register created; R1–R10 logged. Framework status: 2 retro-dictions banked (LHC naturalness nulls, tribimaximal collapse 2012), 0 graded prospective rows.
- **2026-06-10** — R11 added (coupling unification / sin²θ_W = 3/8), sourced from the independently-derived engine-room branch (v3-Opus) at the v4 merge. Registered with its own date per rule 4; not backdated.
