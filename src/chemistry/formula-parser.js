import { atomicMasses } from "./atomic-masses.js";

export function parseFormula(input) {
  const formula = String(input ?? "").replace(/\s/g, "").replace(/•/g, "·");
  if (!formula) throw new Error("Masukkan rumus kimia terlebih dahulu.");
  if (formula.length > 256) throw new Error("Rumus terlalu panjang untuk diproses.");
  if (!/^[A-Za-z0-9()[\]·.]+$/.test(formula)) throw new Error("Rumus mengandung karakter yang tidak didukung.");

  const total = {};
  const merge = (target, source, multiplier = 1) => {
    for (const [symbol, count] of Object.entries(source)) {
      const combined = (target[symbol] ?? 0) + count * multiplier;
      if (!Number.isSafeInteger(combined)) throw new Error("Jumlah atom terlalu besar untuk dihitung dengan aman.");
      target[symbol] = combined;
    }
  };

  for (const segment of formula.split(/[·.]/)) {
    if (!segment) throw new Error("Notasi hidrat tidak lengkap.");
    let pos = 0;
    let leading = "";
    while (/^\d$/.test(segment[pos] ?? "")) leading += segment[pos++];
    const segmentMultiplier = leading ? Number(leading) : 1;
    if (!Number.isSafeInteger(segmentMultiplier) || segmentMultiplier <= 0) {
      throw new Error("Koefisien hidrat harus berupa bilangan bulat positif.");
    }

    const readGroup = (closing = null, depth = 0) => {
      if (depth > 32) throw new Error("Notasi kelompok bersarang terlalu dalam.");
      const out = {};
      while (pos < segment.length) {
        const char = segment[pos];
        if (char === ")" || char === "]") {
          if (char !== closing) throw new Error("Kurung tutup tidak memiliki pasangan yang sesuai.");
          if (!Object.keys(out).length) throw new Error("Kelompok rumus tidak boleh kosong.");
          pos++;
          return out;
        }
        if (char === "(" || char === "[") {
          pos++;
          const inner = readGroup(char === "(" ? ")" : "]", depth + 1);
          let digits = "";
          while (/^\d$/.test(segment[pos] ?? "")) digits += segment[pos++];
          const multiplier = digits ? Number(digits) : 1;
          if (!Number.isSafeInteger(multiplier) || multiplier <= 0) {
            throw new Error("Jumlah kelompok harus berupa bilangan bulat positif.");
          }
          merge(out, inner, multiplier);
          continue;
        }
        if (/^[A-Z]$/.test(char)) {
          let symbol = char;
          pos++;
          if (/^[a-z]$/.test(segment[pos] ?? "")) symbol += segment[pos++];
          if (!(symbol in atomicMasses)) throw new Error(`Unsur ${symbol} belum ada dalam tabel massa atom.`);
          let digits = "";
          while (/^\d$/.test(segment[pos] ?? "")) digits += segment[pos++];
          const count = digits ? Number(digits) : 1;
          if (!Number.isSafeInteger(count) || count <= 0) throw new Error("Jumlah atom harus berupa bilangan bulat positif.");
          merge(out, { [symbol]: count });
          continue;
        }
        throw new Error(`Rumus tidak dapat dibaca di sekitar '${char}'.`);
      }
      if (closing) throw new Error("Kurung buka belum ditutup.");
      return out;
    };

    merge(total, readGroup(), segmentMultiplier);
  }

  const mass = Object.entries(total).reduce((sum, [symbol, count]) => sum + atomicMasses[symbol] * count, 0);
  if (!Number.isFinite(mass) || mass <= 0) throw new Error("Massa molar tidak dapat dihitung.");
  return { atoms: total, mass, formula };
}
