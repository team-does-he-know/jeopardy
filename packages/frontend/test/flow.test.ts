import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameSession } from '../src/lib/flow.ts';
import { pickRandomBoard, BOARD_COLUMNS, BOARD_ROWS, type FactoidFile } from '../src/lib/data.ts';
import { createRng } from '@jeopardy/game-engine';

const file = JSON.parse(
  readFileSync(new URL('../static/data/factoids.json', import.meta.url), 'utf8'),
) as FactoidFile;

test('random board is 6 categories x 5 factoids at $200-$1000 with no Daily Doubles', () => {
  const data = pickRandomBoard(file, createRng(1));
  const round = data.rounds[0]!;
  assert.equal(round.categories.length, BOARD_COLUMNS);
  for (const c of round.categories) assert.equal(c.clues.length, BOARD_ROWS);
  assert.deepEqual(round.values, [200, 400, 600, 800, 1000]);
  assert.equal(round.dailyDoubles, 0);
  assert.equal(data.final, undefined);
});

test('different seeds give different boards', () => {
  const a = pickRandomBoard(file, createRng(1)).rounds[0]!.categories.map((c) => c.title);
  const b = pickRandomBoard(file, createRng(99)).rounds[0]!.categories.map((c) => c.title);
  assert.notDeepEqual(a, b);
});

test('ready-made board configs are picked as-is', () => {
  const cats = (file as { categories: { title: string; factoids: unknown[] }[] }).categories.slice(0, 6);
  const data = pickRandomBoard({ boards: [{ categories: cats as never }] });
  assert.deepEqual(data.rounds[0]!.categories.map((c) => c.title), cats.map((c) => c.title));
});

test('too few categories is a clear error', () => {
  assert.throws(() => pickRandomBoard({ categories: [] }), /at least 6 categories/);
});

test('whiteboard flow: board -> prize -> answer -> question -> board', () => {
  const s = GameSession.start(file, { rng: createRng(5) });
  assert.equal(s.routeFor(), '/board');

  s.pick(2, 0);
  assert.equal(s.routeFor(), '/prize/2/0');

  s.reveal();
  assert.equal(s.routeFor(), '/answer/2/0');

  assert.equal(s.judge(true), 200);
  assert.equal(s.score, 200);
  assert.equal(s.routeFor(), '/question/2/0');

  s.finishQuestion();
  assert.equal(s.routeFor(), '/board');

  s.pick(0, 3);
  s.reveal();
  assert.equal(s.judge(false), -800);
  assert.equal(s.score, -600);
});

test('a used clue cannot be picked again', () => {
  const s = GameSession.start(file, { rng: createRng(5) });
  s.pick(0, 0);
  s.judge(true);
  s.finishQuestion();
  assert.throws(() => s.pick(0, 0));
});

test('session survives a page refresh mid-clue', () => {
  const s = GameSession.start(file, { rng: createRng(5) });
  s.pick(1, 1);
  const restored = GameSession.restore(s.serialize())!;
  assert.equal(restored.routeFor(), '/prize/1/1');
  restored.reveal();
  restored.judge(true);
  assert.equal(restored.score, 400);
  assert.equal(GameSession.restore('not json'), null);
});

test('playing all 30 clues ends the game after the last Question screen', () => {
  const s = GameSession.start(file, { rng: createRng(5) });
  let expected = 0;
  for (let c = 0; c < 6; c++) {
    for (let r = 0; r < 5; r++) {
      assert.equal(s.isOver(), false);
      s.pick(c, r);
      s.reveal();
      const right = (c + r) % 2 === 0;
      s.judge(right);
      expected += (right ? 1 : -1) * (r + 1) * 200;
      if (c === 5 && r === 4) assert.equal(s.routeFor(), '/question/5/4');
      s.finishQuestion();
    }
  }
  assert.equal(s.isOver(), true);
  assert.equal(s.score, expected);
  assert.equal(s.routeFor(), '/board');
});
