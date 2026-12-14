// Monsoon Banner — boot, main loop, sound plumbing and screenshot mode.

import { Game } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { SoundBank } from './audio.js';
import { seedFromQuery } from './random.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = seedFromQuery(window.location.search);
const game = new Game(seed);
const sounds = new SoundBank();

const shotName = params.get('shot');
const shotMode = shotName ? setupShot(game, shotName) : false;

function syncStatus() {
  if (statusEl && statusEl.textContent !== game.status) statusEl.textContent = game.status;
}

if (!shotMode) {
  attachInput(canvas, game, {
    onFirstInput: () => sounds.ensure(),
    onAction: syncStatus,
    toggleMute: () => {
      game.muted = !game.muted;
      sounds.ensure();
      sounds.setMuted(game.muted);
      game.say(game.muted ? 'Sound muted.' : 'Sound on — rain and banners.');
    },
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    game.update(dt);
    while (game.sounds.length) sounds.play(game.sounds.shift());
    syncStatus();
  }
  // Screenshot scenes render at a fixed, seeded moment.
  render(ctx, game, shotMode ? game.time : game.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
