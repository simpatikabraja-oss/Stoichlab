import test from "node:test";
import assert from "node:assert/strict";
import { parseFormula } from "../src/chemistry/formula-parser.js";
import { molecularMass } from "../src/chemistry/molecular-mass.js";

test("parses nested parentheses", () => {
  const result = parseFormula("Ca(OH)2");
  assert.equal(result.atoms.Ca, 1);
  assert.equal(result.atoms.O, 2);
  assert.equal(result.atoms.H, 2);
  assert.ok(Math.abs(result.mass - 74.092) < 1e-9);
});

test("parses square-bracket groups nested with parentheses", () => {
  const result = parseFormula("K4[Fe(CN)6]");
  assert.deepEqual(result.atoms, { K: 4, Fe: 1, C: 6, N: 6 });
});

test("parses hydrate notation", () => {
  const result = parseFormula("CuSO4·5H2O");
  assert.ok(result.atoms.Cu === 1);
  assert.ok(result.atoms.H === 10);
  assert.ok(result.atoms.O === 9);
  assert.ok(result.mass > 249 && result.mass < 250);
});

test("rejects empty and mismatched groups", () => {
  assert.throws(() => parseFormula("Ca()"), /kosong/i);
  assert.throws(() => parseFormula("K4[Fe(CN)6)"), /sesuai/i);
});

test("rejects unsupported elements", () => {
  assert.throws(() => parseFormula("Xx2"), /belum ada/i);
});

test("molecular mass result includes a value, unit, and parsed formula", () => {
  const result = molecularMass("H2O");
  assert.equal(result.unit, "g/mol");
  assert.deepEqual(result.parsed.atoms, { H: 2, O: 1 });
  assert.ok(Math.abs(result.value - 18.015) < 1e-12);
});
