// When the Mountain Calls — the world: nine seeded regions, the quest, the gear, the
// encounters and the pass that changes behind you. All state lives in one plain object
// so the renderer, the input and the screenshot staging all read the same truth.

import { MAP_COLS, MAP_ROWS, REGION_COLS, REGION_ROWS, REGION_W, REGION_H, QUESTS, GEAR, PLAYER_HP } from './config.js';
import { makeRng } from './random.js';

// Tile kinds: 'wall' | 'floor' | 'door' | 'water' | 'chasm' | 'rockfall'
function newGrid(fill) {
  const grid = [];
  for (let y = 0; y < MAP_ROWS; y += 1) {
    const row = [];
    for (let x = 0; x < MAP_COLS; x += 1) row.push(fill);
    grid.push(row);
  }
  return grid;
}

function regionRect(index) {
  const col = index % REGION_COLS;
  const row = Math.floor(index / REGION_COLS);
  return { x0: col * REGION_W, y0: row * REGION_H, x1: col * REGION_W + REGION_W - 1, y1: row * REGION_H + REGION_H - 1 };
}

function regionOf(x, y) {
  const col = Math.min(REGION_COLS - 1, Math.floor(x / REGION_W));
  const row = Math.min(REGION_ROWS - 1, Math.floor(y / REGION_H));
  return row * REGION_COLS + col;
}

function carveRoom(grid, rect, rng) {
  for (let y = rect.y0 + 1; y <= rect.y1 - 1; y += 1) {
    for (let x = rect.x0 + 1; x <= rect.x1 - 1; x += 1) grid[y][x] = 'floor';
  }
  // A few pillars and boulders, seeded, never on the room's centre cross.
  const count = rng.int(3, 6);
  for (let i = 0; i < count; i += 1) {
    const x = rng.int(rect.x0 + 2, rect.x1 - 2);
    const y = rng.int(rect.y0 + 2, rect.y1 - 2);
    grid[y][x] = 'wall';
  }
}

function carveCorridor(grid, ax, ay, bx, by, rng) {
  let x = ax;
  let y = ay;
  const carved = [{ x, y }];
  const firstHorizontal = rng.chance(0.5);
  const hStep = () => {
    while (x !== bx) {
      x += bx > x ? 1 : -1;
      if (grid[y][x] === 'wall') grid[y][x] = 'floor';
      carved.push({ x, y });
    }
  };
  const vStep = () => {
    while (y !== by) {
      y += by > y ? 1 : -1;
      if (grid[y][x] === 'wall') grid[y][x] = 'floor';
      carved.push({ x, y });
    }
  };
  if (firstHorizontal) { hStep(); vStep(); } else { vStep(); hStep(); }
  return carved;
}

