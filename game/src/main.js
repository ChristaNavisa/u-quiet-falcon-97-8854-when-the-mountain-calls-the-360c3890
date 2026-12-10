// When the Mountain Calls — the game itself: state machine, turn loop and the glue
// between the world, the renderer and the keyboard. Screens: title, play,
// encounter, end. In ?shot= mode the game stages one scene and draws it once.

import { VIEW, START_SEED } from './config.js';
import { createWorld, stepPlayer, stepMonsters, pickUp, useGoal, resolveEncounter, monsterAt } from './world.js';
import { render } from './render.js';
import { handleKey } from './input.js';
import { stageShot } from './shots.js';

export class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = VIEW.width;
    this.canvas.height = VIEW.height;
    this.seed = seed ?? START_SEED;
    this.state = createWorld(this.seed);
    this.screen = 'title';
    this.encounterMonster = null;
    this.shot = null;
  }

  start() {
    this.screen = 'play';
    this.draw();
  }

  restart() {
    this.seed = this.seed + 1;
    this.state = createWorld(this.seed);
    this.screen = 'title';
    this.encounterMonster = null;
    this.draw();
  }

  draw() {
    render(this.ctx, this);
  }

  afterStep() {
    if (this.state.over) {
      this.screen = 'end';
      this.encounterMonster = null;
      this.draw();
      return;
    }
    // A monster that walked up beside the player opens an encounter.
    const pending = this.state.pendingEncounter;
    if (pending) {
      this.state.pendingEncounter = null;
      this.openEncounter(pending);
      return;
    }
    this.draw();
  }

  openEncounter(monster) {
    this.encounterMonster = monster;
    this.screen = 'encounter';
    this.draw();
  }

  move(dx, dy) {
    const event = stepPlayer(this.state, dx, dy);
    if (event === 'encounter') {
      const m = monsterAt(this.state, this.state.player.x, this.state.player.y);
      if (m) {
        this.openEncounter(m);
        return;
      }
    }
    if (event === 'picked') {
      pickUp(this.state);
    }
    if (event === 'goal') useGoal(this.state);
    if (event === 'victory' || event === 'dead') {
      this.screen = 'end';
      this.draw();
      return;
    }
    if (event === 'moved' || event === 'picked' || event === 'goal' || event === 'waited') {
      stepMonsters(this.state);
    }
    this.afterStep();
  }

  wait() {
    this.state.turn += 1;
    stepMonsters(this.state);
    this.afterStep();
  }

  get() {
    const got = pickUp(this.state);
    if (got) {
      this.state.turn += 1;
      stepMonsters(this.state);
    }
    this.afterStep();
  }

  use() {
    const result = useGoal(this.state);
    if (result !== 'nothing') {
      this.state.turn += 1;
      stepMonsters(this.state);
    }
    this.afterStep();
  }

  heal() {
    if (this.state.gear.herbs) {
      this.state.hp = Math.min(this.state.maxHp, this.state.hp + 6);
      this.state.gear.herbs = false;
      this.state.turn += 1;
      stepMonsters(this.state);
    }
    this.afterStep();
  }

  choose(key) {
    const monster = this.encounterMonster;
    if (!monster) {
      this.screen = 'play';
      this.draw();
      return;
    }
    const result = resolveEncounter(this.state, monster, key);
    this.encounterMonster = null;
    if (result === 'dead' || this.state.over) {
      this.screen = 'end';
      this.draw();
      return;
    }
    this.screen = 'play';
    stepMonsters(this.state);
    this.afterStep();
  }
}

function readQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    seed: Number(params.get('seed') ?? START_SEED) || START_SEED,
    shot: params.get('shot'),
  };
}

export function boot() {
  const canvas = document.getElementById('game');
  const { seed, shot } = readQuery();
  const game = new Game(canvas, seed);
  if (shot) {
    // Screenshot mode: stage one real scene and draw it once, no loop, no input.
    game.shot = shot;
    stageShot(shot, game);
    game.draw();
    document.title = `When the Mountain Calls — ${shot}`;
    return game;
  }
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    handleKey(game, event.key);
  });
  game.draw();
  return game;
}

if (typeof window !== 'undefined' && document.getElementById('game')) {
  boot();
}
