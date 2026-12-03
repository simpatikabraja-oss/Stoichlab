export const storageKeys = {
  studies: "stoichlab.studies.v1",
  history: "stoichlab.history.v1",
  compounds: "stoichlab.compounds.v1",
  lastCompound: "stoichlab.last-compound.v1"
};

export function readJson(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : JSON.parse(stored) ?? fallback;
  } catch (error) {
    console.error(`[StoichLab] Unable to read local data "${key}".`, error);
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`[StoichLab] Unable to save local data "${key}".`, error);
    return false;
  }
}
