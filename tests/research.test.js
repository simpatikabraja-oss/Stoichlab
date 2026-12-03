import test from "node:test";
import assert from "node:assert/strict";
import { parameterSweep, studyToCsv } from "../src/chemistry/research.js";

test("parameter sweep includes an exact maximum when the interval does not divide the range", () => {
  const data = parameterSweep({ moles: 0.1, initialVolume: 100, minimum: 0, maximum: 100, step: 30 });
  assert.deepEqual(data.map(row => row.added), [0, 30, 60, 90, 100]);
  assert.equal(data.at(-1).totalVolume, 200);
  assert.equal(data.at(-1).concentration, 0.5);
});

test("parameter sweep enforces point limits and rejects non-finite results", () => {
  assert.throws(() => parameterSweep({ moles: 1, initialVolume: 1, minimum: 0, maximum: 1000, step: 1 }), /501/);
  assert.throws(() => parameterSweep({ moles: Number.MAX_VALUE, initialVolume: 1, minimum: 0, maximum: 0, step: 1 }), /rentang numerik/i);
});

test("CSV exports study metadata and all rows while neutralizing formula-like text", () => {
  const csv = studyToCsv({
    title: "=1+1",
    hypothesis: 'A "quoted", reproducible study',
    model: "dilution-concentration-v1",
    modelVersion: "1.0",
    independentVariable: "addedSolventMl",
    dependentVariable: "concentrationMolL",
    assumptions: ["No reaction"],
    parameters: { soluteAmountMol: 0.1, initialSolutionVolumeMl: 100, samplingIntervalMl: 20 },
    data: [
      { added: 0, totalVolume: 100, concentration: 1 },
      { added: 20, totalVolume: 120, concentration: 0.833333 }
    ]
  });
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /"study_title","'=1\+1"/);
  assert.match(csv, /"hypothesis","A ""quoted"", reproducible study"/);
  assert.match(csv, /"classification","computational prediction, not experimental measurement"/);
  assert.match(csv, /added solvent volume \(mL\)/);
  assert.match(csv, /\r\n20,120,0\.833333/);
});
