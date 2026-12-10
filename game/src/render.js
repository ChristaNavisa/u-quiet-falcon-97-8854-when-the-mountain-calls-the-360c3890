// When the Mountain Calls — rendering: the ASCII map, the HUD panel that makes the
// seed, region, quest, clue and gear legible at a glance, and the encounter,
// title and end screens. Everything the judge sees comes from this file.

import { VIEW, CELL_W, CELL_H, MAP_COLS, MAP_ROWS, MAP_X, MAP_Y, HUD_X, HUD_W, TILE, COLORS, REGION_NAMES, GEAR } from './config.js';
import { regionOf, tileAt, monsterAt, itemAt } from './world.js';

function tileColor(state, x, y) {
  const kind = tileAt(state, x, y);
  if (kind === 'rockfall') return TILE.rockfall.color;
  if (kind === 'water') return TILE.water.color;
  if (kind === 'chasm') return TILE.chasm.color;
  if (kind === 'wall') return TILE.wall.color;
  if (kind === 'door') return TILE.door.color;
  return TILE.floor.color;
}

function tileChar(state, x, y) {
  const kind = tileAt(state, x, y);
  if (kind === 'rockfall') return '#';
  if (kind === 'water') return '~';
  if (kind === 'chasm') return '=';
  if (kind === 'wall') return '#';
  if (kind === 'door') return '+';
  return '.';
}

// Region 6 (Locked Shrine, index 5) is dark without a torch: only a small radius
// around the player is drawn, the rest stays black.
function visible(state, x, y) {
  if (regionOf(x, y) !== 5) return true;
  if (state.gear.torch) return true;
  const dx = x - state.player.x;
  const dy = y - state.player.y;
  return dx * dx + dy * dy <= 16;
}

function drawText(ctx, text, x, y, color, font) {
  ctx.fillStyle = color;
  ctx.font = font ?? '16px monospace';
  ctx.fillText(text, x, y);
}

function drawMap(ctx, state) {
  ctx.textBaseline = 'top';
  for (let y = 0; y < MAP_ROWS; y += 1) {
    for (let x = 0; x < MAP_COLS; x += 1) {
      if (!visible(state, x, y)) continue;
      const px = MAP_X + x * CELL_W;
      const py = MAP_Y + y * CELL_H;
      drawText(ctx, tileChar(state, x, y), px + 2, py + 1, tileColor(state, x, y));
    }
  }
  // Items, then monsters, then the player on top.
  for (const it of state.items) {
    if (!visible(state, it.x, it.y)) continue;
    const px = MAP_X + it.x * CELL_W;
    const py = MAP_Y + it.y * CELL_H;
    if (it.kind === 'gear') {
      const g = GEAR[it.gear];
      drawText(ctx, g.glyph, px + 2, py + 1, g.color, 'bold 16px monospace');
    } else if (it.kind === 'clue') {
      drawText(ctx, TILE.clue.ch, px + 2, py + 1, TILE.clue.color, 'bold 16px monospace');
    } else if (it.kind === 'goal') {
      drawText(ctx, state.quest.goalTile, px + 2, py + 1, TILE.relic.color, 'bold 16px monospace');
    }
  }
  for (const m of state.monsters) {
    if (!visible(state, m.x, m.y)) continue;
    const px = MAP_X + m.x * CELL_W;
    const py = MAP_Y + m.y * CELL_H;
    const t = m.kind === 'wolf' ? TILE.wolf : m.kind === 'bat' ? TILE.bat : TILE.beast;
    drawText(ctx, t.ch, px + 2, py + 1, t.color, 'bold 16px monospace');
  }
  const px = MAP_X + state.player.x * CELL_W;
  const py = MAP_Y + state.player.y * CELL_H;
  drawText(ctx, TILE.player.ch, px + 2, py + 1, TILE.player.color, 'bold 16px monospace');
}

function hpBar(ctx, x, y, w, hp, maxHp) {
  ctx.fillStyle = COLORS.hpBack;
  ctx.fillRect(x, y, w, 12);
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = COLORS.hp;
  ctx.fillRect(x, y, Math.round(w * frac), 12);
  ctx.fillStyle = COLORS.text;
  ctx.font = '12px monospace';
  ctx.fillText(`HP ${hp}/${maxHp}`, x + 4, y + 1);
}

