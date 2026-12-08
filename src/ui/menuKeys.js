import { wasPressed } from '../core/input.js';
import { openRingMenu } from './ringMenu.js';
import { openInventoryWindow } from './inventoryWindow.js';
import { openPauseMenu } from './pauseMenu.js';
import { openOptionsWindow } from './optionsWindow.js';

// The keys that open a window during play: R ring menu, I inventory, Esc pause menu.
// setMenu(window | null) is told which window is open (null once it is closed again).
// Returns the window it opened, or null.
export function openMenuByKey({ alive, inventory, spellbook, hotkeys, player, numbers, camera, quests, secrets, setMenu }) {
  const onClose = () => setMenu(null);
  if (alive && wasPressed('KeyR')) return openRingMenu({ inventory, spellbook, hotkeys, player, numbers, camera, onClose });
  if (alive && wasPressed('KeyI')) return openInventoryWindow({ inventory, spellbook, player, numbers, onClose });
  if (!wasPressed('Escape')) return null;
  const onOptions = () => setMenu(openOptionsWindow({ onClose }));
  return openPauseMenu({ entries: quests.entries(), secrets: secrets.summary(), onClose, onOptions });
}
