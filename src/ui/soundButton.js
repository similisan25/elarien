import { el } from './dom.js';
import { options, setOption, onOptionChange } from '../core/options.js';
import soundOnUrl from '../../assets/custom/SoundOn.png';
import soundOffUrl from '../../assets/custom/SoundOff.png';
import texts from '../../data/texts.json';

// Speaker button in the corner of the screen: one click (or the M key) turns all sound
// off or on again. The volumes in the options stay as they are.
export function createSoundButton() {
  const icon = el('img', { className: 'sound-icon', alt: '' });
  const button = el('button', { className: 'menu-button sound-button' }, icon);

  function show() {
    icon.src = options.muted ? soundOffUrl : soundOnUrl;
    button.title = options.muted ? texts.sound.turnOn : texts.sound.turnOff;
  }
  const toggle = () => setOption('muted', !options.muted);

  // The click must not reach the game (it would swing the sword).
  button.addEventListener('mousedown', (e) => e.stopPropagation());
  button.addEventListener('click', () => {
    toggle();
    button.blur(); // so Space or Enter do not press it again
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) toggle();
  });
  onOptionChange(show);
  show();
  return button;
}
