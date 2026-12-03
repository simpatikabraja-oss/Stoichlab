import "./styles/global.css";
import { routes } from "./router.js";
import { readJson, writeJson, storageKeys } from "./storage.js";
import { atomicMasses } from "./chemistry/atomic-masses.js";
import { parseFormula } from "./chemistry/formula-parser.js";
import { molecularMass } from "./chemistry/molecular-mass.js";
import { molarityFromMoles, molesFromMass } from "./chemistry/molarity.js";
import { dilutionFinalConcentration, dilutionState } from "./chemistry/dilution.js";
import { limitingReagent } from "./chemistry/stoichiometry.js";
import { parameterSweep, studyToCsv } from "./chemistry/research.js";
import { get3DStructure, getCompoundByCid, pubChemImageUrl, pubChemRecordUrl, searchPubChem } from "./services/pubchem.js";
import { drawChart } from "./chart.js";

const state = {
  page: "overview",
  calc: "molarity",
  study: null,
  selectedCompound: null,
  candidates: [],
  searchController: null,
  searchSequence: 0,
  libraryQuery: ""
};
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const featuredCids = [2244, 2519, 5793, 681, 311];
const readArray = key => {
  const value = readJson(key, []);
  if (Array.isArray(value)) return value;
  console.error(`[StoichLab] Local data "${key}" is not a list.`);
  return [];
};

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const format = (value, digits = 5) => Number.isFinite(value)
  ? new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(value)
  : "—";

function toast(message, error = false) {
  const element = document.createElement("div");
  element.className = `toast${error ? " error" : ""}`;
  element.textContent = message;
  $("#toasts").append(element);
  setTimeout(() => element.remove(), 3200);
}

function heading(kicker, title, description, actions = "") {
  return `<div class="page-heading">
    <div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${description}</p></div>
    ${actions ? `<div class="actions">${actions}</div>` : ""}
  </div>`;
}

function overview() {
  return `<section class="editorial-intro">
      <div class="eyebrow">STOICHLAB / COMPUTATIONAL CHEMISTRY</div>
      <h1>Molecular science,<br><span>in context.</span></h1>
      <p>Explore real compound records, inspect their structures, and move from molecular identity to reproducible calculations.</p>
      <a class="text-link" href="#compound-workspace" data-go="explorer">Open molecular workspace <span aria-hidden="true">↗</span></a>
    </section>
    ${compoundWorkbench()}
    <section class="compound-rail-section" aria-labelledby="featured-heading">
      <div class="rail-heading">
        <div><div class="eyebrow">PUBCHEM RECORDS</div><h2 id="featured-heading">A few molecules to begin with</h2></div>
        <div class="rail-controls"><button class="icon-btn" type="button" data-rail="previous" aria-label="Scroll compounds left">←</button><button class="icon-btn" type="button" data-rail="next" aria-label="Scroll compounds right">→</button></div>
      </div>
      <div class="compound-rail" id="compoundRail" tabindex="0" aria-label="Featured PubChem compounds">
        ${featuredCids.map(cid => `<button class="compound-tile" type="button" data-featured-cid="${cid}" aria-label="Load PubChem compound CID ${cid}">
          <span class="tile-structure"><img src="${pubChemImageUrl(cid, 160)}" alt="" loading="lazy" decoding="async"></span>
          <span class="tile-name">Loading PubChem record…</span><span class="tile-meta">CID ${cid}</span>
        </button>`).join("")}
      </div>
    </section>
    <section class="process-story" aria-label="How the workspace connects">
      <div class="story-sticky"><div class="eyebrow">FROM STRUCTURE TO MODEL</div><h2>One question.<br>Several useful views.</h2><p>Move through a molecule's identity, quantitative properties, and transparent computational models without confusing prediction for measurement.</p></div>
      <div class="story-steps">
        <article><span>01</span><div><h3>Identify</h3><p>Search PubChem by compound name or CID and choose from the returned records.</p><button class="text-link" data-go="explorer">Explore compounds ↗</button></div></article>
        <article><span>02</span><div><h3>Calculate</h3><p>Inspect units, equations, steps, and the assumptions behind each result.</p><button class="text-link" data-go="calculators">Open calculators ↗</button></div></article>
        <article><span>03</span><div><h3>Simulate</h3><p>Change dilution parameters and inspect a computed response with an accessible data table.</p><button class="text-link" data-go="lab">Open virtual lab ↗</button></div></article>
        <article><span>04</span><div><h3>Document</h3><p>Save a reproducible parameter sweep locally and export its numerical dataset.</p><button class="text-link" data-go="research">Open Research Studio ↗</button></div></article>
      </div>
    </section>`;
}

function compoundWorkbench() {
  const record = state.selectedCompound;
  return `<section class="compound-workbench" id="compound-workspace" aria-label="Molecular workspace">
    <aside class="compound-search-panel">
      <div class="eyebrow">01 / IDENTIFY</div><h2>Find a compound</h2>
      <form id="compoundForm" class="compound-form">
        <div class="field"><label for="compoundQuery">Name or PubChem CID</label><input id="compoundQuery" type="search" placeholder="e.g. caffeine or 2519" maxlength="120" autocomplete="off" required></div>
        <button class="btn primary" id="compoundSubmit" type="submit">Search PubChem <span aria-hidden="true">↗</span></button>
      </form>
      <p class="source-note">Search terms are sent to the public PubChem PUG REST API. No account or API key is required.</p>
      <div class="candidate-list" id="compoundCandidates" aria-live="polite"></div>
    </aside>
    <section class="molecule-panel" aria-label="Selected molecular structure">
      <div class="panel-topline"><span class="eyebrow">02 / STRUCTURE</span><span class="source-tag" id="structureSource">${record ? "PUBCHEM" : "AWAITING RECORD"}</span></div>
      <div id="compoundStructure">${record ? structureMarkup(record) : `<div class="structure-empty"><span class="empty-index">02</span><h2>Select a real compound record</h2><p>The 2D structure and analytical properties will appear here after a PubChem record is selected.</p></div>`}</div>
    </section>
    <aside class="property-panel" id="compoundProperties">${record ? propertyMarkup(record) : `<div class="eyebrow">03 / PROPERTIES</div><h2>Record properties</h2><p class="property-empty">Search for a compound to inspect the properties returned by PubChem.</p>`}</aside>
  </section>`;
}

