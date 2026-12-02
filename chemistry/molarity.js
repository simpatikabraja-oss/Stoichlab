export function positiveNumber(value, label, allowZero = false) {
  const number = Number(value);
  if (!Number.isFinite(number) || (allowZero ? number < 0 : number <= 0)) {
    throw new Error(`${label} ${allowZero ? "tidak boleh negatif" : "harus lebih besar dari nol"}.`);
  }
  return number;
}

export function molarityFromMoles(moles, volumeMl) {
  return positiveNumber(moles, "Jumlah mol") / (positiveNumber(volumeMl, "Volume", false) / 1000);
}

export function molesFromMass(massG, molarMass) {
  return positiveNumber(massG, "Massa") / positiveNumber(molarMass, "Massa molar");
}
