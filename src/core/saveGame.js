// The saved game in the browser's local storage (design.md, section 14). One slot.
const KEY = 'elarien-save-v1';

export function hasSave() {
  return readSave() !== null;
}

export function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return data?.version === 1 ? data : null;
  } catch {
    return null; // storage blocked or broken data: behave as if there were no save
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, savedAt: new Date().toISOString(), ...data }));
    return true;
  } catch {
    return false;
  }
}