function structureMarkup(record) {
  const cid = Number(record.CID);
  const title = record.IUPACName || `PubChem CID ${cid}`;
  return `<div class="structure-heading"><div><div class="eyebrow">PUBCHEM COMPOUND · CID ${cid}</div><h2>${escapeHtml(title)}</h2></div>
    <div class="structure-actions"><button class="btn" type="button" id="load3d" data-cid="${cid}">Try 3D view</button><button class="btn primary" type="button" id="saveCompound" data-cid="${cid}">${isSavedCompound(cid) ? "Saved to library" : "Save compound"}</button></div></div>
    <div class="structure-stage" id="structureStage"><img class="compound-structure-image" src="${pubChemImageUrl(cid, 500)}" alt="PubChem 2D structure for ${escapeHtml(title)}" loading="eager" decoding="async">
      <p class="structure-attribution">2D structure image · <a href="${pubChemRecordUrl(cid)}" target="_blank" rel="noopener noreferrer">Open PubChem record ↗</a></p></div>
    <p class="structure-status" id="structureStatus" aria-live="polite">2D structure supplied by PubChem. A 3D view is shown only when PubChem provides 3D coordinates.</p>`;
}

function propertyMarkup(record) {
  const properties = [
    ["Molecular formula", record.MolecularFormula, "formula"],
    ["Molecular weight", record.MolecularWeight ? `${format(Number(record.MolecularWeight), 5)} g/mol` : null, "value"],
    ["IUPAC name", record.IUPACName, "value"],
    ["XLogP", record.XLogP, "value"],
    ["Topological polar surface area", record.TPSA == null ? null : `${record.TPSA} Å²`, "value"],
    ["Hydrogen-bond donors", record.HBondDonorCount, "value"],
    ["Hydrogen-bond acceptors", record.HBondAcceptorCount, "value"],
    ["Rotatable bonds", record.RotatableBondCount, "value"],
    ["Canonical SMILES", record.CanonicalSMILES, "identifier"],
    ["Isomeric SMILES", record.IsomericSMILES, "identifier"],
    ["InChIKey", record.InChIKey, "identifier"]
  ];
  return `<div class="eyebrow">03 / PROPERTIES</div><h2>Compound record</h2><dl class="property-list">${properties.map(([label, value, kind]) =>
    `<div class="property-row"><dt>${label}</dt><dd class="${kind}">${value === undefined || value === null || value === "" ? `<span class="not-available">Not available in this record</span>` : escapeHtml(value)}</dd></div>`
  ).join("")}</dl><a class="source-link" href="${pubChemRecordUrl(record.CID)}" target="_blank" rel="noopener noreferrer">Source: PubChem PUG REST ↗</a>`;
}

function candidateMarkup(records) {
  if (!records.length) return "";
  return `<div class="candidate-heading">Select a matching record <span>${records.length} ${records.length === 1 ? "candidate" : "candidates"}</span></div>
    ${records.map(record => `<button class="candidate-option${Number(state.selectedCompound?.CID) === Number(record.CID) ? " selected" : ""}" type="button" data-candidate-cid="${Number(record.CID)}">
      <span class="candidate-identity"><b>${escapeHtml(record.IUPACName || `CID ${record.CID}`)}</b><small>${escapeHtml(record.MolecularFormula || "Formula unavailable")} · CID ${Number(record.CID)}</small></span>
      <span class="candidate-mass">${record.MolecularWeight ? `${format(Number(record.MolecularWeight), 3)} g/mol` : "—"}</span>
    </button>`).join("")}`;
}

function isSavedCompound(cid) {
  return readArray(storageKeys.compounds).some(item => Number(item?.CID) === Number(cid));
}

function renderSelectedCompound(record) {
  state.selectedCompound = record;
  const saved = writeJson(storageKeys.lastCompound, record);
  if (!saved) toast("Senyawa terbuka, tetapi pilihan terakhir tidak tersimpan.", true);
  if ($("#compoundStructure")) $("#compoundStructure").innerHTML = structureMarkup(record);
  if ($("#compoundProperties")) $("#compoundProperties").innerHTML = propertyMarkup(record);
  if ($("#structureSource")) $("#structureSource").textContent = "PUBCHEM";
  if ($("#compoundCandidates")) $("#compoundCandidates").innerHTML = candidateMarkup(state.candidates);
  bindCompoundActions();
}

function bindCompoundActions() {
  $$("[data-candidate-cid]").forEach(button => button.addEventListener("click", () => {
    const record = state.candidates.find(item => Number(item.CID) === Number(button.dataset.candidateCid));
    if (record) renderSelectedCompound(record);
  }));
  $$("[data-featured-cid]").forEach(button => button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const record = await getCompoundByCid(button.dataset.featuredCid);
      renderSelectedCompound(record);
      $("#compoundStructure")?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
      toast(error.message, true);
    } finally {
      button.disabled = false;
    }
  }));
  const saveButton = $("#saveCompound");
  if (saveButton) saveButton.addEventListener("click", () => saveCompound(state.selectedCompound));
  const load3dButton = $("#load3d");
  if (load3dButton) load3dButton.addEventListener("click", () => show3DStructure(state.selectedCompound));
}

function saveCompound(record) {
  if (!record?.CID) return toast("Pilih record PubChem yang valid terlebih dahulu.", true);
  const compounds = readArray(storageKeys.compounds);
  const index = compounds.findIndex(item => Number(item?.CID) === Number(record.CID));
  if (index >= 0) return toast("Senyawa ini sudah ada di Compound Library.");
  const next = [{ ...record, savedAt: new Date().toISOString(), source: "PubChem PUG REST" }, ...compounds];
  if (!writeJson(storageKeys.compounds, next)) return toast("Senyawa tidak tersimpan. Periksa ruang penyimpanan browser.", true);
  toast("Senyawa disimpan di Compound Library pada perangkat ini.");
  if ($("#saveCompound")) $("#saveCompound").textContent = "Saved to library";
  if (state.page === "library") renderLibrary();
}

async function load3DMol() {
  if (window.$3Dmol) return window.$3Dmol;
  const existing = document.querySelector('script[data-3dmol]');
  if (existing) {
    await new Promise((resolve, reject) => {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
    });
    if (window.$3Dmol) return window.$3Dmol;
  }
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://3dmol.org/build/3Dmol-min.js";
    script.async = true;
    script.dataset.threeDmol = "true";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Pustaka visualisasi 3D tidak dapat dimuat. Struktur 2D tetap tersedia."));
    document.head.append(script);
  });
  if (!window.$3Dmol) throw new Error("Pustaka 3Dmol tidak tersedia pada halaman ini.");
  return window.$3Dmol;
}

