const API_ROOT = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound";
const PROPERTY_FIELDS = [
  "MolecularFormula",
  "MolecularWeight",
  "IUPACName",
  "CanonicalSMILES",
  "IsomericSMILES",
  "InChIKey",
  "XLogP",
  "TPSA",
  "HBondDonorCount",
  "HBondAcceptorCount",
  "RotatableBondCount"
].join(",");
const REQUEST_TIMEOUT_MS = 10000;
const MAX_CANDIDATES = 8;
const compoundCache = new Map();

async function requestJson(url, signal) {
  if (signal?.aborted) throw signal.reason ?? new DOMException("Aborted", "AbortError");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const abortRequest = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", abortRequest, { once: true });

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`PubChem mengembalikan HTTP ${response.status}.`);
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted) {
      throw new Error("Permintaan ke PubChem melewati batas waktu 10 detik.");
    }
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat menghubungi PubChem. Periksa koneksi internet lalu coba lagi.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortRequest);
  }
}

function normalizeCid(value) {
  const cid = Number(value);
  if (!Number.isSafeInteger(cid) || cid <= 0) {
    throw new Error("PubChem mengembalikan CID yang tidak valid.");
  }
  return cid;
}

async function loadProperties(cids, signal) {
  const missing = [...new Set(cids.map(normalizeCid))].filter(cid => !compoundCache.has(cid));
  if (missing.length) {
    const payload = await requestJson(
      `${API_ROOT}/cid/${missing.join(",")}/property/${PROPERTY_FIELDS}/JSON`,
      signal
    );
    const records = payload?.PropertyTable?.Properties ?? [];
    for (const record of records) {
      const cid = normalizeCid(record.CID);
      compoundCache.set(cid, record);
    }
  }

  return cids
    .map(cid => compoundCache.get(normalizeCid(cid)))
    .filter(Boolean);
}

export async function searchPubChem(query, { signal, limit = MAX_CANDIDATES } = {}) {
  const term = String(query ?? "").trim();
  if (!term) throw new Error("Masukkan nama senyawa atau PubChem CID.");
  if (term.length > 120) throw new Error("Pencarian maksimal 120 karakter.");
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_CANDIDATES) {
    throw new RangeError(`Jumlah kandidat harus antara 1 dan ${MAX_CANDIDATES}.`);
  }

  let cids;
  if (/^\d+$/.test(term)) {
    cids = [normalizeCid(term)];
  } else {
    const payload = await requestJson(
      `${API_ROOT}/name/${encodeURIComponent(term)}/cids/JSON`,
      signal
    );
    cids = payload?.IdentifierList?.CID ?? [];
  }

  if (!cids.length) {
    throw new Error("Tidak ada senyawa yang cocok. Coba nama yang lebih spesifik.");
  }

  const records = await loadProperties(cids.slice(0, limit), signal);
  if (!records.length) throw new Error("PubChem tidak mengembalikan data sifat senyawa.");
  return records;
}

export async function getCompoundByCid(cid, options = {}) {
  const records = await loadProperties([cid], options.signal);
  if (!records.length) throw new Error(`PubChem tidak menemukan senyawa dengan CID ${cid}.`);
  return records[0];
}

export async function get3DStructure(cid, { signal } = {}) {
  const compoundId = normalizeCid(cid);
  if (signal?.aborted) throw signal.reason ?? new DOMException("Aborted", "AbortError");
  const url = `${API_ROOT}/cid/${compoundId}/record/SDF?record_type=3d`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const abortRequest = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", abortRequest, { once: true });

  try {
    const response = await fetch(url, {
      headers: { Accept: "chemical/x-mdl-sdfile" },
      signal: controller.signal
    });
    if (response.status === 404 || response.status === 501) return null;
    if (!response.ok) throw new Error(`PubChem mengembalikan HTTP ${response.status} saat mengambil struktur 3D.`);
    const sdf = await response.text();
    return sdf.trim() ? sdf : null;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted) {
      throw new Error("Pengambilan struktur 3D melewati batas waktu 10 detik.");
    }
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat menghubungi PubChem untuk mengambil struktur 3D.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortRequest);
  }
}

export function clearPubChemCache() {
  compoundCache.clear();
}

export function pubChemImageUrl(cid, size = 500) {
  return `${API_ROOT}/cid/${normalizeCid(cid)}/PNG?image_size=${size}x${size}`;
}

export function pubChemRecordUrl(cid) {
  return `https://pubchem.ncbi.nlm.nih.gov/compound/${normalizeCid(cid)}`;
}
