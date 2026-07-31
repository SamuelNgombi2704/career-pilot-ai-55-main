// @react-pdf's current layout engine uses the new Math.sumPrecise API.
// Provide a compatibility implementation for browsers that do not expose it yet.
const mathWithSumPrecise = Math as Math & {
  sumPrecise?: (values: Iterable<number>) => number;
};

if (!mathWithSumPrecise.sumPrecise) {
  mathWithSumPrecise.sumPrecise = (values) => {
    let sum = 0;
    let compensation = 0;
    for (const value of values) {
      const adjusted = value - compensation;
      const next = sum + adjusted;
      compensation = next - sum - adjusted;
      sum = next;
    }
    return sum;
  };
}
