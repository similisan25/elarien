// Music and sound effects (design.md, section 13).
// Browsers only allow sound after the first click or key press, so nothing plays before
// that; the wanted music starts as soon as it is allowed.
import files from 'virtual:audio-files';
import audioList from '../../data/audio.json';
import { options, onOptionChange } from './options.js';

const FADE_SECONDS = 1.2;

let context = null; // Web Audio, for short sound effects
let effectsGain = null;
const buffers = new Map(); // sound name -> decoded sound

// --- Sound effects ---

async function loadSound(name, { file }) {
  try {
    const response = await fetch(files[file]);
    buffers.set(name, await context.decodeAudioData(await response.arrayBuffer()));
  } catch (error) {
    console.warn(`Sound "${name}" could not be loaded`, error);
  }
}

// Plays a short sound from data/audio.json ("sounds"), e.g. playSound('hit').
// pitch: a little variety, e.g. 0.1 plays it between 10 % lower and 10 % higher.
// rate: a fixed playback speed (higher = a higher note); pitch: a little random change.
export function playSound(name, { volume = 1, pitch = 0, rate = 1 } = {}) {
  const buffer = buffers.get(name);
  if (!buffer || options.muted || options.sounds <= 0) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * pitch);
  const gain = context.createGain();
  gain.gain.value = volume * (audioList.sounds[name].volume ?? 1);
  source.connect(gain).connect(effectsGain);
  source.start();
}

// --- Music: one track at a time, softly crossfaded ---

let wantedTrack = null; // the track that should be playing (even before sound is allowed)
let current = null; // { track, element, level } level 0..1 is the fade
const fading = []; // tracks that fade out

function startTrack(track) {
  const url = files[audioList.music[track]];
  if (!url) return console.warn(`Unknown music "${track}"`);
  const element = new Audio(url);
  element.loop = true;
  element.volume = 0;
  element.play().catch(() => {});
  current = { track, element, level: 0 };
}

// Switches to another track (a key of "music" in data/audio.json). null = silence.
export function playMusic(track) {
  if (track === wantedTrack) return;
  wantedTrack = track;
  if (!context) return; // not allowed yet: starts on the first click or key
  if (current) fading.push(current);
  current = null;
  if (track) startTrack(track);
}

export const currentMusic = () => wantedTrack;

// Smooth fades, a few times per second; independent of the game loop.
setInterval(() => {
  const step = 0.05 / FADE_SECONDS;
  if (current) current.level = Math.min(1, current.level + step);
  for (let i = fading.length - 1; i >= 0; i--) {
    const track = fading[i];
    track.level -= step;
    if (track.level <= 0) {
      track.element.pause();
      fading.splice(i, 1);
    }
  }
  for (const track of [current, ...fading]) {
    if (track) track.element.volume = options.muted ? 0 : Math.max(0, track.level) * options.music;
  }
}, 50);

// --- Starting sound after the first click or key press ---

function unlock() {
  if (context) return;
  context = new AudioContext();
  effectsGain = context.createGain();
  effectsGain.gain.value = options.muted ? 0 : options.sounds;
  effectsGain.connect(context.destination);
  Object.entries(audioList.sounds).forEach(([name, sound]) => loadSound(name, sound));
  if (wantedTrack) startTrack(wantedTrack);
  window.removeEventListener('pointerdown', unlock);
  window.removeEventListener('keydown', unlock);
}
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

onOptionChange(() => {
  if (effectsGain) effectsGain.gain.value = options.muted ? 0 : options.sounds;
});