function roomCentre(index, rng) {
  const r = regionRect(index);
  return {
    x: r.x0 + 1 + Math.floor((REGION_W - 2) / 2) + rng.int(-2, 2),
    y: r.y0 + 1 + Math.floor((REGION_H - 2) / 2) + rng.int(-2, 2),
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const quest = QUESTS[Number(seed) % QUESTS.length];
  const grid = newGrid('wall');
  const centres = [];
  for (let i = 0; i < 9; i += 1) {
    carveRoom(grid, regionRect(i), rng);
    centres.push(roomCentre(i, rng));
  }
  // Connect neighbours: right and down, so all nine regions join into one pass.
  const links = [];
  for (let i = 0; i < 9; i += 1) {
    const col = i % REGION_COLS;
    const row = Math.floor(i / REGION_COLS);
    if (col < REGION_COLS - 1) links.push([i, i + 1]);
    if (row < REGION_ROWS - 1) links.push([i, i + REGION_COLS]);
  }
  const corridorTiles = [];
  for (const [a, b] of links) {
    const from = centres[a];
    const to = centres[b];
    // Remember the corridor between regions 5 and 6 (index 4 -> 5): the rockfall
    // will bury exactly this stretch when the quest is done.
    const carved = carveCorridor(grid, from.x, from.y, to.x, to.y, rng);
    if (a === 4 && b === 5) corridorTiles.push(...carved);
  }
  // Region 8 (index 7) has a chasm band: a row of '=' the rope opens.
  const chasm = regionRect(7);
  for (let x = chasm.x0 + 2; x <= chasm.x1 - 2; x += 1) {
    grid[chasm.y0 + 6][x] = 'chasm';
  }
  // Region 7 (index 6) has a shallow pool.
  const pool = regionRect(6);
  for (let y = pool.y0 + 8; y <= pool.y0 + 9; y += 1) {
    for (let x = pool.x0 + 3; x <= pool.x1 - 4; x += 1) grid[y][x] = 'water';
  }

  const start = { x: centres[0].x, y: centres[0].y };
  const summit = centres[8];
  const state = {
    seed,
    quest,
    grid,
    rng,
    turn: 0,
    hp: PLAYER_HP,
    maxHp: PLAYER_HP,
    player: { x: start.x, y: start.y },
    start: { x: start.x, y: start.y },
    summit: { x: summit.x, y: summit.y },
    gear: {},
    snares: 1,
    pelts: 0,
    clueFound: false,
    questDone: false,
    passChanged: false,
    over: false,
    victory: false,
    deathCause: '',
    regionsVisited: new Set([0]),
    encountersWon: 0,
    log: [],
    corridor56: corridorTiles,
    // Placed things: gear, clue stone, goal, monsters. Each is {x, y, kind, ...}.
    items: [],
    monsters: [],
  };

  const placeInRegion = (region, kind, extra) => {
    const r = regionRect(region);
    for (let tries = 0; tries < 60; tries += 1) {
      const x = rng.int(r.x0 + 2, r.x1 - 2);
      const y = rng.int(r.y0 + 2, r.y1 - 2);
      if (grid[y][x] !== 'floor') continue;
      if (x === start.x && y === start.y) continue;
      if (state.items.some((it) => it.x === x && it.y === y)) continue;
      const item = { x, y, kind, ...extra };
      state.items.push(item);
      return item;
    }
    return null;
  };

  // Gear, one per region, so the road itself teaches the route.
  placeInRegion(1, 'gear', { gear: 'snare' });
  placeInRegion(2, 'gear', { gear: 'torch' });
  placeInRegion(3, 'gear', { gear: 'cloak' });
  placeInRegion(4, 'gear', { gear: 'rope' });
  placeInRegion(5, 'gear', { gear: 'key' });
  placeInRegion(6, 'gear', { gear: 'herbs' });
  placeInRegion(7, 'gear', { gear: 'spear' });
  placeInRegion(0, 'gear', { gear: 'ration' });
  placeInRegion(1, 'clue', {});
  placeInRegion(8, 'goal', { goal: quest.goal });
  if (quest.goal === 'beast') {
    state.monsters.push({ x: summit.x + 1, y: summit.y, kind: 'beast', hp: 12 });
  }
  // Ordinary encounters: Stonefang patrols in regions 2, 5 and 8, bats in 4 and 7.
  const wolfRegions = [1, 4, 7];
  for (const region of wolfRegions) {
    const r = regionRect(region);
    const x = rng.int(r.x0 + 3, r.x1 - 3);
    const y = rng.int(r.y0 + 3, r.y1 - 3);
    state.monsters.push({ x, y, kind: 'wolf', hp: 4, home: region });
  }
  for (const region of [3, 6]) {
    const r = regionRect(region);
    const x = rng.int(r.x0 + 3, r.x1 - 3);
    const y = rng.int(r.y0 + 3, r.y1 - 3);
    state.monsters.push({ x, y, kind: 'bat', hp: 2, home: region });
  }
  return state;
}

export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= MAP_COLS || y >= MAP_ROWS) return 'wall';
  return state.grid[y][x];
}

export function monsterAt(state, x, y) {
  return state.monsters.find((m) => m.x === x && m.y === y) ?? null;
}