async function show3DStructure(record) {
  const stage = $("#structureStage");
  const status = $("#structureStatus");
  if (!record?.CID || !stage || !status) return;
  const controller = new AbortController();
  status.textContent = "Memeriksa apakah PubChem menyediakan koordinat 3D…";
  const button = $("#load3d");
  if (button) button.disabled = true;
  try {
    const sdf = await get3DStructure(record.CID, { signal: controller.signal });
    if (!sdf) {
      status.textContent = "PubChem tidak menyediakan struktur 3D untuk record ini. Struktur 2D tetap ditampilkan.";
      return;
    }
    const viewerLibrary = await load3DMol();
    stage.innerHTML = `<div class="molecule-viewer" id="moleculeViewer" role="img" aria-label="3D molecular structure from PubChem"></div><p class="structure-attribution">3D coordinates · <a href="${pubChemRecordUrl(record.CID)}" target="_blank" rel="noopener noreferrer">PubChem CID ${Number(record.CID)} ↗</a></p>`;
    const viewer = viewerLibrary.createViewer($("#moleculeViewer"), {
      backgroundColor: "#07100e",
      antialias: true
    });
    viewer.addModel(sdf, "sdf");
    viewer.setStyle({}, { stick: { radius: 0.16, colorscheme: "Jmol" } });
    viewer.zoomTo();
    viewer.render();
    viewer.resize();
    viewer.setClickable({}, true, atom => {
      viewer.addLabel(`${atom.elem} · atom ${atom.serial}`, {
        position: atom,
        backgroundColor: "#10231e",
        fontColor: "#e7f0ec",
        fontSize: 12
      });
      viewer.render();
    });
    status.textContent = "Rotasi: drag · Zoom: scroll · Klik atom untuk melihat identitas atom.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    if (button) button.disabled = false;
  }
}

async function loadFeaturedCompounds() {
  if (!$("#compoundRail")) return;
  if (state.featuredLoadPromise) return state.featuredLoadPromise;
  const load = Promise.all(featuredCids.map(async cid => {
    try {
      const record = await getCompoundByCid(cid);
      const tile = $(`#compoundRail [data-featured-cid="${cid}"]`);
      if (!tile) return;
      tile.querySelector(".tile-name").textContent = record.IUPACName || `CID ${cid}`;
      tile.querySelector(".tile-meta").textContent = `${record.MolecularFormula || "Formula unavailable"} · ${record.MolecularWeight ? `${format(Number(record.MolecularWeight), 3)} g/mol` : "Mass unavailable"}`;
    } catch (error) {
      console.error(`[StoichLab] Unable to load featured PubChem CID ${cid}.`, error);
      const tile = $(`#compoundRail [data-featured-cid="${cid}"]`);
      if (!tile) return;
      tile.querySelector(".tile-name").textContent = "Record unavailable";
      tile.querySelector(".tile-meta").textContent = `PubChem CID ${cid}`;
      tile.disabled = true;
    }
  }));
  state.featuredLoadPromise = load;
  try {
    await load;
  } finally {
    if (state.featuredLoadPromise === load) state.featuredLoadPromise = null;
  }
}

const calculatorMeta = {
  molarity: { title:"Molaritas", description:"Molaritas = mol zat terlarut dibagi volume larutan akhir." },
  moles: { title:"Mol dan massa", description:"Konversi massa sampel ke jumlah mol menggunakan massa molar." },
  dilution: { title:"Dilusi", description:"Hitung konsentrasi akhir pada larutan yang diencerkan." },
  stoich: { title:"Pereaksi pembatas", description:"Bandingkan rasio mol terhadap koefisien reaksi seimbang." },
  formula: { title:"Massa molar", description:"Hitung massa molar dari rumus kimia dan tanda kurung/hidrat." }
};

function calculatorInputs() {
  if (state.calc === "molarity") return `<div class="field-grid">
    <div class="field"><label for="calc-n">Jumlah zat terlarut</label><div class="unit"><input id="calc-n" type="number" value="0.5" min="0" step="any"><span>mol</span></div></div>
    <div class="field"><label for="calc-v">Volume larutan akhir</label><div class="unit"><input id="calc-v" type="number" value="250" min="0" step="any"><span>mL</span></div></div></div>
    <div class="formula"><small>MODEL</small>M = n / (V / 1000)</div>`;
  if (state.calc === "moles") return `<div class="field-grid">
    <div class="field"><label for="calc-mass">Massa sampel</label><div class="unit"><input id="calc-mass" type="number" value="10" min="0" step="any"><span>g</span></div></div>
    <div class="field"><label for="calc-mr">Massa molar</label><div class="unit"><input id="calc-mr" type="number" value="58.44" min="0" step="any"><span>g/mol</span></div></div></div>
    <div class="formula"><small>MODEL</small>n = m / Mᵣ</div>`;
  if (state.calc === "dilution") return `<div class="field-grid">
    <div class="field"><label for="calc-c1">Konsentrasi awal</label><div class="unit"><input id="calc-c1" type="number" value="2" min="0" step="any"><span>M</span></div></div>
    <div class="field"><label for="calc-v1">Volume awal</label><div class="unit"><input id="calc-v1" type="number" value="50" min="0" step="any"><span>mL</span></div></div>
    <div class="field full"><label for="calc-v2">Volume akhir</label><div class="unit"><input id="calc-v2" type="number" value="200" min="0" step="any"><span>mL</span></div></div></div>
    <div class="formula"><small>MODEL</small>C₂ = C₁ × V₁ / V₂</div>`;
  if (state.calc === "stoich") return `<div class="callout">Masukkan koefisien dari persamaan reaksi yang sudah seimbang.</div><div class="field-grid">
    <div class="field"><label for="calc-ca">Koefisien A</label><input id="calc-ca" type="number" value="2" min="1" step="1"></div>
    <div class="field"><label for="calc-na">Jumlah mol A</label><div class="unit"><input id="calc-na" type="number" value="3" min="0" step="any"><span>mol</span></div></div>
    <div class="field"><label for="calc-cb">Koefisien B</label><input id="calc-cb" type="number" value="1" min="1" step="1"></div>
    <div class="field"><label for="calc-nb">Jumlah mol B</label><div class="unit"><input id="calc-nb" type="number" value="2" min="0" step="any"><span>mol</span></div></div>
    <div class="field full"><label for="calc-cp">Koefisien produk</label><input id="calc-cp" type="number" value="2" min="1" step="1"></div></div>
    <div class="formula"><small>MODEL</small>ξ = min(nₐ/νₐ, nᵦ/νᵦ)</div>`;
  return `<div class="field full"><label for="calc-formula">Rumus kimia</label><input id="calc-formula" value="CuSO4·5H2O" placeholder="Ca(OH)2 atau K4[Fe(CN)6]"><small>Mendukung simbol unsur, kurung bulat/siku, subskrip, dan hidrat.</small></div>
    <div class="formula"><small>MODEL</small>Mᵣ = Σ(jumlah atom × massa atom)</div>`;
}

