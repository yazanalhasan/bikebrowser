/**
 * Feature flags: switches for work that is in the code but not yet in
 * front of a child.
 *
 * molecularBioBench
 *   The Act 1 molecular biology bench (extraction, chromatography,
 *   fingerprint matching, dose-response assay, equation balancing).
 *   Stays false until the bench's production art has been shown to the
 *   owner and picked.
 *
 * dirtySpringRequiresTestedFraction
 *   When true, the Dirty Spring at the lake takes only the tested
 *   creosote fraction made on the bench; raw leaves fail with a hint.
 *   It may only be true while the bench is on, or the puzzle could not
 *   be solved at all. `checkFeatureFlags` holds that rule and a unit
 *   test runs it on the shipped values.
 */
export const FEATURES = Object.freeze({
  molecularBioBench: false,
  dirtySpringRequiresTestedFraction: false,
});

/**
 * The rules between flags. Returns a list of problems; empty is good.
 */
export function checkFeatureFlags(flags = FEATURES) {
  const problems = [];
  if (flags.dirtySpringRequiresTestedFraction && !flags.molecularBioBench) {
    problems.push(
      'dirtySpringRequiresTestedFraction is on while molecularBioBench is off: '
      + 'the Dirty Spring would ask for an item nobody can make.',
    );
  }
  return problems;
}

/** Is a feature on? Unknown names are off. */
export function isFeatureOn(name, flags = FEATURES) {
  return flags[name] === true;
}
