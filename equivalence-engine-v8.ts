/* ============================================================================
   EQUIVALENCE ENGINE v8 — OEIS AS THE HONEST NULL MODEL FOR SEQUENCE CONFIDENCE
   ----------------------------------------------------------------------------
   v3's valueBits charged log2(|v|) bits per agreed term against a UNIFORM-DIGITS
   null ("how unlikely is matching this number by chance"). That null is wrong in
   a known direction: mathematically interesting sequences CLUSTER. Hundreds of
   named sequences begin 1,2,4,8,16 — meeting one is not a miracle. The right
   null for "two named mathematical objects agree on a prefix by accident" is
   the empirical census of named sequences: OEIS.
       oeisBits(prefix) = log2( totalSequences / matchCount(prefix) )
   DATA SOURCE (flagged per protocol): oeis.org search API, fetched 2026-06-11
   via `https://oeis.org/search?q=<terms>&fmt=text` ("Showing 1-10 of N" line).
   Semantics: N counts sequences containing the run ANYWHERE (subsequence match),
   not strict prefix — so N is an upper bound on prefix matches and oeisBits is
   a LOWER bound on surprise. The bias direction is conservative: we UNDER-claim
   evidence. Total DB size from the front page the same day: 396,480 sequences.
   These are point-in-time numbers; the DB grows ~daily.
   WHAT THIS FILE DOES: recompute the v3 calibration cases under both nulls,
   side by side, and report where the verdicts CHANGE. No clustering engine here
   — this is the confidence module's null-model upgrade, kept standalone so the
   numbers never live only in chat.
   Run: node equivalence-engine-v8.ts
   ============================================================================ */

type PrefixCensusRow = {
  caseLabel: string;       // which calibration story this prefix belongs to
  agreedTerms: number[];   // the terms two objects agreed on
  oeisMatchCount: number;  // sequences containing this run (oeis.org, 2026-06-11)
  storyNote: string;
};
const OEIS_TOTAL_SEQUENCES = 396480; // oeis.org front page, 2026-06-11

const PREFIX_CENSUS: PrefixCensusRow[] = [
  { caseLabel: 'Catalan family glue',   agreedTerms: [1, 2, 5, 14, 42],     oeisMatchCount: 102,
    storyNote: 'the 5-term run shared by the G1 Catalan species' },
  { caseLabel: 'Bell decoy overlap',    agreedTerms: [1, 1, 2, 5, 15],      oeisMatchCount: 278,
    storyNote: 'Bell numbers — agreed with Catalan on 4 terms then diverged (15 vs 14)' },
  { caseLabel: 'Powers-of-2 run',       agreedTerms: [1, 2, 4, 8, 16],      oeisMatchCount: 984,
    storyNote: 'the Moser trap bait: the 5-term run Moser shares with 2^n' },
  { caseLabel: 'Moser distinctive run', agreedTerms: [1, 2, 4, 8, 16, 31],  oeisMatchCount: 72,
    storyNote: 'circle-regions once the 31 shows up — the trap DIES here' },
  { caseLabel: 'Powers-of-2, 6 terms',  agreedTerms: [1, 2, 4, 8, 16, 32],  oeisMatchCount: 416,
    storyNote: 'pure doubling, 6 terms — still hundreds of wearers' },
  { caseLabel: 'Fibonacci run',         agreedTerms: [1, 2, 3, 5, 8, 13],   oeisMatchCount: 252,
    storyNote: 'the G4 family glue (tiling/composition indexing)' },
  { caseLabel: 'Lucas run',             agreedTerms: [2, 1, 3, 4, 7, 11],   oeisMatchCount: 11,
    storyNote: 'same dynamics as Fibonacci, different seed — visually modest numbers' },
];

/* v3's uniform-digits null, verbatim model: each agreed term of magnitude v is
   worth log2(max(2,|v|)) bits. Kept byte-compatible with v3 so the comparison
   is against what we actually shipped, not a strawman. */
function uniformNullBits(agreedTerms: number[]): number {
  return agreedTerms.reduce((bitSum, term) => bitSum + Math.log2(Math.max(2, Math.abs(term))), 0);
}
function oeisNullBits(matchCount: number): number {
  return Math.log2(OEIS_TOTAL_SEQUENCES / matchCount);
}