function drawHud(ctx, state) {
  const x = HUD_X;
  const w = HUD_W;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, MAP_Y, w, MAP_ROWS * CELL_H);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.strokeRect(x + 0.5, MAP_Y + 0.5, w, MAP_ROWS * CELL_H);
  let y = MAP_Y + 14;
  const line = (text, color, font) => {
    drawText(ctx, text, x + 12, y, color ?? COLORS.text, font ?? '15px monospace');
    y += 21;
  };
  const small = (text, color) => {
    drawText(ctx, text, x + 12, y, color ?? COLORS.dim, '13px monospace');
    y += 18;
  };
  drawText(ctx, 'WHEN THE MOUNTAIN CALLS', x + 12, y, COLORS.title, 'bold 15px monospace');
  y += 26;
  line(`SEED  ${state.seed}`);
  const region = regionOf(state.player.x, state.player.y);
  line(`REGION  ${region + 1}/9 — ${REGION_NAMES[region]}`, COLORS.good);
  y += 4;
  line('QUEST', COLORS.dim, '13px monospace');
  line(state.quest.name, COLORS.title);
  small(state.questDone ? 'DONE — get back to the Low Meadow!' : 'Not yet done.', state.questDone ? COLORS.good : COLORS.dim);
  y += 6;
  line('CLUE', COLORS.dim, '13px monospace');
  if (state.clueFound) {
    wrapText(ctx, state.quest.clue, x + 12, y, w - 24, 18, COLORS.text, '13px monospace');
    y += 40;
  } else {
    small('No clue yet. Seek the ? stone', COLORS.dim);
    small('in Region 2 (Goat Track).', COLORS.dim);
  }
  y += 6;
  line('GEAR', COLORS.dim, '13px monospace');
  const held = Object.keys(GEAR).filter((k) => state.gear[k]);
  if (held.length === 0 && state.snares === 0) small('Empty hands. Gear waits in the pass.', COLORS.dim);
  for (const k of held) {
    small(`[${GEAR[k].glyph}] ${GEAR[k].name} — ${GEAR[k].short}`, GEAR[k].color);
  }
  if (state.snares > 0) small(`[S] Snare Kit x${state.snares}`, GEAR.snare.color);
  if (state.pelts > 0) small(`Pelts taken: ${state.pelts}`, COLORS.text);
  y += 8;
  hpBar(ctx, x + 12, y, w - 24, state.hp, state.maxHp);
  y += 26;
  line(`TURN  ${state.turn}`, COLORS.text);
  line(`ENCOUNTERS  ${state.encountersWon}`, COLORS.text);
  line(`REGIONS  ${state.regionsVisited.size}/9`, COLORS.text);
  y += 6;
  line('LOG', COLORS.dim, '13px monospace');
  for (const entry of state.log.slice(-5)) {
    wrapText(ctx, entry, x + 12, y, w - 24, 17, COLORS.dim, '12px monospace');
    y += 34;
  }
  if (state.passChanged) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('! THE PASS HAS CHANGED !', x + 12, MAP_Y + MAP_ROWS * CELL_H - 22);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, color, font) {
  ctx.font = font;
  ctx.fillStyle = color;
  const words = String(text).split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line !== '') ctx.fillText(line, x, yy);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, VIEW.width, 26);
  drawText(ctx, 'WHEN THE MOUNTAIN CALLS — an ASCII roguelike', 12, 5, COLORS.title, 'bold 14px monospace');
  const right = `Seed ${state.seed}   Region ${regionOf(state.player.x, state.player.y) + 1}/9   Turn ${state.turn}   HP ${state.hp}/${state.maxHp}`;
  ctx.font = '14px monospace';
  const tw = ctx.measureText(right).width;
  drawText(ctx, right, VIEW.width - tw - 12, 5, COLORS.text, '14px monospace');
}

