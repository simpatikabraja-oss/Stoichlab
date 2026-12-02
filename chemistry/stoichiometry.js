export function limitingReagent({ amountA, coefficientA, amountB, coefficientB, coefficientProduct }) {
  if ([amountA, coefficientA, amountB, coefficientB, coefficientProduct].some(v => !Number.isFinite(Number(v)) || Number(v) <= 0)) {
    throw new Error("Semua jumlah dan koefisien harus bernilai positif.");
  }
  const extentA = amountA / coefficientA;
  const extentB = amountB / coefficientB;
  const extent = Math.min(extentA, extentB);
  return {
    extent,
    limiting: Math.abs(extentA - extentB) < 1e-12 ? "stoichiometric" : (extentA < extentB ? "A" : "B"),
    productMoles: coefficientProduct * extent,
    remainingA: Math.max(0, amountA - coefficientA * extent),
    remainingB: Math.max(0, amountB - coefficientB * extent)
  };
}
