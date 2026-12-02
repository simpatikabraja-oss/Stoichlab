import "../styles/global.css";
import { routes } from "./router.js";
import { readJson, writeJson, storageKeys } from "./storage.js";
import { atomicMasses } from "./chemistry/atomic-masses.js";
import { parseFormula } from "./chemistry/formula-parser.js";
import { molecularMass } from "./chemistry/molecular-mass.js";
import { molarityFromMoles, molesFromMass } from "./chemistry/molarity.js";
import { dilutionFinalConcentration, dilutionState } from "./chemistry/dilution.js";
import { limitingReagent } from "./chemistry/stoichiometry.js";
import { searchPubChem } from "./services/pubchem.js";
import { drawChart } from "./chart.js";

const state = { page: "overview", calc: "molarity", study: null };
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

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

function molecularDiagram(formula = "CH₂OH") {
  return `<svg class="molecular-diagram" viewBox="0 0 640 420" role="img" aria-label="Ilustrasi struktur molekul">
    <g fill="none" stroke="#64c9c4" stroke-width="2" opacity=".58">
      <path d="M195 230L290 175 385 230 385 320 290 375 195 320Z"/>
      <path d="M290 175V92M385 230l76-43M385 320l82 48M195 320l-84 48"/>
    </g>
    <g>
      ${[[195,230,"C"],[290,175,"C"],[385,230,"C"],[385,320,"C"],[290,375,"C"],[195,320,"C"]].map(([x,y,label]) =>
      `<circle cx="${x}" cy="${y}" r="22" fill="#173c32" stroke="#64c9c4"/><text x="${x}" y="${y+5}" text-anchor="middle">${label}</text>`
    ).join("")}
      <circle cx="290" cy="92" r="22" fill="#173c32" stroke="#64c9c4"/><text x="290" y="97" text-anchor="middle">O</text>
      <circle cx="461" cy="187" r="18" fill="#173c32" stroke="#64c9c4"/><text x="461" y="192" text-anchor="middle">O</text>
      <circle cx="467" cy="368" r="18" fill="#173c32" stroke="#64c9c4"/><text x="467" y="373" text-anchor="middle">H</text>
    </g>
  </svg>`;
}

