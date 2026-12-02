import test from "node:test";
import assert from "node:assert/strict";
import { molarityFromMoles, molesFromMass } from "../src/js/chemistry/molarity.js";
import { dilutionFinalConcentration, dilutionState } from "../src/js/chemistry/dilution.js";
import { limitingReagent } from "../src/js/chemistry/stoichiometry.js";

test("moles from mass", () => {
  assert.ok(Math.abs(molesFromMass(10, 58.44) - 0.1711156742) < 1e-8);
});

test("molarity converts mL to liters", () => {
  assert.equal(molarityFromMoles(0.5, 250), 2);
});

test("dilution relationship", () => {
  assert.equal(dilutionFinalConcentration(2, 50, 200), 0.5);
});

test("dilution conserves solute moles", () => {
  const result = dilutionState(1, 100, 100);
  assert.ok(Math.abs(result.finalVolume - 200) < 1e-12);
  assert.ok(Math.abs(result.soluteMoles - 0.1) < 1e-12);
  assert.ok(Math.abs(result.finalConcentration - 0.5) < 1e-12);
});

test("limiting reagent identifies reactant A", () => {
  const result = limitingReagent({ amountA: 3, coefficientA: 2, amountB: 2, coefficientB: 1, coefficientProduct: 2 });
  assert.equal(result.limiting, "A");
  assert.equal(result.productMoles, 3);
});
