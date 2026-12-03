// Boot and the one loop. The canvas is a 1280x720 logical stage scaled to the window. The title runs a
// live attract-mode town played by the autopilot; a new charter starts a fresh world. Each frame advances
// the simulation by real time times the speed dial, in whole two-minute steps, then draws the plot, the
// strip, the panel, the chart and any card on top. A finished moon opens the Moon Ledger and pauses.
//
// ?seed=N fixes the tides, events and crowds. ?shot=cover|title|crisis|ledger stages a screenshot scene
// (real play driven forward by the autopilot) and paints it once.

import { MINUTES_PER_SECOND, SPEEDS, STEP_MINUTES, VIEW } from './config.js';
import { autopilotStep, autopilotTune } from './autopilot.js';
import { advance, createState } from './sim/world.js';
import { dayHighWater } from './sim/tide.js';
import { drawChart } from './render/chart.js';
import { drawPanel } from './render/panel.js';
import { drawScene } from './render/scene.js';
import { drawHelp, drawMoonLedger, drawNotice, drawTitle, drawToast } from './render/screens.js';
import { drawStrip } from './render/strip.js';
import { createInput } from './ui/input.js';
import { createUi, runCommand } from './ui/commands.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) >>> 0;
const shot = params.get('shot');

function fit() {
  const ratio = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const w = Math.floor(VIEW.width * scale);
  const h = Math.floor(VIEW.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
  canvas.width = Math.floor(w * ratio);
  canvas.height = Math.floor(h * ratio);
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
}

/** Draw one frame of the game for a world, an interface state and an animation time in seconds. */
export function paint(state, ui, t, now) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ui.hits = [];
  const hw = dayHighWater(state.day, state.surgeOf).height;
  drawScene(ctx, state, ui, t, hw);
  drawChart(ctx, state);
  drawPanel(ctx, state, ui);
  drawStrip(ctx, state, ui);
  if (ui.screen === 'play') {
    drawNotice(ctx, state);
    drawToast(ctx, ui, now);
  }
  if (ui.screen !== 'play') ui.hits = [];
  if (ui.screen === 'title') drawTitle(ctx, ui, t);
  else if (ui.screen === 'help') drawHelp(ctx, ui);
  else if (ui.screen === 'report' && ui.report) drawMoonLedger(ctx, ui, ui.report);
}

function attractWorld() {
  const state = createState(seed + 101);
  for (let h = 0; h < 24 * 5 + 8; h += 1) {
    autopilotStep(state, 9);
    advance(state, 60);
  }
  return state;
}

function runShot(name) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function frame() {
    paint(scene.state, scene.ui, scene.t, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  const ui = createUi();
  const game = {
    ui,
    state: attractWorld(),
    startCharter() {
      game.state = createState(seed);
      ui.screen = 'play';
      ui.tab = 'build';
      ui.tool = 'stall';
      ui.selected = null;
      ui.speed = 1;
      status.textContent = 'New charter. 900 marks and six empty terraces. Build a Fish Stall on a green plot.';
    },
  };
  let carry = 0;
  let last = performance.now();
  const now = () => performance.now() / 1000;

  createInput(canvas, {
    hover(slot) {
      ui.hover = slot;
    },
    click(x, y) {
      for (let i = ui.hits.length - 1; i >= 0; i -= 1) {
        const hit = ui.hits[i];
        if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) {
          runCommand(game, hit, now());
          return;
        }
      }
      if (ui.screen === 'play' && ui.hover) runCommand(game, { act: 'plot', row: ui.hover.row, col: ui.hover.col }, now());
    },
    command(command) {
      if (ui.screen === 'title' && command.key === 'h') runCommand(game, { act: 'help' }, now());
      else if (command.act === 'help') runCommand(game, { act: 'help' }, now());
      else runCommand(game, command, now());
    },
  });

  function frame(time) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (time - last) / 1000);
    last = time;
    const state = game.state;
    if (ui.screen === 'title') {
      autopilotStep(state, 12);
      autopilotTune(state);
      carry += dt * MINUTES_PER_SECOND * 2;
    } else if (ui.screen === 'play') carry += dt * MINUTES_PER_SECOND * SPEEDS[ui.speed];
    const steps = Math.floor(carry / STEP_MINUTES);
    if (steps > 0) {
      carry -= steps * STEP_MINUTES;
      advance(state, steps * STEP_MINUTES);
    }
    if (state.pendingReport !== undefined && state.pendingReport !== null) {
      if (ui.screen === 'play') {
        ui.report = state.ledger.moons[state.pendingReport];
        ui.lastSpeed = ui.speed || ui.lastSpeed;
        ui.speed = 0;
        ui.screen = 'report';
        status.textContent = `Moon Ledger: ${ui.report.name}, profit ${Math.round(ui.report.profit)} marks.`;
      }
      state.pendingReport = null;
    }
    paint(state, ui, time / 1000, time / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ui.screen === 'play' && ui.speed > 0) runCommand(game, { act: 'pause' }, now());
  });
  status.textContent = 'Saltmark. Press Enter or click New Charter.';
  requestAnimationFrame(frame);
}

fit();
window.addEventListener('resize', fit);
if (shot) runShot(shot);
else runGame();
