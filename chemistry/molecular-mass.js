import { parseFormula } from "./formula-parser.js";

export function molecularMass(formula) {
  const parsed = parseFormula(formula);
  return { value: parsed.mass, unit: "g/mol", parsed };
}
