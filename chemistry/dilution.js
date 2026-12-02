export function dilutionFinalConcentration(initialConcentration, initialVolumeMl, finalVolumeMl) {
  if (initialConcentration <= 0 || initialVolumeMl <= 0 || finalVolumeMl <= 0) {
    throw new Error("Konsentrasi dan volume harus bernilai positif.");
  }
  if (finalVolumeMl < initialVolumeMl) throw new Error("Volume akhir tidak boleh lebih kecil dari volume awal.");
  return initialConcentration * initialVolumeMl / finalVolumeMl;
}

export function dilutionState(initialConcentration, initialVolumeMl, solventAddedMl) {
  if (initialConcentration <= 0 || initialVolumeMl <= 0 || solventAddedMl < 0) {
    throw new Error("Parameter simulasi tidak valid.");
  }
  const finalVolume = initialVolumeMl + solventAddedMl;
  const soluteMoles = initialConcentration * initialVolumeMl / 1000;
  return {
    finalVolume,
    soluteMoles,
    finalConcentration: soluteMoles / (finalVolume / 1000)
  };
}