function calculators() {
  const meta = calculatorMeta[state.calc];
  return `${heading("Calculation engine", "Chemistry calculators", "Alat kuantitatif dengan validasi input, persamaan, langkah kerja, dan satuan.") }
    <div class="tabs">${Object.entries(calculatorMeta).map(([key, item]) => `<button class="tab ${state.calc === key ? "active" : ""}" data-calc="${key}">${item.title}</button>`).join("")}</div>
    <div class="two-column"><section class="card form-panel"><div class="eyebrow">CALCULATOR / ${meta.title}</div><h2>${meta.title}</h2><p class="intro">${meta.description}</p>
      <form id="calculatorForm">${calculatorInputs()}<div class="form-actions"><button class="btn primary" type="submit">Hitung hasil</button><button class="btn ghost" type="reset">Reset</button></div></form>
    </section><aside class="card result-panel"><div class="eyebrow">RESULT</div><h2>Hasil perhitungan</h2><div id="calculatorResult" class="result-placeholder">Masukkan parameter lalu jalankan kalkulasi.</div></aside></div>`;
}

function positive(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`${label} harus bernilai positif.`);
  return number;
}

function runCalculator() {
  try {
    let value, unit, equation, steps, note;
    if (state.calc === "molarity") {
      const moles = positive($("#calc-n").value, "Jumlah mol");
      const volume = positive($("#calc-v").value, "Volume");
      value = molarityFromMoles(moles, volume); unit = "mol/L"; equation = "M = n / V";
      steps = [`n = ${moles} mol`, `V = ${volume} mL = ${format(volume / 1000, 6)} L`, `M = ${format(value, 6)} mol/L`];
      note = "Volume yang digunakan adalah volume larutan akhir.";
    } else if (state.calc === "moles") {
      const mass = positive($("#calc-mass").value, "Massa");
      const mr = positive($("#calc-mr").value, "Massa molar");
      value = molesFromMass(mass, mr); unit = "mol"; equation = "n = m / Mᵣ";
      steps = [`n = ${mass} g / ${mr} g/mol`, `n = ${format(value, 6)} mol`];
      note = "Periksa satuan dan sumber massa molar yang digunakan.";
    } else if (state.calc === "dilution") {
      const c1 = positive($("#calc-c1").value, "Konsentrasi awal");
      const v1 = positive($("#calc-v1").value, "Volume awal");
      const v2 = positive($("#calc-v2").value, "Volume akhir");
      value = dilutionFinalConcentration(c1, v1, v2); unit = "mol/L"; equation = "C₂ = C₁V₁/V₂";
      steps = [`C₂ = ${c1} × ${v1} / ${v2}`, `C₂ = ${format(value, 6)} mol/L`];
      note = "Asumsi jumlah mol terlarut konstan dan volume bersifat aditif.";
    } else if (state.calc === "stoich") {
      const result = limitingReagent({
        coefficientA: positive($("#calc-ca").value, "Koefisien A"),
        amountA: positive($("#calc-na").value, "Mol A"),
        coefficientB: positive($("#calc-cb").value, "Koefisien B"),
        amountB: positive($("#calc-nb").value, "Mol B"),
        coefficientProduct: positive($("#calc-cp").value, "Koefisien produk")
      });
      value = result.productMoles; unit = "mol produk"; equation = "ξ = min(nₐ/νₐ, nᵦ/νᵦ)";
      steps = [`ξ = ${format(result.extent, 6)} mol reaksi`, `Produk = ${format(value, 6)} mol`,
        `Sisa A = ${format(result.remainingA, 6)} mol`, `Sisa B = ${format(result.remainingB, 6)} mol`];
      note = result.limiting === "stoichiometric" ? "Reaktan dalam rasio stoikiometrik." : `Pereaksi pembatas: ${result.limiting}.`;
    } else {
      const result = molecularMass($("#calc-formula").value);
      value = result.value; unit = result.unit; equation = "Mᵣ = Σ(jumlah atom × massa atom)";
      steps = [Object.entries(result.parsed.atoms).map(([symbol, count]) => `${symbol}: ${count}`).join(" · "),
        `Massa molar = ${format(value, 6)} g/mol`];
      note = "Massa atom baku ditampilkan sebagai pendekatan pendidikan.";
    }

    $("#calculatorResult").innerHTML = `<div class="result-label">Calculated value</div>
      <div class="result-number">${format(value, 6)} <span>${escapeHtml(unit)}</span></div>
      <div class="result-rule"></div><div class="step">${escapeHtml(equation)}</div>
      ${steps.map(step => `<div class="step">${escapeHtml(step)}</div>`).join("")}
      <p class="result-note">${escapeHtml(note)}</p>`;
    const history = readArray(storageKeys.history);
    history.unshift({ title: calculatorMeta[state.calc].title, value: format(value, 6), unit, at: new Date().toISOString() });
    if (!writeJson(storageKeys.history, history.slice(0, 20))) {
      return toast("Perhitungan berhasil, tetapi riwayat tidak tersimpan di browser.", true);
    }
    toast("Kalkulasi selesai.");
  } catch (error) {
    toast(error.message, true);
  }
}

function rangeControl(id, label, min, max, step, value, unit) {
  return `<div class="range-control"><div class="range-head"><label for="${id}">${label}</label><output id="${id}-out">${format(value, 2)} ${unit}</output></div>
    <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
    <div class="range-scale"><span>${min} ${unit}</span><span>${max} ${unit}</span></div></div>`;
}

function lab() {
  return `${heading("Virtual laboratory", "Dilution simulator", "Lihat bagaimana pelarut mengubah konsentrasi final pada model C₁V₁ = C₂V₂.",
    `<button class="btn" data-go="research">Buka Research Studio</button>`)}
    <div class="lab-grid"><section class="card lab-controls"><div class="eyebrow">Model parameters</div><h2>Atur larutan</h2>
      ${rangeControl("lab-c", "Konsentrasi awal", 0.1, 3, 0.05, 1, "M")}
      ${rangeControl("lab-v", "Volume awal", 25, 500, 5, 100, "mL")}
      ${rangeControl("lab-added", "Pelarut ditambahkan", 0, 500, 5, 100, "mL")}
      <div class="scope">Model mengasumsikan jumlah mol terlarut tetap konstan dan volume larutan aditif.</div>
    </section><section class="card solution-panel"><div class="eyebrow">Live model</div><h2>State larutan</h2>
      <div class="solution-stage"><div class="vessel"><div id="solution-liquid" class="solution-liquid"></div></div>
      <div class="solution-readout"><small>Final concentration</small><strong id="lab-concentration">0.50 M</strong><p id="lab-change"></p></div></div>
      <div class="solution-metrics"><div><small>Initial volume</small><b id="lab-initial"></b></div><div><small>Final volume</small><b id="lab-final"></b></div><div><small>Solute amount</small><b id="lab-moles"></b></div></div>
    </section></div>
    <section class="card chart-panel"><div class="chart-heading"><div><h2>Concentration response</h2><p>Prediksi konsentrasi terhadap penambahan pelarut.</p></div><span class="legend"><i></i>Model prediction</span></div><div class="chart-wrap"><canvas id="lab-chart" role="img" aria-label="Grafik respons konsentrasi terhadap volume pelarut yang ditambahkan"><p>Data angka tersedia pada tabel di bawah grafik.</p></canvas></div>
      <details class="dataset-details"><summary>Inspect chart data (51 rows)</summary><div id="labDataTable" class="table-wrap"></div></details></section>`;
}

