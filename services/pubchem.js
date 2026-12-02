export async function searchPubChem(query) {
  const name = encodeURIComponent(query.trim());
  const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${name}/property/MolecularFormula,MolecularWeight,IUPACName/JSON`;
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    if (response.status === 404) throw new Error("Tidak ada senyawa yang cocok. Coba nama yang lebih spesifik.");
    throw new Error(`PubChem mengembalikan HTTP ${response.status}.`);
  }
  const payload = await response.json();
  const record = payload?.PropertyTable?.Properties?.[0];
  if (!record) throw new Error("PubChem tidak mengembalikan data sifat senyawa.");
  return record;
}
