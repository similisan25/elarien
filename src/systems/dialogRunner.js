import { hasFlag, setFlag, clearFlag, asList } from './flags.js';

// All dialogs from data/dialogs/*.json, by id. A file holds one dialog or a list of dialogs.
const files = import.meta.glob('../../data/dialogs/*.json', { eager: true, import: 'default' });
const dialogs = {};
for (const content of Object.values(files)) {
  for (const dialog of asList(content)) dialogs[dialog.id] = dialog;
}

// Does a condition such as { "flag": "x", "notFlag": "y", "character": "ana" } hold?
export function conditionMet(condition, characterId) {
  if (!condition) return true;
  if (!asList(condition.flag).every(hasFlag)) return false;
  if (asList(condition.notFlag).some(hasFlag)) return false;
  if (condition.character && condition.character !== characterId) return false;
  return true;
}

export const getDialog = (id) => dialogs[id] ?? null;

// First dialog in the list whose condition holds (lists are ordered: most specific first).
export function pickDialog(ids, characterId) {
  return ids.map((id) => dialogs[id]).find((d) => d && conditionMet(d.condition, characterId)) ?? null;
}

// Effects a line or a choice can have. Inventory, spells, quests, shops and cutscenes register
// themselves in `hooks` (e.g. hooks.give = (item, count) => ...). openShop and cutscene may
// return a promise: the dialog box hides and the dialog goes on once it is over.
export const hooks = {
  give: (item, count) => console.info(`[dialog] give ${count}x ${item}`),
  giveSpell: (spell) => console.info(`[dialog] give spell ${spell} (magic: step 8)`),
  startQuest: (quest) => console.info(`[dialog] start quest ${quest} (quests: step 12)`),
  openShop: (shop) => console.info(`[dialog] open shop ${shop}`),
  cutscene: (id) => console.info(`[dialog] cutscene ${id}`),
};

function applyEffects(entry) {
  asList(entry.setFlag).forEach(setFlag);
  asList(entry.clearFlag).forEach(clearFlag);
  if (entry.give) hooks.give(entry.give.item ?? entry.give, entry.give.count ?? 1);
  if (entry.giveSpell) hooks.giveSpell(entry.giveSpell);
  if (entry.startQuest) hooks.startQuest(entry.startQuest);
  if (entry.openShop) return hooks.openShop(entry.openShop);
  if (entry.cutscene) return hooks.cutscene(entry.cutscene);
  return null;
}

// Runs the effects; if one of them opens a window (shop), waits until it is closed.
async function applyAndWait(entry, box) {
  const wait = applyEffects(entry);
  if (wait?.then) {
    box.close();
    await wait;
  }
}

// Plays a dialog in the dialog box, line by line, following choices and "next" links.
// box: { say(speaker, portraitUrl, text, choiceTexts) -> Promise<choiceIndex|null> }
export async function runDialog(dialog, { box, characterId, portraitUrl }) {
  let current = dialog;
  while (current) {
    let next = null;
    const lines = current.lines.filter((line) => !line.only || line.only === characterId);
    for (const line of lines) {
      if (line.condition && !conditionMet(line.condition, characterId)) continue;
      const choices = line.choices?.filter((c) => conditionMet(c.condition, characterId));
      const picked = await box.say(current.speaker, portraitUrl, line.text, choices?.map((c) => c.text));
      await applyAndWait(line, box);
      if (line.next) next = line.next;
      if (choices && picked !== null) {
        await applyAndWait(choices[picked], box);
        if (choices[picked].next) next = choices[picked].next;
      }
      if (next) break;
    }
    current = next ? dialogs[next] : null;
  }
}