function main(): void {
  console.log('EQUIVALENCE ENGINE v8 — null-model upgrade: uniform digits vs OEIS census, ' + new Date().toISOString());
  console.log(`census: ${OEIS_TOTAL_SEQUENCES.toLocaleString()} named sequences (oeis.org, fetched 2026-06-11)\n`);
  console.log('case                      naiveBits  oeisBits   naive says            census says');
  console.log('-'.repeat(96));
  const comparisonRows = PREFIX_CENSUS.map(censusRow => {
    const naiveBits = uniformNullBits(censusRow.agreedTerms);
    const censusBits = oeisNullBits(censusRow.oeisMatchCount);
    return { ...censusRow, naiveBits, censusBits };
  });
  for (const comparisonRow of comparisonRows) {
    const naiveBand = comparisonRow.naiveBits >= 12 ? 'looks STRONG' : comparisonRow.naiveBits >= 8 ? 'looks moderate' : 'looks weak';
    const censusBand = comparisonRow.censusBits >= 12 ? 'STRONG (rare run)' : comparisonRow.censusBits >= 8 ? 'moderate' : 'WEAK (common run)';
    console.log(
      comparisonRow.caseLabel.padEnd(26) +
      comparisonRow.naiveBits.toFixed(1).padStart(8) +
      comparisonRow.censusBits.toFixed(1).padStart(10) + '   ' +
      naiveBand.padEnd(22) + censusBand);
  }

  // ---- the two findings that change engine behavior ------------------------
  const powersRun  = comparisonRows.find(comparisonRow => comparisonRow.caseLabel === 'Powers-of-2 run')!;
  const lucasRun   = comparisonRows.find(comparisonRow => comparisonRow.caseLabel === 'Lucas run')!;
  const moserRun   = comparisonRows.find(comparisonRow => comparisonRow.caseLabel === 'Moser distinctive run')!;

  console.log('\nFINDING 1 — the inversion the naive null cannot see:');
  console.log(`  naive null ranks powers-of-2 (${powersRun.naiveBits.toFixed(1)} bits) ~= Lucas (${lucasRun.naiveBits.toFixed(1)} bits): "equally surprising"`);
  const oddsGap = Math.pow(2, lucasRun.censusBits - powersRun.censusBits);
  console.log(`  census ranks them ${powersRun.censusBits.toFixed(1)} vs ${lucasRun.censusBits.toFixed(1)} bits — a x${oddsGap.toFixed(0)} odds gap.`);
  console.log('  Big numbers are NOT what makes a match surprising; being a RARE PATTERN is.');
  console.log(`  (${powersRun.oeisMatchCount} named sequences wear 1,2,4,8,16; only ${lucasRun.oeisMatchCount} wear ${lucasRun.agreedTerms.join(',')}.)`);

  console.log('\nFINDING 2 — the Moser trap, quantified at last:');
  console.log(`  v3 said (honestly, qualitatively): with 5 terms the trap and a real family are indistinguishable.`);
  console.log(`  The census now puts numbers on it: agreeing on 1,2,4,8,16 is worth only ${powersRun.censusBits.toFixed(1)} bits`);
  console.log(`  (~1 in ${(OEIS_TOTAL_SEQUENCES / powersRun.oeisMatchCount).toFixed(0)} named sequences shares it) — the engine should treat that run as`);
  console.log(`  NEAR-NOISE, while the 31 at term six jumps to ${moserRun.censusBits.toFixed(1)} bits. The trap's bait was always cheap;`);
  console.log('  now the engine can PRICE the bait instead of merely surviving it.');

  // sanity guards: the census must preserve the orderings the math demands
  if (oeisNullBits(powersRun.oeisMatchCount) >= oeisNullBits(moserRun.oeisMatchCount))
    throw new Error('census violates: adding the distinctive 31 must INCREASE surprise');
  if (lucasRun.censusBits <= powersRun.censusBits)
    throw new Error('census violates: an 11-wearer run must beat a 984-wearer run');
  console.log('\nsanity guards passed: surprise grows with distinctiveness, shrinks with popularity');

  console.log('\nHONESTY FLAGS: counts are subsequence matches (upper bound) so bits are a LOWER');
  console.log('bound on surprise — conservative direction. Census is point-in-time (2026-06-11).');
  console.log('The OEIS population ("sequences humans bothered to name") is the RIGHT null for');
  console.log('"two named objects collide by accident" — but it is one census, not ground truth.');
  console.log('Wire-in: sequence-domain probes should use oeisBits when a census row exists,');
  console.log('falling back to uniformNullBits (and SAYING so) offline.');
}

main();