function updateLab() {
  if (!$("#lab-c")) return;
  const initialC = Number($("#lab-c").value);
  const initialV = Number($("#lab-v").value);
  const added = Number($("#lab-added").value);
  const stateData = dilutionState(initialC, initialV, added);
  $("#lab-c-out").textContent = `${format(initialC, 2)} M`;
  $("#lab-v-out").textContent = `${format(initialV, 0)} mL`;
  $("#lab-added-out").textContent = `${format(added, 0)} mL`;
  $("#lab-concentration").textContent = `${format(stateData.finalConcentration, 4)} M`;
  $("#lab-change").textContent = added === 0 ? "Belum ada pelarut ditambahkan." : `${format((1 - stateData.finalConcentration / initialC) * 100, 1)}% lebih rendah dari konsentrasi awal.`;
  $("#lab-initial").textContent = `${format(initialV, 0)} mL`;
  $("#lab-final").textContent = `${format(stateData.finalVolume, 0)} mL`;
  $("#lab-moles").textContent = `${format(stateData.soluteMoles, 4)} mol`;
  $("#solution-liquid").style.height = `${Math.min(88, Math.max(18, stateData.finalVolume / 700 * 100))}%`;
  const points = Array.from({ length: 51 }, (_, i) => {
    const solvent = i * 10;
    return { x: solvent, y: dilutionState(initialC, initialV, solvent).finalConcentration };
  });
  drawChart($("#lab-chart"), points, "Added solvent (mL)", "Concentration (M)");
  const table = $("#labDataTable");
  if (table) table.innerHTML = `<table class="data-table"><thead><tr><th>Added solvent (mL)</th><th>Concentration (mol/L)</th></tr></thead><tbody>${points.map(point => `<tr><td>${format(point.x, 0)}</td><td>${format(point.y, 6)}</td></tr>`).join("")}</tbody></table>`;
}

function explorer() {
  return `${heading("Molecular Explorer", "Explore a molecular record", "Search real PubChem candidates, inspect available identifiers, and view the structure supplied for the selected compound.")}${compoundWorkbench()}`;
}

async function searchCompound(query) {
  const button = $("#compoundSubmit");
  const output = $("#compoundCandidates");
  state.searchController?.abort();
  const controller = new AbortController();
  state.searchController = controller;
  const sequence = ++state.searchSequence;
  button.disabled = true;
  button.textContent = "Searching…";
  output.innerHTML = `<p class="candidate-status">Retrieving compound candidates from PubChem…</p>`;
  try {
    const records = await searchPubChem(query, { signal: controller.signal });
    if (sequence !== state.searchSequence) return;
    state.candidates = records;
    output.innerHTML = candidateMarkup(records);
    bindCompoundActions();
    if (records.length === 1) renderSelectedCompound(records[0]);
  } catch (error) {
    if (controller.signal.aborted || sequence !== state.searchSequence) return;
    state.candidates = [];
    output.innerHTML = `<p class="candidate-status error-state" role="alert">${escapeHtml(error.message)}</p>`;
  } finally {
    if (sequence === state.searchSequence) {
      button.disabled = false;
      button.textContent = "Search PubChem ↗";
    }
  }
}

function library() {
  const compounds = readArray(storageKeys.compounds);
  const history = readArray(storageKeys.history);
  return `${heading("Local collection", "Compound Library", "Saved PubChem records and calculator history are separate collections on this browser.")}
    <section class="library-section"><div class="library-toolbar"><div><div class="eyebrow">SAVED COMPOUNDS</div><h2>Compound collection <span>${compounds.length}</span></h2></div>
      <label class="library-search"><span class="sr-only">Search saved compounds</span><input id="libraryQuery" type="search" value="${escapeHtml(state.libraryQuery)}" placeholder="Search name, formula, or CID"></label></div>
      <div class="saved-compound-grid" id="savedCompounds">${renderSavedCompounds(compounds, state.libraryQuery)}</div>
      <p class="local-data-note">Saved identifiers and properties stay in localStorage on this browser. Structure images are loaded from PubChem; they are not stored as image data.</p>
    </section>
    <details class="history-details"><summary><span>Calculation history</span><span>${history.length} saved locally</span></summary>
      <div class="history-list">${history.length ? history.slice(0, 20).map(item => `<div class="library-row"><div><b>${escapeHtml(item.title)}</b><small>${escapeHtml(new Date(item.at).toLocaleString("id-ID"))}</small></div><strong>${escapeHtml(item.value)} ${escapeHtml(item.unit)}</strong></div>`).join("") : `<p class="property-empty">No calculations have been recorded on this device.</p>`}</div>
    </details>`;
}

function renderSavedCompounds(compounds, query = "") {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = compounds.filter(record => [
    record.IUPACName, record.MolecularFormula, record.CID, record.InChIKey
  ].some(value => String(value ?? "").toLocaleLowerCase().includes(normalizedQuery)));
  if (!filtered.length) {
    return `<div class="library-empty"><div class="eyebrow">${compounds.length ? "NO MATCHES" : "EMPTY COLLECTION"}</div><h3>${compounds.length ? "No compounds match this search." : "Save a PubChem record to start your collection."}</h3><button class="text-link" data-go="explorer">Open Molecular Explorer ↗</button></div>`;
  }
  return filtered.map(record => `<article class="saved-compound">
    <button class="saved-compound-main" type="button" data-open-compound="${Number(record.CID)}" aria-label="Open ${escapeHtml(record.IUPACName || `CID ${record.CID}`)}">
      <img src="${pubChemImageUrl(record.CID, 180)}" alt="" loading="lazy" decoding="async">
      <span class="saved-compound-info"><b>${escapeHtml(record.IUPACName || `PubChem CID ${record.CID}`)}</b><small>${escapeHtml(record.MolecularFormula || "Formula unavailable")} · CID ${Number(record.CID)}</small><small>${record.MolecularWeight ? `${format(Number(record.MolecularWeight), 4)} g/mol` : "Molecular weight unavailable"}</small></span>
    </button>
    <button class="remove-compound" type="button" data-remove-compound="${Number(record.CID)}" aria-label="Remove CID ${Number(record.CID)} from library">Remove</button>
  </article>`).join("");
}