function overview() {
  const history = readJson(storageKeys.history, []);
  const studies = readJson(storageKeys.studies, []);
  return `${heading("Workspace", "Scientific computing workspace", "Perhitungan transparan, simulasi dilusi, dan eksperimen parameter dalam satu lingkungan kerja.",
    `<button class="btn primary" data-go="explorer">Buka Molecular Explorer</button>`)}
    <section class="workspace-hero">
      <div>
        <div class="eyebrow">StoichLab / Instrument 01</div>
        <h2>Ubah pertanyaan kimia menjadi model yang dapat diperiksa.</h2>
        <p>Setiap hasil dapat ditelusuri ke persamaan, satuan, asumsi, dan data masukan.</p>
        <button class="btn primary" data-go="calculators">Mulai kalkulasi</button>
      </div>
      <div class="hero-structure">${molecularDiagram()}</div>
    </section>
    <div class="metric-grid">
      <article class="card metric-card"><small>Calculation history</small><strong>${history.length}</strong><span>records on this device</span></article>
      <article class="card metric-card"><small>Research studies</small><strong>${studies.length}</strong><span>saved experiments</span></article>
      <article class="card metric-card"><small>Core engine</small><strong>Offline</strong><span>no API required</span></article>
    </div>
    <div class="section-heading"><div><h2>Working modules</h2><p>Alat ilmiah yang terhubung, bukan menu dekoratif.</p></div></div>
    <div class="module-grid">
      ${[
        ["explorer", "01", "Molecular Explorer", "Cari senyawa, rumus, sifat, dan struktur aktual dari PubChem."],
        ["calculators", "02", "Chemistry Calculators", "Massa molar, molaritas, dilusi, konversi mol, dan pereaksi pembatas."],
        ["lab", "03", "Virtual Laboratory", "Observasi pengaruh pelarut terhadap konsentrasi dengan C₁V₁ = C₂V₂."],
        ["research", "04", "Research Studio", "Jalankan parameter sweep, analisis dataset, dan ekspor CSV."],
        ["library", "05", "Compound Collection", "Simpan penelusuran senyawa sebagai referensi lokal."]
      ].map(([page, number, title, text]) => `<article class="card module" data-go="${page}">
        <div class="module-number">${number}</div><h3>${title}</h3><p>${text}</p><span class="module-link">Open module</span>
      </article>`).join("")}
    </div>
  `;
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
  return `<div class="field full"><label for="calc-formula">Rumus kimia</label><input id="calc-formula" value="CuSO4·5H2O" placeholder="Ca(OH)2 atau CuSO4·5H2O"><small>Mendukung simbol unsur, kurung, subskrip, dan hidrat.</small></div>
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
      value = result.value; unit = "g/mol"; equation = "Mᵣ = Σ(jumlah atom × massa atom)";
      steps = [Object.entries(result.parsed.atoms).map(([symbol, count]) => `${symbol}: ${count}`).join(" · "),
        `Massa molar = ${format(value, 6)} g/mol`];
      note = "Massa atom baku ditampilkan sebagai pendekatan pendidikan.";
    }

    $("#calculatorResult").innerHTML = `<div class="result-label">Calculated value</div>
      <div class="result-number">${format(value, 6)} <span>${escapeHtml(unit)}</span></div>
      <div class="result-rule"></div><div class="step">${escapeHtml(equation)}</div>
      ${steps.map(step => `<div class="step">${escapeHtml(step)}</div>`).join("")}
      <p class="result-note">${escapeHtml(note)}</p>`;
    const history = readJson(storageKeys.history, []);
    history.unshift({ title: calculatorMeta[state.calc].title, value: format(value, 6), unit, at: new Date().toISOString() });
    writeJson(storageKeys.history, history.slice(0, 20));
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
    <section class="card chart-panel"><div class="chart-heading"><div><h2>Concentration response</h2><p>Prediksi konsentrasi terhadap penambahan pelarut.</p></div><span class="legend"><i></i>Model prediction</span></div><div class="chart-wrap"><canvas id="lab-chart" aria-label="Grafik respons konsentrasi"></canvas></div></section>`;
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
  drawChart($("#lab-chart"), Array.from({ length: 51 }, (_, i) => {
    const solvent = i * 10;
    return { x: solvent, y: dilutionState(initialC, initialV, solvent).finalConcentration };
  }), "Added solvent (mL)", "Concentration (M)");
}

function explorer() {
  return `${heading("Molecular explorer", "Compound research view", "Ambil identitas, rumus, massa molekul, dan struktur aktual melalui PubChem PUG REST.",
    `<a class="btn" href="https://pubchem.ncbi.nlm.nih.gov/" target="_blank" rel="noopener">Open PubChem</a>`)}
    <div class="explorer-grid"><aside class="card explorer-controls"><div class="eyebrow">Compound search</div><h2>Cari senyawa</h2>
      <form id="compoundForm" class="compound-form"><div class="field"><label for="compoundQuery">Nama senyawa</label><input id="compoundQuery" type="search" value="glucose" required></div>
      <button class="btn primary" id="compoundSubmit" type="submit">Ambil data PubChem</button></form>
      <p class="source-note">Permintaan dikirim ke layanan publik PubChem. Tidak diperlukan API key.</p>
    </aside><section class="card structure-panel" id="compoundResult">
      <div class="empty-state"><div class="empty-index">01</div><h3>Siap mencari struktur</h3><p>Data aktual akan dimuat setelah pencarian dijalankan.</p></div>
    </section></div>`;
}

