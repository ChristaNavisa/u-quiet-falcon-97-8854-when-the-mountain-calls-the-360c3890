// When the Mountain Calls — keyboard input: one key, one turn. Arrow keys and WASD
// move, g picks things up, x uses the goal, h eats herbs, . waits.

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

export function handleKey(game, key) {
  if (game.screen === 'title') {
    if (key === 'Enter' || key === ' ') game.start();
    return;
  }
  if (game.screen === 'end') {
    if (key === 'r' || key === 'R') game.restart();
    return;
  }
  if (game.screen === 'encounter') {
    if (key === '1' || key === '2' || key === '3') game.choose(key);
    return;
  }
  if (game.screen !== 'play') return;
  if (key in MOVES) {
    const [dx, dy] = MOVES[key];
    game.move(dx, dy);
    return;
  }
  if (key === '.') game.wait();
  if (key === 'g' || key === 'G') game.get();
  if (key === 'x' || key === 'X') game.use();
  if (key === 'h' || key === 'H') game.heal();
}