function renderLibrary() {
  const compounds = readArray(storageKeys.compounds);
  const list = $("#savedCompounds");
  if (list) list.innerHTML = renderSavedCompounds(compounds, state.libraryQuery);
  bindLibraryRecordActions();
}

function bindLibraryActions() {
  $("#libraryQuery")?.addEventListener("input", event => {
    state.libraryQuery = event.currentTarget.value;
    renderLibrary();
    const input = $("#libraryQuery");
    input?.focus();
    input?.setSelectionRange(state.libraryQuery.length, state.libraryQuery.length);
  });
  bindLibraryRecordActions();
}

function bindLibraryRecordActions() {
  $$("[data-remove-compound]").forEach(button => button.addEventListener("click", () => {
    const cid = Number(button.dataset.removeCompound);
    const next = readArray(storageKeys.compounds).filter(record => Number(record?.CID) !== cid);
    if (!writeJson(storageKeys.compounds, next)) return toast("Compound tidak dapat dihapus dari penyimpanan browser.", true);
    toast(`PubChem CID ${cid} removed from the local library.`);
    renderLibrary();
  }));
  $$("[data-open-compound]").forEach(button => button.addEventListener("click", () => {
    const record = readArray(storageKeys.compounds).find(item => Number(item?.CID) === Number(button.dataset.openCompound));
    if (!record) return toast("Saved compound record was not found.", true);
    state.candidates = [record];
    renderSelectedCompound(record);
    navigate("explorer");
  }));
}

function research() {
  const studies = readArray(storageKeys.studies);
  return `${heading("Computational research", "Research Studio", "Rancang parameter sweep, inspektasi dataset, dan ekspor hasil prediksi model.",
    `<button class="btn" data-go="lab">Tinjau Virtual Lab</button>`)}
    <div class="research-grid"><section class="card research-form"><div class="eyebrow">Experiment design</div><h2>Dilution parameter sweep</h2>
      <form id="researchForm"><div class="field"><label for="study-title">Judul studi</label><input id="study-title" value="Pengaruh pelarut terhadap konsentrasi" maxlength="80"></div>
      <div class="field"><label for="study-hypothesis">Hipotesis</label><textarea id="study-hypothesis" rows="3">Konsentrasi menurun ketika volume pelarut bertambah karena jumlah mol terlarut tetap.</textarea></div>
      <div class="field-grid"><div class="field"><label for="study-n">Jumlah mol terlarut</label><div class="unit"><input id="study-n" type="number" value="0.1" min="0" step="any"><span>mol</span></div></div>
      <div class="field"><label for="study-v">Volume awal</label><div class="unit"><input id="study-v" type="number" value="100" min="0" step="any"><span>mL</span></div></div>
      <div class="field"><label for="study-min">Pelarut minimum</label><div class="unit"><input id="study-min" type="number" value="0" min="0" step="any"><span>mL</span></div></div>
      <div class="field"><label for="study-max">Pelarut maksimum</label><div class="unit"><input id="study-max" type="number" value="400" min="0" step="any"><span>mL</span></div></div>
      <div class="field full"><label for="study-step">Interval sampling</label><div class="unit"><input id="study-step" type="number" value="20" min="0" step="any"><span>mL</span></div></div></div>
      <div class="form-actions"><button class="btn primary" type="submit">Jalankan eksperimen</button><button class="btn ghost" type="reset">Reset</button></div></form>
    </section><section class="card research-output" id="researchOutput"><div class="eyebrow">Results workspace</div><h2>Menunggu eksperimen</h2><div class="empty-state"><div class="empty-index">00</div><h3>Belum ada dataset</h3><p>Atur parameter lalu jalankan parameter sweep.</p></div></section></div>
    <section class="card saved-panel"><div class="section-heading"><div><h2>Saved studies</h2><p>Disimpan lokal pada browser.</p></div></div>
      <div id="savedStudies">${studies.length ? studies.map(savedStudyRow).join("") : `<div class="empty-inline">Belum ada studi tersimpan.</div>`}</div></section>`;
}

function savedStudyRow(study) {
  const date = study.createdAt ? new Date(study.createdAt).toLocaleString("id-ID") : "Legacy study";
  const pointCount = Array.isArray(study.data) ? study.data.length : 0;
  return `<div class="saved-row"><div><b>${escapeHtml(study.title || "Untitled study")}</b><small>${escapeHtml(date)} · ${pointCount} data points · ${escapeHtml(study.model || "legacy dilution model")}</small></div><div class="saved-actions"><button class="btn" data-load-study="${escapeHtml(study.id)}">Open</button><button class="btn ghost" data-delete-study="${escapeHtml(study.id)}" aria-label="Delete ${escapeHtml(study.title || "study")}">Delete</button></div></div>`;
}

