import test from "node:test";
import assert from "node:assert/strict";
import { parseFormula } from "../src/js/chemistry/formula-parser.js";

test("parses nested parentheses", () => {
  const result = parseFormula("Ca(OH)2");
  assert.equal(result.atoms.Ca, 1);
  assert.equal(result.atoms.O, 2);
  assert.equal(result.atoms.H, 2);
  assert.ok(Math.abs(result.mass - 74.092) < 1e-9);
});

test("parses hydrate notation", () => {
  const result = parseFormula("CuSO4·5H2O");
  assert.ok(result.atoms.Cu === 1);
  assert.ok(result.atoms.H === 10);
  assert.ok(result.atoms.O === 9);
  assert.ok(result.mass > 249 && result.mass < 250);
});

test("rejects unsupported elements", () => {
  assert.throws(() => parseFormula("Xx2"), /belum ada/i);
});
