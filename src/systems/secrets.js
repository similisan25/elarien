import { hasFlag } from './flags.js';
import { playSound } from '../core/audio.js';
import { fill } from '../ui/text.js';
import secretData from '../../data/secrets.json';
import texts from '../../data/texts.json';

const secrets = Object.entries(secretData).filter(([id]) => !id.startsWith('_'));

// Hidden things (Easter eggs, docs/secrets.md): each one counts as found once its flag is
// set, so they are saved with the flags. A hint appears when a new one is found.
export function createSecrets({ toast }) {
  const known = new Set();
  const isFound = ([, secret]) => hasFlag(secret.flag);

  return {
    // After loading a game: what was found before shows no hint.
    sync() {
      known.clear();
      secrets.filter(isFound).forEach(([id]) => known.add(id));
    },
    // Called every frame: shows a hint for every newly found secret.
    update() {
      for (const entry of secrets) {
        const [id, secret] = entry;
        if (known.has(id) || !isFound(entry)) continue;
        known.add(id);
        playSound('quest');
        toast.show(fill(texts.secrets.found, { name: secret.name, n: known.size, total: secrets.length }));
      }
    },
    // "3 von 5" for the pause menu.
    summary: () => fill(texts.secrets.count, { n: secrets.filter(isFound).length, total: secrets.length }),
  };
}
