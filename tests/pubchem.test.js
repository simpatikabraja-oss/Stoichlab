import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { clearPubChemCache, getCompoundByCid, searchPubChem } from "../src/services/pubchem.js";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearPubChemCache();
});

test("search returns multiple PubChem records and caches their properties", async () => {
  const calls = [];
  globalThis.fetch = async url => {
    calls.push(String(url));
    if (String(url).includes("/name/")) {
      return Response.json({ IdentifierList: { CID: [2244, 2519] } });
    }
    return Response.json({
      PropertyTable: {
        Properties: [
          { CID: 2244, MolecularFormula: "C9H8O4", MolecularWeight: "180.16" },
          { CID: 2519, MolecularFormula: "C8H10N4O2", MolecularWeight: "194.19" }
        ]
      }
    });
  };

  const results = await searchPubChem("aspirin");
  assert.deepEqual(results.map(record => record.CID), [2244, 2519]);
  assert.equal(calls.length, 2);
  assert.match(calls[0], /name\/aspirin\/cids\/JSON/);
  assert.match(calls[1], /cid\/2244,2519\/property\//);

  const cached = await getCompoundByCid(2244);
  assert.equal(cached.MolecularFormula, "C9H8O4");
  assert.equal(calls.length, 2);
});

test("numeric search resolves a single CID without name lookup", async () => {
  const calls = [];
  globalThis.fetch = async url => {
    calls.push(String(url));
    return Response.json({
      PropertyTable: { Properties: [{ CID: 962, MolecularFormula: "H2O" }] }
    });
  };

  const [record] = await searchPubChem("962");
  assert.equal(record.CID, 962);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /cid\/962\/property\//);
});

test("search rejects empty, overlong, and unmatched terms clearly", async () => {
  globalThis.fetch = async () => Response.json({ IdentifierList: { CID: [] } });
  await assert.rejects(searchPubChem("  "), /Masukkan nama/i);
  await assert.rejects(searchPubChem("x".repeat(121)), /maksimal 120/i);
  await assert.rejects(searchPubChem("not a real compound"), /Tidak ada senyawa/i);
});