async function searchCompound(query) {
  const button = $("#compoundSubmit");
  const output = $("#compoundResult");
  button.disabled = true;
  button.textContent = "Mengambil data...";
  output.innerHTML = `<div class="empty-state"><div class="empty-index">01</div><h3>Memuat PubChem</h3><p>Menagambil property record publik.</p></div>`;
  try {
    const record = await searchPubChem(query);
    const cid = record.CID;
    output.innerHTML = `<div class="structure-header"><div><div class="eyebrow">PubChem compound · CID ${escapeHtml(cid)}</div><h2>${escapeHtml(record.IUPACName || query)}</h2></div>
      <a class="btn" href="https://pubchem.ncbi.nlm.nih.gov/compound/${encodeURIComponent(cid)}" target="_blank" rel="noopener">Record asli</a></div>
      <div class="structure-content"><div class="structure-image"><img src="https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${encodeURIComponent(cid)}/PNG?image_size=300x300" alt="Struktur 2D ${escapeHtml(record.IUPACName || query)}"></div>
      <div class="property-grid"><div><small>Molecular formula</small><b>${escapeHtml(record.MolecularFormula || "—")}</b></div>
      <div><small>Molecular weight</small><b>${record.MolecularWeight ? `${format(Number(record.MolecularWeight), 5)} g/mol` : "—"}</b></div>
      <div><small>PubChem CID</small><b>${escapeHtml(cid)}</b></div></div></div>
      <div class="scope">Sumber: PubChem PUG REST. ${record.IUPACName ? "Nama IUPAC berasal dari record publik." : "IUPAC name tidak tersedia."} Nilai properti harus diverifikasi untuk penggunaan formal.</div>`;
  } catch (error) {
    output.innerHTML = `<div class="empty-state error-state"><div class="empty-index">ERR</div><h3>Data tidak tersedia</h3><p>${escapeHtml(error.message)}</p></div>`;
  } finally {
    button.disabled = false;
    button.textContent = "Ambil data PubChem";
  }
}

function library() {
  const history = readJson(storageKeys.history, []);
  return `${heading("Compound library", "Recent workspace", "Riwayat kalkulasi dan senyawa yang pernah ditelusuri pada perangkat ini.") }
    <div class="library-grid"><section class="card library-panel"><div class="eyebrow">Calculation history</div><h2>Recent calculations</h2>
      ${history.length ? history.slice(0, 12).map(item => `<div class="library-row"><div><b>${escapeHtml(item.title)}</b><small>${new Date(item.at).toLocaleString("id-ID")}</small></div><strong>${escapeHtml(item.value)} ${escapeHtml(item.unit)}</strong></div>`).join("") : `<div class="empty-state"><h3>Belum ada riwayat</h3><p>Jalankan kalkulator untuk membuat catatan lokal.</p></div>`}</section>
    <section class="card library-panel"><div class="eyebrow">Compound explorer</div><h2>Data provenance</h2><p class="library-copy">StoichLab tidak menyimpan atau membuat struktur molekul palsu. Struktur dan properti senyawa harus dimuat dari sumber publik yang ditelusuri oleh pengguna.</p><a class="btn" href="https://pubchem.ncbi.nlm.nih.gov/" target="_blank" rel="noopener">Kunjungi PubChem</a></section></div>`;
}