function displayResearch(study) {
  if (!$("#researchOutput")) return;
  if (!Array.isArray(study.data) || !study.data.length || study.data.some(row =>
    !row || ![row.added, row.totalVolume, row.concentration].every(Number.isFinite)
  )) {
    $("#researchOutput").innerHTML = `<div class="eyebrow">RESULTS WORKSPACE</div><h2>Study data unavailable</h2><p class="property-empty">This saved record has no dataset. It may have been created by an older version of StoichLab.</p>`;
    return;
  }
  const first = study.data[0];
  const last = study.data.at(-1);
  const parameters = study.parameters && typeof study.parameters === "object" ? study.parameters : {};
  const parameterRows = [
    ["Solute amount", parameters.soluteAmountMol, "mol"],
    ["Initial solution volume", parameters.initialSolutionVolumeMl, "mL"],
    ["Minimum added solvent", parameters.minimumAddedSolventMl, "mL"],
    ["Maximum added solvent", parameters.maximumAddedSolventMl, "mL"],
    ["Sampling interval", parameters.samplingIntervalMl ?? study.samplingInterval, "mL"]
  ].filter(([, value]) => Number.isFinite(Number(value)));
  $("#researchOutput").innerHTML = `<div class="eyebrow">Results workspace</div><h2>${escapeHtml(study.title)}</h2><p class="research-hypothesis">${escapeHtml(study.hypothesis)}</p>
    <div class="research-metrics"><div><small>Data points</small><b>${study.data.length}</b></div><div><small>First sampled concentration</small><b>${format(first.concentration, 4)} M</b></div><div><small>Last sampled concentration</small><b>${format(last.concentration, 4)} M</b></div></div>
    <div class="chart-wrap"><canvas id="researchChart" role="img" aria-label="Grafik parameter sweep"><p>Data angka tersedia pada tabel dataset di bawah.</p></canvas></div>
    <div class="scope"><b>Computational prediction, not experimental measurement.</b><br>
      Model: ${escapeHtml(study.model || "dilution-concentration-v1")} · Version ${escapeHtml(study.modelVersion || "1.0")}<br>
      Equation: ${escapeHtml(study.equation || "C₂ = n / V₂")}<br>
      Independent variable: ${escapeHtml(study.independentVariable === "addedSolventMl" ? "added solvent volume (mL)" : study.independentVariable || "added solvent volume (mL)")} · Dependent variable: ${escapeHtml(study.dependentVariable === "concentrationMolL" ? "concentration (mol/L)" : study.dependentVariable || "concentration (mol/L)")}<br>
      Assumptions: ${escapeHtml((Array.isArray(study.assumptions) ? study.assumptions : ["solute amount conserved", "volumes are additive", "no reaction or evaporation"]).join("; "))}</div>
    ${parameterRows.length ? `<details class="parameter-details"><summary>Model parameters (${parameterRows.length})</summary><dl>${parameterRows.map(([label, value, unit]) => `<div><dt>${label}</dt><dd>${format(Number(value), 6)} ${unit}</dd></div>`).join("")}</dl></details>` : ""}
    <div class="form-actions"><button class="btn primary" id="saveStudy">Simpan studi</button><button class="btn" id="exportCSV">Ekspor CSV</button></div>
    <details class="dataset-details"><summary>Inspect complete dataset (${study.data.length} rows)</summary><div class="table-wrap"><table class="data-table"><thead><tr><th>Added solvent (mL)</th><th>Total volume (mL)</th><th>Concentration (mol/L)</th></tr></thead><tbody>${study.data.map(row => `<tr><td>${format(row.added, 6)}</td><td>${format(row.totalVolume, 6)}</td><td>${format(row.concentration, 8)}</td></tr>`).join("")}</tbody></table></div></details>`;
  drawChart($("#researchChart"), study.data.map(row => ({ x: row.added, y: row.concentration })), "Added solvent (mL)", "Concentration (M)");
  $("#saveStudy").onclick = () => {
    const studies = readArray(storageKeys.studies);
    const savedStudy = {
      ...study,
      id: study.id || globalThis.crypto?.randomUUID?.() || String(Date.now()),
      createdAt: study.createdAt || new Date().toISOString()
    };
    if (!writeJson(storageKeys.studies, [savedStudy, ...studies.filter(item => item.id !== savedStudy.id)].slice(0, 30))) {
      return toast("Studi tidak tersimpan. Periksa ruang penyimpanan browser.", true);
    }
    state.study = savedStudy;
    refreshSavedStudies();
    toast("Studi komputasi tersimpan pada perangkat ini.");
  };
  $("#exportCSV").onclick = () => exportCSV(study);
}

function refreshSavedStudies() {
  if (!$("#savedStudies")) return;
  const studies = readArray(storageKeys.studies);
  $("#savedStudies").innerHTML = studies.length ? studies.map(savedStudyRow).join("") : `<div class="empty-inline">Belum ada studi tersimpan.</div>`;
  bindSavedStudyButtons();
}

