// Commands from clicks and keys, applied to the world and the interface state: choose a tool, build on a
// plot, inspect a building and act on it, turn price dials, switch tabs and speed, open and close cards.

import { SPEEDS } from '../config.js';
import { build, demolish, dismissHand, hireHand, raiseStilts, setReserve, turnDial, upgrade } from '../sim/actions.js';
import { buildingAt } from '../sim/plot.js';

const TAB_ORDER = ['build', 'market', 'hands', 'ledger'];

/** The interface state that is not the world: screen, tab, tool, selection, hover, speed and the last toast. */
export function createUi() {
  return { screen: 'title', tab: 'build', tool: null, selected: null, hover: null, speed: 1, lastSpeed: 1, hits: [], toast: null, report: null };
}

function toast(ui, result, now) {
  ui.toast = { text: result.msg, ok: result.ok, until: now + 2.2 };
}

/** Apply one command. `game` holds the world state, the ui, and hooks to start a charter. Returns nothing. */
export function runCommand(game, command, now) {
  const { ui } = game;
  const state = game.state;
  const selected = ui.selected;
  switch (command.act) {
    case 'start':
      game.startCharter();
      return;
    case 'help':
      ui.returnTo = ui.screen === 'help' ? ui.returnTo : ui.screen;
      ui.screen = 'help';
      return;
    case 'close':
      if (ui.screen === 'report') {
        ui.screen = 'play';
        ui.speed = ui.lastSpeed || 1;
      } else if (ui.screen === 'help') ui.screen = ui.returnTo ?? 'title';
      return;
    case 'enter':
      if (ui.screen === 'title') game.startCharter();
      else if (ui.screen === 'report' || ui.screen === 'help') runCommand(game, { act: 'close' }, now);
      return;
    case 'cancel':
      if (ui.screen === 'help' || ui.screen === 'report') runCommand(game, { act: 'close' }, now);
      ui.tool = null;
      ui.selected = null;
      return;
    default:
  }
  if (ui.screen !== 'play') {
    if (ui.screen === 'help') runCommand(game, { act: 'close' }, now);
    return;
  }
  switch (command.act) {
    case 'tool':
      ui.tool = ui.tool === command.value ? null : command.value;
      ui.selected = null;
      ui.tab = 'build';
      break;
    case 'plot': {
      const { row, col } = command;
      if (ui.tool) {
        const result = build(state, state.rng, ui.tool, row, col);
        toast(ui, result, now);
        if (result.ok && !command.shift) ui.tool = null;
        if (result.ok) ui.selected = result.building.uid;
      } else {
        const b = buildingAt(state, row, col);
        ui.selected = b ? b.uid : null;
      }
      break;
    }
    case 'upgrade':
      if (command.uid ?? selected) toast(ui, upgrade(state, command.uid ?? selected), now);
      break;
    case 'stilts':
      if (command.uid ?? selected) toast(ui, raiseStilts(state, command.uid ?? selected), now);
      break;
    case 'hire':
      if (command.uid ?? selected) toast(ui, hireHand(state, state.rng, command.uid ?? selected), now);
      break;
    case 'dismiss':
      if (command.uid ?? selected) toast(ui, dismissHand(state, command.uid ?? selected), now);
      break;
    case 'demolish':
      if (command.uid ?? selected) {
        toast(ui, demolish(state, command.uid ?? selected), now);
        ui.selected = null;
      }
      break;
    case 'dial':
      toast(ui, turnDial(state, command.ware, command.dir), now);
      break;
    case 'reserve':
      toast(ui, setReserve(state, command.good, command.dir), now);
      break;
    case 'tab':
      ui.tab = command.value;
      break;
    case 'nextTab':
      ui.tab = TAB_ORDER[(TAB_ORDER.indexOf(ui.tab) + 1) % TAB_ORDER.length];
      break;
    case 'ledger':
    case 'market':
    case 'build':
    case 'hands':
      ui.tab = command.act;
      break;
    case 'speed':
      ui.speed = command.value;
      if (command.value > 0) ui.lastSpeed = command.value;
      break;
    case 'pause':
      if (ui.speed === 0) ui.speed = ui.lastSpeed || 1;
      else {
        ui.lastSpeed = ui.speed;
        ui.speed = 0;
      }
      break;
    case 'faster':
      ui.speed = Math.min(SPEEDS.length - 1, ui.speed + 1);
      ui.lastSpeed = ui.speed;
      break;
    case 'slower':
      ui.speed = Math.max(0, ui.speed - 1);
      break;
    default:
  }
}