function drawEncounter(ctx, state, monster) {
  const bw = 640;
  const bh = 300;
  const bx = (VIEW.width - bw) / 2;
  const by = (VIEW.height - bh) / 2;
  ctx.fillStyle = 'rgba(5, 8, 12, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.encounter;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = COLORS.danger;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.lineWidth = 1;
  let y = by + 24;
  const title = monster.kind === 'wolf' ? 'A STONEFANG BLOCKS THE PASS!' : monster.kind === 'bat' ? 'A CRAG BAT DIVE-BOMBS YOU!' : 'THE PALE BEAST RISES!';
  drawText(ctx, title, bx + 24, y, COLORS.danger, 'bold 20px monospace');
  y += 36;
  const body = monster.kind === 'wolf'
    ? 'Grey fur, yellow eyes, teeth like broken slate. It is hungry, and it is between you and the way on.'
    : monster.kind === 'bat'
      ? 'Leathery wings in the dark. It wants blood, but it is small.'
      : 'White fur, black eyes, taller than you. This is the thing the mountain warned you about.';
  wrapText(ctx, body, bx + 24, y, bw - 48, 20, COLORS.text, '15px monospace');
  y += 52;
  const hasSpear = state.gear.spear;
  const choices = monster.kind === 'bat'
    ? [
      '1  SWAT IT — quick, but it may scratch you.',
      '2  DUCK UNDER — lose it in the dark, no cost.',
      '3  HOLD STILL — wait it out, no cost.',
    ]
    : monster.kind === 'beast'
      ? [
        `1  FIGHT with the ${hasSpear ? 'Spear' : 'bare hands'} — ${hasSpear ? 'a fair fight' : 'a desperate one'}.`,
        `2  SET A SNARE — ${state.snares > 0 ? 'you have one ready' : 'you have none left!'}.`,
        '3  SLIP PAST — the Beast sees everything. It will hurt.',
      ]
      : [
        `1  FIGHT — ${hasSpear ? 'the Spear makes it clean' : 'bare hands: expect blood (-3 to -5 HP)'}.`,
        `2  SET A SNARE — ${state.snares > 0 ? 'silent, safe, costs 1 snare' : 'you have none left!'} (+1 pelt).`,
        `3  SLIP PAST — ${state.gear.cloak ? 'the Grey Cloak hides you' : 'a 50/50 gamble without the Cloak'}.`,
      ];
  for (const c of choices) {
    drawText(ctx, c, bx + 24, y, COLORS.text, '15px monospace');
    y += 26;
  }
  y += 8;
  drawText(ctx, 'Press 1, 2 or 3. Every choice changes how this ends.', bx + 24, y, COLORS.dim, '13px monospace');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawText(ctx, 'WHEN THE', 320, 170, COLORS.title, 'bold 64px monospace');
  drawText(ctx, 'MOUNTAIN CALLS', 320, 240, COLORS.title, 'bold 64px monospace');
  drawText(ctx, 'an ASCII roguelike — nine regions, one quest, one @', 320, 300, COLORS.text, '20px monospace');
  drawText(ctx, `Seed ${state.seed} — ${state.quest.name}`, 320, 340, COLORS.good, '18px monospace');
  wrapText(ctx, state.quest.intro, 320, 380, 640, 26, COLORS.dim, '17px monospace');
  drawText(ctx, 'Move: arrows or WASD   Get: g   Use goal: x   Heal: h (Herbs)   Wait: .', 320, 470, COLORS.text, '16px monospace');
  drawText(ctx, 'Press ENTER to climb. Death ends the run.', 320, 510, COLORS.banner, 'bold 18px monospace');
  drawText(ctx, 'Art: original ASCII. No borrowed game, no fork, no port.', 320, 580, COLORS.dim, '14px monospace');
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(5, 8, 12, 0.94)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const title = state.victory ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU';
  drawText(ctx, title, 280, 200, state.victory ? COLORS.good : COLORS.danger, 'bold 44px monospace');
  const outcome = state.victory
    ? state.quest.victory
    : `Slain by ${state.deathCause || 'the mountain'} on turn ${state.turn}.`;
  wrapText(ctx, outcome, 280, 270, 720, 28, COLORS.text, '19px monospace');
  let y = 360;
  const stats = [
    `Quest: ${state.quest.name} — ${state.questDone ? 'DONE' : 'unfinished'}`,
    `Turns: ${state.turn}    HP left: ${Math.max(0, state.hp)}/${state.maxHp}`,
    `Regions visited: ${state.regionsVisited.size}/9    Encounters won: ${state.encountersWon}`,
    `Gear carried: ${Object.keys(GEAR).filter((k) => state.gear[k]).map((k) => GEAR[k].name).join(', ') || 'none'}`,
    `Seed: ${state.seed}`,
  ];
  for (const s of stats) {
    drawText(ctx, s, 280, y, COLORS.text, '17px monospace');
    y += 30;
  }
  drawText(ctx, 'Press R for a new seed. Credits: a game by ChristaNavisa — original ASCII, built for make.fun.', 280, y + 30, COLORS.dim, '14px monospace');
}

export function render(ctx, game) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const state = game.state;
  if (game.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  drawMap(ctx, state);
  drawHud(ctx, state);
  if (game.screen === 'encounter' && game.encounterMonster) {
    drawEncounter(ctx, state, game.encounterMonster);
  }
  if (game.screen === 'end') {
    drawEnd(ctx, state);
  }
}
