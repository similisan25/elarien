import { hasFlag, setFlag } from './flags.js';
import { fill } from '../ui/text.js';
import quests from '../../data/quests.json';
import texts from '../../data/texts.json';
import { playSound } from '../core/audio.js';

const t = texts.quests;
const startedFlag = (id) => `quest_${id}`;

// Which step of a quest is next: the first one whose "doneWhen" flag is not set yet.
// Equals steps.length when the quest is finished.
function stepIndex(quest) {
  const i = quest.steps.findIndex((step) => !hasFlag(step.doneWhen));
  return i < 0 ? quest.steps.length : i;
}

// Quests (design.md, section 11) live in data/quests.json and are kept as flags only:
// "quest_<id>" means started, each step is done when its "doneWhen" flag is set.
// So quests are saved and loaded together with the flags.
export function createQuestLog({ toast }) {
  const known = new Map(); // quest id -> step index last seen, to notice progress

  function start(id) {
    const quest = quests[id];
    if (!quest || hasFlag(startedFlag(id))) return;
    setFlag(startedFlag(id));
    known.set(id, stepIndex(quest));
    toast.show(fill(t.started, { title: quest.title }));
    playSound('quest');
  }

  // Remember the current state without messages (new game or loaded game).
  function sync() {
    known.clear();
    for (const [id, quest] of Object.entries(quests)) {
      if (hasFlag(startedFlag(id))) known.set(id, stepIndex(quest));
    }
  }

  // Called every frame: shows a message when a step or a whole quest gets done.
  function update() {
    for (const [id, before] of known) {
      const quest = quests[id];
      const now = stepIndex(quest);
      if (now === before) continue;
      known.set(id, now);
      if (now > before) playSound('quest');
      if (now > before && now >= quest.steps.length) toast.show(fill(t.finished, { title: quest.title }));
      else if (now > before) toast.show(fill(t.stepDone, { text: quest.steps[before].text }));
    }
  }

  // For the pause menu: [{ title, task, done }], open quests first.
  function entries() {
    const list = Object.entries(quests)
      .filter(([id]) => hasFlag(startedFlag(id)))
      .map(([, quest]) => {
        const i = stepIndex(quest);
        const done = i >= quest.steps.length;
        return { title: quest.title, task: done ? quest.doneText ?? '' : quest.steps[i].text, done };
      });
    return [...list.filter((q) => !q.done), ...list.filter((q) => q.done)];
  }

  return { start, sync, update, entries };
}
