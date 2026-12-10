// When the Mountain Calls — screenshot scenes. Each scene plays the real game forward
// from a fresh world with a simple autopilot (breadth-first pathfinding toward a
// target, scripted encounter choices), so every frame is what a short game really
// looks like and the same seed always gives the same frame.

import { MAP_COLS, MAP_ROWS } from './config.js';
import { tileAt, monsterAt } from './world.js';

function walkable(state, x, y, forMonster) {
  const tile = tileAt(state, x, y);
  if (tile === 'floor' || tile === 'door' || tile === 'water') return true;
  if (tile === 'chasm') return Boolean(state.gear.rope);
  void forMonster;
  return false;
}

// Breadth-first path from the player to (tx, ty). Monster tiles are blocked unless
// the target is a monster tile itself (the cover shot walks onto the wolf).
function bfsPath(state, tx, ty) {
  const start = state.player;
  const key = (x, y) => `${x},${y}`;
  const prev = new Map();
  const queue = [[start.x, start.y]];
  prev.set(key(start.x, start.y), null);
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) {
      const path = [];
      let cur = key(x, y);
      while (cur !== null) {
        const [cx, cy] = cur.split(',').map(Number);
        path.unshift([cx, cy]);
        cur = prev.get(cur);
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_COLS || ny >= MAP_ROWS) continue;
      if (prev.has(key(nx, ny))) continue;
      if (!walkable(state, nx, ny)) continue;
      const m = monsterAt(state, nx, ny);
      if (m && !(nx === tx && ny === ty)) continue;
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}

// One autopilot step toward (tx, ty). Returns false when there is no path.
function stepToward(game, tx, ty) {
  const state = game.state;
  if (game.screen === 'encounter' && game.encounterMonster) {
    game.choose(encounterChoice(game, game.encounterMonster));
    return true;
  }
  if (state.player.x === tx && state.player.y === ty) return true;
  const path = bfsPath(state, tx, ty);
  if (!path || path.length < 2) return false;
  const [nx, ny] = path[1];
  game.move(nx - state.player.x, ny - state.player.y);
  return true;
}

// What the autopilot picks in an encounter: a snare when it has one, else a fight.
function encounterChoice(game, monster) {
  const state = game.state;
  if (monster.kind === 'beast') return state.gear.spear ? '1' : '2';
  if (monster.kind === 'bat') return '2';
  if (state.snares > 0) return '2';
  return '1';
}

function walkTo(game, tx, ty, maxSteps) {
  for (let i = 0; i < (maxSteps ?? 400); i += 1) {
    if (game.state.over) return false;
    // An open encounter is settled before anything else: a walk that ends on an
    // encounter panel must never leave it open by returning on arrival first.
    if (game.screen === 'encounter' && game.encounterMonster) {
      game.choose(encounterChoice(game, game.encounterMonster));
      continue;
    }
    if (game.state.player.x === tx && game.state.player.y === ty) return true;
    if (!stepToward(game, tx, ty)) return false;
  }
  return game.state.player.x === tx && game.state.player.y === ty;
}

// Settle any encounter the staging walk left open, so the staged frame is the
// scene that was asked for, not the fight on the way there.
function settle(game) {
  for (let i = 0; i < 4 && game.screen === 'encounter' && game.encounterMonster; i += 1) {
    game.choose(encounterChoice(game, game.encounterMonster));
  }
}

function itemPos(state, kind, gear) {
  const it = state.items.find((i) => i.kind === kind && (gear === undefined || i.gear === gear));
  return it ? { x: it.x, y: it.y } : null;
}

function nearestWolf(state) {
  return state.monsters.find((m) => m.kind === 'wolf') ?? null;
}

// The full road to the quest: snare, clue, torch, cloak, rope, key, herbs, spear,
// then the goal. Each leg walks the real map with the real rules.
function playToQuest(game) {
  const state = game.state;
  const legs = [
    itemPos(state, 'gear', 'snare'),
    itemPos(state, 'clue'),
    itemPos(state, 'gear', 'torch'),
    itemPos(state, 'gear', 'cloak'),
    itemPos(state, 'gear', 'rope'),
    itemPos(state, 'gear', 'key'),
    itemPos(state, 'gear', 'herbs'),
    itemPos(state, 'gear', 'spear'),
    itemPos(state, 'goal'),
  ];
  for (const leg of legs) {
    if (!leg) continue;
    if (!walkTo(game, leg.x, leg.y)) return false;
    if (game.state.over) return false;
  }
  // Standing on the goal tile: use it (or fight the beast that guards it).
  if (game.screen === 'encounter' && game.encounterMonster) {
    game.choose(encounterChoice(game, game.encounterMonster));
  }
  if (!game.state.questDone) game.use();
  if (game.screen === 'encounter' && game.encounterMonster) {
    game.choose(encounterChoice(game, game.encounterMonster));
  }
  return game.state.questDone;
}

function walkHome(game) {
  const s = game.state;
  return walkTo(game, s.start.x, s.start.y, 600);
}

export function stageShot(name, game) {
  const state = game.state;
  game.screen = 'play';
  game.encounterMonster = null;
  if (name === 'cover') {
    // Walk onto the nearest Stonefang so its encounter panel opens: the shot that
    // shows the game's first-place measure, a real tactical choice.
    const wolf = nearestWolf(state);
    if (!wolf) return;
    for (let i = 0; i < 400; i += 1) {
      if (game.screen === 'encounter') return;
      if (game.state.over) return;
      const w = nearestWolf(state);
      if (!w) return;
      if (!stepToward(game, w.x, w.y)) return;
    }
    return;
  }
  if (name === 'quest') {
    // Walk to the clue stone and read it: the HUD shows the true clue.
    const clue = itemPos(state, 'clue');
    if (!clue) return;
    walkTo(game, clue.x, clue.y);
    settle(game);
    return;
  }
  if (name === 'return') {
    // Play the whole road, finish the quest, then walk back into Wind Gap: the
    // pass has changed behind the player, rockfall and all.
    if (!playToQuest(game)) return;
    const mid = { x: 45, y: 17 };
    walkTo(game, mid.x, mid.y);
    settle(game);
    return;
  }
  if (name === 'end') {
    // Play the whole road and walk all the way home: the victory screen.
    if (!playToQuest(game)) return;
    walkHome(game);
    settle(game);
    return;
  }
  // Any other name: a plain play frame.
}
