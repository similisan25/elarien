// Story flags: simple on/off markers such as "quest_ruine" (design.md, section 11).
const flags = new Set();

export function hasFlag(name) {
  return flags.has(name);
}

export function setFlag(name) {
  flags.add(name);
}

export function clearFlag(name) {
  flags.delete(name);
}

export function clearAllFlags() {
  flags.clear();
}

// Accepts a single flag name or a list of names.
export const asList = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