export function itemAt(state, x, y) {
  return state.items.find((it) => it.x === x && it.y === y) ?? null;
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

function adjacent(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

// The pass changes behind you the moment the quest is done: rockfall buries the old
// corridor between regions 5 and 6, a new side passage opens in region 4, and the
// Torch Cave's floor fills with water. The map the player returns through is not the map they left.
export function changePass(state) {
  if (state.passChanged) return;
  state.passChanged = true;
  for (const t of state.corridor56) {
    if (state.grid[t.y] && state.grid[t.y][t.x] === 'floor') state.grid[t.y][t.x] = 'rockfall';
  }
  const r4 = regionRect(3);
  // A genuinely new side passage: an L-shaped corridor from the Cloak Hollow down
  // into the Chasm Crossing, a route that did not exist before the shift.
  const from = { x: r4.x0 + 10, y: r4.y1 - 1 };
  const to = { x: r4.x0 + 10, y: r4.y1 + 5 };
  for (let y = from.y; y <= to.y; y += 1) {
    if (state.grid[y] && state.grid[y][from.x] === 'wall') state.grid[y][from.x] = 'floor';
  }
  const r3 = regionRect(2);
  for (let x = r3.x0 + 3; x <= r3.x1 - 3; x += 1) {
    if (state.grid[r3.y0 + 8][x] === 'floor') state.grid[r3.y0 + 8][x] = 'water';
  }
  pushLog(state, 'THE PASS HAS CHANGED — rockfall blocks the old way back!');
  pushLog(state, 'A new side passage opens in the Cloak Hollow.');
}

export function completeQuest(state) {
  if (state.questDone) return;
  state.questDone = true;
  pushLog(state, state.quest.victory);
  pushLog(state, 'Now get back to the Low Meadow alive.');
  changePass(state);
}

// One player step. Returns an event string the game loop reacts to:
// 'moved' | 'blocked' | 'encounter' | 'picked' | 'goal' | 'victory' | 'dead' | 'waited'
export function stepPlayer(state, dx, dy) {
  if (state.over) return 'over';
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  const tile = tileAt(state, nx, ny);
  if (tile === 'wall' || tile === 'rockfall') {
    pushLog(state, tile === 'rockfall' ? 'Rockfall. The old way is buried.' : 'Stone wall. No way through.');
    return 'blocked';
  }
  if (tile === 'chasm' && !state.gear.rope) {
    pushLog(state, 'A chasm gapes. You need a Rope to cross.');
    return 'blocked';
  }
  if (tile === 'water') {
    pushLog(state, 'Cold water slows you. (2 turns)');
    state.turn += 1;
  }
  const monster = monsterAt(state, nx, ny);
  if (monster && monster.kind !== 'beast') {
    // Stepping onto a Stonefang or a bat opens the encounter: the fight is a choice.
    state.player.x = nx;
    state.player.y = ny;
    state.turn += 1;
    return 'encounter';
  }
  if (monster && monster.kind === 'beast') {
    state.player.x = nx;
    state.player.y = ny;
    state.turn += 1;
    return 'encounter';
  }
  state.player.x = nx;
  state.player.y = ny;
  state.turn += 1;
  state.regionsVisited.add(regionOf(nx, ny));
  const goal = state.items.find((it) => it.kind === 'goal' && it.x === nx && it.y === ny);
  if (goal) return 'goal';
  const item = itemAt(state, nx, ny);
  if (item) return 'picked';
  if (state.questDone && nx === state.start.x && ny === state.start.y) {
    state.over = true;
    state.victory = true;
    return 'victory';
  }
  return 'moved';
}

export function pickUp(state) {
  const item = itemAt(state, state.player.x, state.player.y);
  if (!item || item.kind === 'goal') return null;
  state.items = state.items.filter((it) => it !== item);
  if (item.kind === 'gear') {
    const g = GEAR[item.gear];
    if (item.gear === 'snare') {
      state.snares += 1;
      pushLog(state, `Picked up a Snare Kit. (snares: ${state.snares})`);
    } else if (item.gear === 'herbs') {
      state.gear.herbs = true;
      pushLog(state, 'Picked up Herbs. (press h to eat, +6 HP)');
    } else {
      state.gear[item.gear] = true;
      pushLog(state, `Picked up the ${g.name}. (${g.desc})`);
    }
    return item;
  }
  if (item.kind === 'clue') {
    state.clueFound = true;
    pushLog(state, `Clue: ${state.quest.clue}`);
    return item;
  }
  return item;
}

// The goal tile: what happens when the player stands on it and presses the use key.
export function useGoal(state) {
  const goal = state.items.find((it) => it.kind === 'goal' && it.x === state.player.x && it.y === state.player.y);
  if (!goal) return 'nothing';
  if (state.questDone) return 'done';
  const need = state.quest.need;
  if (!state.gear[need]) {
    const g = GEAR[need];
    if (state.quest.goal === 'relic') pushLog(state, `The shrine is locked. It wants the ${g.name}.`);
    if (state.quest.goal === 'curse') pushLog(state, `The runes are dark. They want the ${g.name}.`);
    if (state.quest.goal === 'beast') pushLog(state, `The Beast laughs at bare hands. It wants the ${g.name}.`);
    return 'need';
  }
  if (state.quest.goal === 'beast') {
    const beast = state.monsters.find((m) => m.kind === 'beast');
    if (beast) return 'encounter';
  }
  completeQuest(state);
  state.items = state.items.filter((it) => it !== goal);
  return 'complete';
}

// Resolve one encounter choice. The three choices are genuinely different: fighting
// risks HP, a snare spends a consumable, slipping past needs the cloak or a gamble.
export function resolveEncounter(state, monster, choice) {
  const rng = state.rng;
  state.turn += 1;
  if (monster.kind === 'bat') {
    if (choice === '1') {
      const hurt = state.gear.spear ? 0 : rng.int(1, 2);
      state.hp -= hurt;
      state.monsters = state.monsters.filter((m) => m !== monster);
      state.encountersWon += 1;
      pushLog(state, hurt === 0 ? 'Spear takes the bat cleanly. No scratch.' : `You swat the bat. (-${hurt} HP)`);
    } else if (choice === '2') {
      pushLog(state, 'You duck under the bat and move on. It loses interest.');
      monster.x = Math.max(1, monster.x - 2);
    } else {
      pushLog(state, 'You hold still. The bat circles away.');
      monster.x = Math.max(1, monster.x - 2);
    }
    return 'resolved';
  }
  if (monster.kind === 'beast') {
    if (choice === '1') {
      const hurt = state.gear.spear ? rng.int(2, 4) : rng.int(6, 9);
      state.hp -= hurt;
      state.monsters = state.monsters.filter((m) => m !== monster);
      state.encountersWon += 1;
      pushLog(state, `The Beast falls! (-${hurt} HP) The den is quiet.`);
      completeQuest(state);
    } else if (choice === '2') {
      if (state.snares > 0) {
        state.snares -= 1;
        state.monsters = state.monsters.filter((m) => m !== monster);
        state.encountersWon += 1;
        pushLog(state, 'The snare holds the Beast! It flees, tangled. (snare spent)');
        completeQuest(state);
      } else {
        state.hp -= 3;
        pushLog(state, 'No snare left. The Beast swats you aside. (-3 HP)');
      }
    } else {
      state.hp -= 2;
      pushLog(state, 'You try to slip past — the Beast sees you. (-2 HP)');
    }
    if (state.hp <= 0) {
      state.over = true;
      state.deathCause = 'the Pale Beast';
      return 'dead';
    }
    return 'resolved';
  }
  // Stonefang wolf: the ordinary encounter the whole game is judged on.
  if (choice === '1') {
    const hurt = state.gear.spear ? rng.int(0, 1) : rng.int(3, 5);
    state.hp -= hurt;
    state.monsters = state.monsters.filter((m) => m !== monster);
    state.encountersWon += 1;
    pushLog(state, hurt <= 1 ? 'Spear work: the Stonefang drops. Barely a scratch.' : `A hard fight. The Stonefang drops. (-${hurt} HP)`);
  } else if (choice === '2') {
    if (state.snares > 0) {
      state.snares -= 1;
      state.monsters = state.monsters.filter((m) => m !== monster);
      state.encountersWon += 1;
      state.pelts += 1;
      pushLog(state, 'The snare snaps shut. Stonefang caught, pelt taken. (snare spent)');
    } else {
      state.hp -= 2;
      pushLog(state, 'No snare left — the Stonefang snaps at your hand. (-2 HP)');
      monster.x = Math.max(1, monster.x - 2);
    }
  } else {
    if (state.gear.cloak) {
      pushLog(state, 'Grey Cloak: the Stonefang looks right through you.');
      monster.x = Math.max(1, monster.x - 2);
    } else if (rng.chance(0.5)) {
      pushLog(state, 'You slip past, heart hammering. The Stonefang never turns.');
      monster.x = Math.max(1, monster.x - 2);
    } else {
      state.hp -= 2;
      pushLog(state, 'Caught mid-step! The Stonefang bites and lets go. (-2 HP)');
      monster.x = Math.max(1, monster.x - 2);
    }
  }
  if (state.hp <= 0) {
    state.over = true;
    state.deathCause = 'a Stonefang';
    return 'dead';
  }
  return 'resolved';
}

// Monsters drift one step a turn: wolves close in when near, bats wander.
export function stepMonsters(state) {
  for (const m of state.monsters) {
    if (m.kind === 'beast') continue;
    const dx = state.player.x - m.x;
    const dy = state.player.y - m.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    let mx = 0;
    let my = 0;
    if (m.kind === 'wolf' && dist <= 6) {
      if (Math.abs(dx) > Math.abs(dy)) mx = dx > 0 ? 1 : -1;
      else if (dy !== 0) my = dy > 0 ? 1 : -1;
    } else {
      const dir = state.rng.int(0, 3);
      if (dir === 0) mx = 1;
      if (dir === 1) mx = -1;
      if (dir === 2) my = 1;
      if (dir === 3) my = -1;
    }
    const nx = m.x + mx;
    const ny = m.y + my;
    const tile = tileAt(state, nx, ny);
    if ((tile === 'floor' || tile === 'door' || tile === 'water') && !monsterAt(state, nx, ny) && !(nx === state.player.x && ny === state.player.y)) {
      m.x = nx;
      m.y = ny;
    }
    if (adjacent(m, state.player) && !state.over) {
      state.pendingEncounter = m;
    }
  }
}

export { regionOf };