function research() {
  const studies = readJson(storageKeys.studies, []);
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

function parameterSweep({ moles, initialVolume, minimum, maximum, step }) {
  if ([moles, initialVolume, minimum, maximum, step].some(value => !Number.isFinite(value) || value < 0) || moles <= 0 || initialVolume <= 0 || step <= 0) {
    throw new Error("Parameter eksperimen tidak valid.");
  }
  if (maximum < minimum) throw new Error("Volume maksimum harus lebih besar atau sama dengan minimum.");
  const count = Math.floor((maximum - minimum) / step + 1e-10) + 1;
  if (count > 501) throw new Error("Gunakan interval lebih besar; maksimum 501 titik data.");
  return Array.from({ length: count }, (_, i) => {
    const added = minimum + i * step;
    const totalVolume = initialVolume + added;
    return { added, totalVolume, concentration: moles / (totalVolume / 1000) };
  });
}

function savedStudyRow(study) {
  return `<div class="saved-row"><div><b>${escapeHtml(study.title)}</b><small>${new Date(study.createdAt).toLocaleString("id-ID")} · ${study.data.length} points</small></div><button class="btn" data-load-study="${escapeHtml(study.id)}">Open</button></div>`;
}

function displayResearch(study) {
  if (!$("#researchOutput")) return;
  const first = study.data[0];
  const last = study.data.at(-1);
  $("#researchOutput").innerHTML = `<div class="eyebrow">Results workspace</div><h2>${escapeHtml(study.title)}</h2><p class="research-hypothesis">${escapeHtml(study.hypothesis)}</p>
    <div class="research-metrics"><div><small>Data points</small><b>${study.data.length}</b></div><div><small>Initial concentration</small><b>${format(first.concentration, 4)} M</b></div><div><small>Final concentration</small><b>${format(last.concentration, 4)} M</b></div></div>
    <div class="chart-wrap"><canvas id="researchChart" aria-label="Grafik parameter sweep"></canvas></div>
    <div class="scope">Prediksi model, bukan data pengukuran laboratorium. Konsentrasi berkurang terhadap volume larutan total.</div>
    <div class="form-actions"><button class="btn primary" id="saveStudy">Simpan studi</button><button class="btn" id="exportCSV">Ekspor CSV</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Pelarut</th><th>Volume total</th><th>Konsentrasi</th></tr></thead><tbody>${study.data.slice(0, 8).map(row => `<tr><td>${format(row.added)} mL</td><td>${format(row.totalVolume)} mL</td><td>${format(row.concentration, 6)} M</td></tr>`).join("")}</tbody></table></div>`;
  drawChart($("#researchChart"), study.data.map(row => ({ x: row.added, y: row.concentration })), "Added solvent (mL)", "Concentration (M)");
  $("#saveStudy").onclick = () => {
    const studies = readJson(storageKeys.studies, []);
    studies.unshift({ ...study, id: String(Date.now()), createdAt: new Date().toISOString() });
    writeJson(storageKeys.studies, studies.slice(0, 30));
    refreshSavedStudies();
    toast("Studi tersimpan pada perangkat ini.");
  };
  $("#exportCSV").onclick = () => exportCSV(study);
}

function refreshSavedStudies() {
  if (!$("#savedStudies")) return;
  const studies = readJson(storageKeys.studies, []);
  $("#savedStudies").innerHTML = studies.length ? studies.map(savedStudyRow).join("") : `<div class="empty-inline">Belum ada studi tersimpan.</div>`;
  bindSavedStudyButtons();
}

function exportCSV(study) {
  const rows = [["added_solvent_mL", "total_volume_mL", "concentration_mol_L"], ...study.data.map(row => [row.added, row.totalVolume, row.concentration])];
  const blob = new Blob(["\uFEFF" + rows.map(row => row.join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "stoichlab-study.csv";
  link.click();
  URL.revokeObjectURL(url);
  toast("CSV diekspor.");
}

function methods() {
  return `${heading("Scientific methods", "Methods & Sources", "Persamaan, asumsi, data provenance, dan batasan model yang digunakan.") }
    <div class="methods-grid">
      <article class="card method-card"><div class="eyebrow">01 / Molarity</div><h2>Molarity & Dilution</h2><p>Molaritas adalah mol zat terlarut dibagi volume larutan akhir. Dilusi mengasumsikan jumlah mol terlarut konstan.</p><a href="https://openstax.org/books/chemistry-2e/pages/3-3-molarity" target="_blank" rel="noopener">OpenStax Chemistry 2e</a></article>
      <article class="card method-card"><div class="eyebrow">02 / Stoichiometry</div><h2>Limiting Reagent</h2><p>Reaksi dibatasi oleh rasio terkecil antara jumlah mol dan koefisien reaksi. StoichLab tidak menyeimbangkan persamaan.</p><a href="https://openstax.org/books/chemistry-2e" target="_blank" rel="noopener">OpenStax Chemistry 2e</a></article>
      <article class="card method-card"><div class="eyebrow">03 / Provenance</div><h2>PubChem PUG REST</h2><p>Sifat senyawa dan struktur 2D diambil langsung dari record publik; respons luring tidak tersedia.</p><a href="https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest" target="_blank" rel="noopener">Official PUG REST docs</a></article>
      <article class="card method-card"><div class="eyebrow">04 / Boundary</div><h2>Educational model</h2><p>StoichLab tidak memodelkan koefisien aktivitas, ketidakpastian eksperimental, kinetika, atau ketidakidealan volume.</p><a href="https://ciaaw.org/" target="_blank" rel="noopener">Atomic weights reference</a></article>
    </div>
    <section class="card atomic-table"><div class="eyebrow">Atomic mass table</div><h2>Massa atom tersupport</h2><div class="table-wrap"><table class="data-table"><thead><tr><th>Symbol</th><th>g/mol</th><th>Symbol</th><th>g/mol</th></tr></thead><tbody>${[["H","C"],["N","O"],["Na","Cl"],["Mg","S"],["K","Ca"],["Fe","Cu"],["Zn","Br"],["Ag","I"],["P","Al"],["F","Si"]].map(([a,b]) => `<tr><td>${a}</td><td>${atomicMasses[a]}</td><td>${b}</td><td>${atomicMasses[b]}</td></tr>`).join("")}</tbody></table></div></section>
    <div class="scope"><b>Batas ilmiah.</b> StoichLab adalah alat komputasi edukasi, bukan instrumen laboratorium atau sistem keselamatan kimia.</div>`;
}

function render() {
  const renderers = { overview, explorer, calculators, lab, research, library, methods };
  $("#view").innerHTML = renderers[state.page]();
  $("#crumbName").textContent = routes[state.page];
  $$(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.page === state.page));
  bind();
  if (state.page === "lab") requestAnimationFrame(updateLab);
  if (state.page === "research" && state.study) displayResearch(state.study);
}

function navigate(page) {
  if (!routes[page]) return;
  state.page = page;
  document.body.classList.remove("menu-open");
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bind() {
  $$("[data-go]").forEach(element => element.addEventListener("click", () => navigate(element.dataset.go)));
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
  if ($("#researchForm")) $("#researchForm").addEventListener("submit", event => {
    event.preventDefault();
    try {
      const hypothesis = $("#study-hypothesis").value.trim();
      if (!hypothesis) throw new Error("Tuliskan hipotesis terlebih dahulu.");
      const data = parameterSweep({
        moles: Number($("#study-n").value),
        initialVolume: Number($("#study-v").value),
        minimum: Number($("#study-min").value),
        maximum: Number($("#study-max").value),
        step: Number($("#study-step").value)
      });
      state.study = {
        title: $("#study-title").value.trim() || "Untitled study",
        hypothesis,
        data
      };
      displayResearch(state.study);
      toast(`Eksperimen menghasilkan ${data.length} titik data.`);
    } catch (error) {
      toast(error.message, true);
    }
  });
  bindSavedStudyButtons();
}

function bindSavedStudyButtons() {
  $$("[data-load-study]").forEach(button => button.addEventListener("click", () => {
    const studies = readJson(storageKeys.studies, []);
    const study = studies.find(item => item.id === button.dataset.loadStudy);
    if (!study) return toast("Studi tidak ditemukan.", true);
    state.study = study;
    navigate("research");
  }));
}

function init() {
  $("#app").innerHTML = `<div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <a class="brand" href="#" data-go="overview"><span class="brand-mark">SL</span><span><strong>StoichLab</strong><small>COMPUTATIONAL CHEMISTRY</small></span></a>
      <div class="workspace-chip"><i>S</i><div><b>Scientific workspace</b><small>Local session</small></div></div>
      <nav aria-label="Navigasi utama">
        <div class="nav-label">WORKSPACE</div>
        <button class="nav-link active" data-page="overview"><span>01</span>Workspace</button>
        <button class="nav-link" data-page="explorer"><span>02</span>Molecular Explorer</button>
        <button class="nav-link" data-page="calculators"><span>03</span>Calculators</button>
        <button class="nav-link" data-page="lab"><span>04</span>Virtual Lab</button>
        <button class="nav-link" data-page="research"><span>05</span>Research Studio</button>
        <div class="nav-label">REFERENCE</div>
        <button class="nav-link" data-page="library"><span>06</span>Compound Library</button>
        <button class="nav-link" data-page="methods"><span>07</span>Methods & Sources</button>
      </nav>
      <div class="sidebar-footer"><div class="connection-state"><i></i> Core engine available <span class="user-label">v1.0</span></div></div>
    </aside>
    <div class="scrim" id="scrim"></div>
    <main class="main"><header class="topbar"><div class="crumb"><button class="icon-btn mobile-menu" id="menuBtn" aria-label="Buka menu">M</button><span>Workspace</span><em>/</em><b id="crumbName">Workspace</b></div>
      <div class="top-actions"><span class="local-pill"><i></i> LOCAL MODE</span></div></header>
      <div class="content" id="view"></div>
      <footer class="footer"><span>StoichLab · Educational scientific workspace</span><span>Transparent calculations · Local data</span></footer>
    </main>
  </div>`;
  $("#menuBtn").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  $("#scrim").addEventListener("click", () => document.body.classList.remove("menu-open"));
  $$(".nav-link").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
  $$(".brand").forEach(element => element.addEventListener("click", event => {
    event.preventDefault();
    navigate("overview");
  }));
  render();
}

document.addEventListener("DOMContentLoaded", init);
