import { atomicMasses } from "./atomic-masses.js";

export function parseFormula(input) {
  const formula = String(input ?? "").replace(/\s/g, "").replace(/•/g, "·");
  if (!formula) throw new Error("Masukkan rumus kimia terlebih dahulu.");
  if (!/^[A-Za-z0-9()·.]+$/.test(formula)) throw new Error("Rumus mengandung karakter yang tidak didukung.");

  const total = {};
  const merge = (target, source, multiplier = 1) => {
    for (const [symbol, count] of Object.entries(source)) {
      target[symbol] = (target[symbol] ?? 0) + count * multiplier;
    }
  };

  for (const segment of formula.split(/[·.]/)) {
    if (!segment) throw new Error("Notasi hidrat tidak lengkap.");
    let pos = 0;
    let leading = "";
    while (/^\d$/.test(segment[pos] ?? "")) leading += segment[pos++];
    const segmentMultiplier = leading ? Number(leading) : 1;

    const readGroup = (isParen = false) => {
      const out = {};
      while (pos < segment.length) {
        const char = segment[pos];
        if (char === ")") {
          if (!isParen) throw new Error("Kurung tutup tidak memiliki pasangan.");
          pos++;
          return out;
        }
        if (char === "(") {
          pos++;
          const inner = readGroup(true);
          let digits = "";
          while (/^\d$/.test(segment[pos] ?? "")) digits += segment[pos++];
          merge(out, inner, digits ? Number(digits) : 1);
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
          if (!Number.isInteger(count) || count <= 0) throw new Error("Jumlah atom harus berupa bilangan bulat positif.");
          out[symbol] = (out[symbol] ?? 0) + count;
          continue;
        }
        throw new Error(`Rumus tidak dapat dibaca di sekitar '${char}'.`);
      }
      if (isParen) throw new Error("Kurung buka belum ditutup.");
      return out;
    };

    merge(total, readGroup(), segmentMultiplier);
  }

  const mass = Object.entries(total).reduce((sum, [symbol, count]) => sum + atomicMasses[symbol] * count, 0);
  if (!Number.isFinite(mass) || mass <= 0) throw new Error("Massa molar tidak dapat dihitung.");
  return { atoms: total, mass, formula };
}