function exportCSV(study) {
  const blob = new Blob([studyToCsv(study)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "stoichlab-study.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  toast("Dataset and study metadata exported to CSV.");
}

function methods() {
  return `${heading("Scientific methods", "Methods & Sources", "Persamaan, asumsi, data provenance, dan batasan model yang digunakan.") }
    <div class="methods-grid">
      <article class="card method-card"><div class="eyebrow">01 / Molarity</div><h2>Molarity & Dilution</h2><p>Molaritas adalah mol zat terlarut dibagi volume larutan akhir. Dilusi mengasumsikan jumlah mol terlarut konstan.</p><a href="https://openstax.org/books/chemistry-2e/pages/3-3-molarity" target="_blank" rel="noopener">OpenStax Chemistry 2e</a></article>
      <article class="card method-card"><div class="eyebrow">02 / Stoichiometry</div><h2>Limiting Reagent</h2><p>Reaksi dibatasi oleh rasio terkecil antara jumlah mol dan koefisien reaksi. StoichLab tidak menyeimbangkan persamaan.</p><a href="https://openstax.org/books/chemistry-2e" target="_blank" rel="noopener">OpenStax Chemistry 2e</a></article>
      <article class="card method-card"><div class="eyebrow">03 / Provenance</div><h2>PubChem PUG REST</h2><p>Sifat senyawa dan struktur 2D diambil langsung dari record publik; respons luring tidak tersedia.</p><a href="https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest" target="_blank" rel="noopener">Official PUG REST docs</a></article>
      <article class="card method-card"><div class="eyebrow">04 / Boundary</div><h2>Educational model</h2><p>StoichLab tidak memodelkan koefisien aktivitas, ketidakpastian eksperimental, kinetika, atau ketidakidealan volume.</p><a href="https://ciaaw.org/" target="_blank" rel="noopener">Atomic weights reference</a></article>
    </div>
    <section class="card atomic-table"><div class="eyebrow">Atomic mass table</div><h2>Massa atom tersupport</h2><p class="library-copy">Rounded standard atomic weights for the supported subset; CIAAW values are not isotope-specific and uncertainty is not propagated. <a href="https://ciaaw.org/atomic-weights.htm" target="_blank" rel="noopener noreferrer">CIAAW reference ↗</a></p><div class="table-wrap"><table class="data-table"><thead><tr><th>Symbol</th><th>g/mol</th><th>Symbol</th><th>g/mol</th></tr></thead><tbody>${[["H","C"],["N","O"],["Na","Cl"],["Mg","S"],["K","Ca"],["Fe","Cu"],["Zn","Br"],["Ag","I"],["P","Al"],["F","Si"]].map(([a,b]) => `<tr><td>${a}</td><td>${atomicMasses[a]}</td><td>${b}</td><td>${atomicMasses[b]}</td></tr>`).join("")}</tbody></table></div></section>
    <div class="scope"><b>Batas ilmiah.</b> StoichLab adalah alat komputasi edukasi, bukan instrumen laboratorium atau sistem keselamatan kimia.</div>`;
}

function render() {
  const renderers = { overview, explorer, calculators, lab, research, library, methods };
  $("#view").innerHTML = renderers[state.page]();
  $$(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.page === state.page));
  $$(".nav-link").forEach(button => button.setAttribute("aria-current", button.dataset.page === state.page ? "page" : "false"));
  bind();
  if (state.page === "lab") requestAnimationFrame(updateLab);
  if (state.page === "research" && state.study) displayResearch(state.study);
  if (state.page === "overview") loadFeaturedCompounds();
  if ((state.page === "overview" || state.page === "explorer") && !state.selectedCompound && !state.initialCompoundLoading) {
    state.initialCompoundLoading = true;
    getCompoundByCid(5793).then(record => {
      state.initialCompoundLoading = false;
      state.candidates = [record];
      renderSelectedCompound(record);
    }).catch(error => {
      state.initialCompoundLoading = false;
      const structure = $("#compoundStructure");
      if (structure) structure.innerHTML = `<div class="structure-empty error-state" role="alert"><h2>PubChem record unavailable</h2><p>${escapeHtml(error.message)}</p></div>`;
    });
  }
}

function navigate(page) {
  if (!routes[page]) return;
  state.page = page;
  $("#navToggle")?.setAttribute("aria-expanded", "false");
  $("#primaryNavigation")?.classList.remove("is-open");
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bind() {
  $$("[data-go]").forEach(element => element.addEventListener("click", event => {
    if (element instanceof HTMLAnchorElement) event.preventDefault();
    navigate(element.dataset.go);
  }));
  $$(".nav-link").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
  $$("[data-calc]").forEach(button => button.addEventListener("click", () => {
    state.calc = button.dataset.calc;
    render();
  }));
  if ($("#calculatorForm")) $("#calculatorForm").addEventListener("submit", event => {
    event.preventDefault();
    runCalculator();
  });
  ["lab-c", "lab-v", "lab-added"].forEach(id => {
    if ($(`#${id}`)) $(`#${id}`).addEventListener("input", updateLab);
  });
  if ($("#compoundForm")) $("#compoundForm").addEventListener("submit", event => {
    event.preventDefault();
    const query = $("#compoundQuery").value.trim();
    if (query) searchCompound(query);
  });
  $$("[data-rail]").forEach(button => button.addEventListener("click", () => {
    $("#compoundRail")?.scrollBy({ left: button.dataset.rail === "next" ? 340 : -340, behavior: "smooth" });
  }));
  bindCompoundActions();
  bindLibraryActions();
  if ($("#researchForm")) $("#researchForm").addEventListener("submit", event => {
    event.preventDefault();
    try {
      const hypothesis = $("#study-hypothesis").value.trim();
      if (!hypothesis) throw new Error("Tuliskan hipotesis terlebih dahulu.");
      const title = $("#study-title").value.trim();
      if (!title) throw new Error("Masukkan judul studi.");
      const data = parameterSweep({
        moles: Number($("#study-n").value),
        initialVolume: Number($("#study-v").value),
        minimum: Number($("#study-min").value),
        maximum: Number($("#study-max").value),
        step: Number($("#study-step").value)
      });
      state.study = {
        title,
        hypothesis,
        model: "dilution-concentration-v1",
        modelVersion: "1.0",
        parameters: {
          soluteAmountMol: Number($("#study-n").value),
          initialSolutionVolumeMl: Number($("#study-v").value),
          minimumAddedSolventMl: Number($("#study-min").value),
          maximumAddedSolventMl: Number($("#study-max").value),
          samplingIntervalMl: Number($("#study-step").value)
        },
        independentVariable: "addedSolventMl",
        dependentVariable: "concentrationMolL",
        samplingInterval: Number($("#study-step").value),
        equation: "C₂ = n / (V₁ + V_added)",
        assumptions: ["solute amount is conserved", "solution volumes are additive", "no reaction", "no evaporation", "ideal dilution model"],
        createdAt: new Date().toISOString(),
        data
      };
      displayResearch(state.study);
      toast(`Computational model generated ${data.length} data points.`);
    } catch (error) {
      toast(error.message, true);
    }
  });
  bindSavedStudyButtons();
}

function bindSavedStudyButtons() {
  $$("[data-load-study]").forEach(button => button.addEventListener("click", () => {
    const studies = readArray(storageKeys.studies);
    const study = studies.find(item => item.id === button.dataset.loadStudy);
    if (!study) return toast("Study record was not found.", true);
    state.study = study;
    navigate("research");
  }));
  $$("[data-delete-study]").forEach(button => button.addEventListener("click", () => {
    const studies = readArray(storageKeys.studies).filter(item => item.id !== button.dataset.deleteStudy);
    if (!writeJson(storageKeys.studies, studies)) return toast("Study could not be deleted from browser storage.", true);
    if (state.study?.id === button.dataset.deleteStudy) state.study = null;
    refreshSavedStudies();
    toast("Saved study removed.");
  }));
}

function init() {
  state.selectedCompound = readJson(storageKeys.lastCompound, null);
  if (!state.selectedCompound || !Number.isSafeInteger(Number(state.selectedCompound.CID))) {
    state.selectedCompound = null;
  }
  $("#app").innerHTML = `<div class="app-shell">
    <a class="skip-link" href="#view">Skip to content</a>
    <header class="site-header">
      <a class="brand" href="#" data-go="overview" aria-label="StoichLab workspace"><span class="brand-mark" aria-hidden="true">S</span><span><strong>StoichLab</strong><small>COMPUTATIONAL CHEMISTRY</small></span></a>
      <button class="nav-toggle" id="navToggle" type="button" aria-expanded="false" aria-controls="primaryNavigation">Menu</button>
      <nav class="primary-navigation" id="primaryNavigation" aria-label="Primary navigation">
        <button class="nav-link active" data-page="overview">Workspace</button>
        <button class="nav-link" data-page="explorer">Explorer</button>
        <button class="nav-link" data-page="calculators">Calculators</button>
        <button class="nav-link" data-page="lab">Virtual Lab</button>
        <button class="nav-link" data-page="research">Research Studio</button>
        <button class="nav-link" data-page="library">Library</button>
      </nav>
      <span class="local-pill"><i></i> LOCAL DATA</span>
    </header>
    <main class="main"><div class="content" id="view" tabindex="-1"></div>
      <footer class="footer"><span>StoichLab · Computational chemistry workspace</span><button class="footer-link" data-page="methods">Methods & Sources ↗</button></footer>
    </main>
  </div>`;
  $("#navToggle").addEventListener("click", () => {
    const open = $("#navToggle").getAttribute("aria-expanded") === "true";
    $("#navToggle").setAttribute("aria-expanded", String(!open));
    $("#primaryNavigation").classList.toggle("is-open", !open);
  });
  $$(".footer-link").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
  $$(".brand").forEach(element => element.addEventListener("click", event => {
    event.preventDefault();
    navigate("overview");
  }));
  render();
}

document.addEventListener("DOMContentLoaded", init);
