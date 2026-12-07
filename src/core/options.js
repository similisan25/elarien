// Player settings (volume of music and sound effects), kept in the browser.
// Separate from the saved game, so a new game keeps them.
const KEY = 'elarien-options-v1';
const DEFAULTS = { music: 0.5, sounds: 0.7, muted: false };

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export const options = load();
const listeners = [];

// Changes one setting, stores it and tells everyone who listens (e.g. the music player).
export function setOption(name, value) {
  options[name] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(options));
  } catch {
    // Private mode or full storage: the setting just is not remembered.
  }
  listeners.forEach((listener) => listener(name, value));
}

export const onOptionChange = (listener) => listeners.push(listener);
