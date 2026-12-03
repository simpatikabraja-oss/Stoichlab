export function parameterSweep({ moles, initialVolume, minimum, maximum, step }) {
  if ([moles, initialVolume, minimum, maximum, step].some(value => !Number.isFinite(value) || value < 0) || moles <= 0 || initialVolume <= 0 || step <= 0) {
    throw new Error("Parameter eksperimen tidak valid.");
  }
  if (maximum < minimum) throw new Error("Volume maksimum harus lebih besar atau sama dengan minimum.");
  const span = maximum - minimum;
  const ratio = span / step;
  const intervals = Math.floor(ratio + Number.EPSILON * Math.max(1, ratio) * 8);
  const lastRegularPoint = minimum + intervals * step;
  const tolerance = Math.max(Math.abs(maximum), Math.abs(lastRegularPoint), span, Number.MIN_VALUE) * Number.EPSILON * 8;
  const includesMaximum = maximum - lastRegularPoint > tolerance;
  const count = intervals + 1 + Number(includesMaximum);
  if (count > 501) throw new Error("Gunakan interval lebih besar; maksimum 501 titik data.");

  const addedVolumes = Array.from({ length: intervals + 1 }, (_, index) => minimum + index * step);
  if (includesMaximum) addedVolumes.push(maximum);
  return addedVolumes.map(added => {
    const totalVolume = initialVolume + added;
    const concentration = moles / (totalVolume / 1000);
    if (!Number.isFinite(totalVolume) || !Number.isFinite(concentration)) {
      throw new Error("Hasil parameter sweep berada di luar rentang numerik yang didukung.");
    }
    return { added, totalVolume, concentration };
  });
}

export function studyToCsv(study) {
  const csvCell = value => {
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    const text = String(value ?? "");
    const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safeText.replace(/"/g, '""')}"`;
  };
  const assumptions = Array.isArray(study.assumptions) ? study.assumptions : [];
  const parameters = study.parameters && typeof study.parameters === "object" ? study.parameters : {};
  const rows = [
    ["study_title", study.title],
    ["hypothesis", study.hypothesis],
    ["model", study.model || "dilution-concentration-v1"],
    ["model_version", study.modelVersion || "1.0"],
    ["equation", study.equation || "C2 = n / V2"],
    ["independent_variable", study.independentVariable === "addedSolventMl" ? "added solvent volume (mL)" : study.independentVariable || "added solvent volume (mL)"],
    ["dependent_variable", study.dependentVariable === "concentrationMolL" ? "concentration (mol/L)" : study.dependentVariable || "concentration (mol/L)"],
    ["created_at", study.createdAt || "not saved"],
    ["classification", "computational prediction, not experimental measurement"],
    ["assumptions", assumptions.join("; ")],
    ["solute_amount_mol", parameters.soluteAmountMol ?? ""],
    ["initial_solution_volume_mL", parameters.initialSolutionVolumeMl ?? ""],
    ["minimum_added_solvent_mL", parameters.minimumAddedSolventMl ?? ""],
    ["maximum_added_solvent_mL", parameters.maximumAddedSolventMl ?? ""],
    ["sampling_interval_mL", parameters.samplingIntervalMl ?? study.samplingInterval ?? ""],
    [],
    ["added_solvent_mL", "total_volume_mL", "concentration_mol_L"],
    ...(Array.isArray(study.data) ? study.data.map(row => [row.added, row.totalVolume, row.concentration]) : [])
  ];
  return "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
}
