import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, evidenceFor, zoneOf } from '../src/analysis.js';
import { demo } from '../src/demo.js';
import { summarizeSeries } from '../src/public-evidence.js';

test('zone boundaries stay within the six by six grid', () => {
  assert.equal(zoneOf({ x: 0, y: 0 }).label, 'A1');
  assert.equal(zoneOf({ x: 1, y: 1 }).label, 'F6');
  assert.equal(zoneOf({ x: -0.3, y: 1.5 }).label, 'A6');
});

test('round denominator is not reduced to rounds with the selected ability', () => {
  const data = {
    rounds: [
      { id: 'r1', team: 'A', map: 'M', side: 'Defense', matchId: 's1' },
      { id: 'r2', team: 'A', map: 'M', side: 'Defense', matchId: 's1' },
      { id: 'r3', team: 'A', map: 'M', side: 'Defense', matchId: 's1' },
    ],
    casts: [
      { roundId: 'r1', ability: 'Trip', x: .1, y: .1, seconds: 9 },
      { roundId: 'r1', ability: 'Trip', x: .1, y: .1, seconds: 12 },
      { roundId: 'r2', ability: 'Smoke', x: .1, y: .1, seconds: 43 },
    ],
  };
  const result = analyze(data, { team: 'A', map: 'M', side: 'Defense', ability: 'Trip' });
  assert.equal(result.rounds.length, 3);
  assert.equal(result.casts.length, 2);
  assert.equal(result.top.roundIds.size, 1);
  assert.equal(result.topRate, 1 / 3);
  assert.deepEqual(result.phaseCounts, { Early: 2, Mid: 0, Late: 0 });
});

test('demo fixture has a synthetic, nonempty insight', () => {
  const result = analyze(demo, { team: 'Aster', map: 'Meridian', side: 'Defense', ability: 'Tripwire' });
  assert.ok(result.top);
  assert.ok(result.rounds.length > 0);
  assert.ok(result.topRate > 0 && result.topRate <= 1);
});

test('an empty selected heatmap cell has no evidence', () => {
  const result = analyze(demo, { team: 'Aster', map: 'Meridian', side: 'Defense', ability: 'Tripwire' });
  assert.ok(evidenceFor(result).length > 0);
  assert.deepEqual(evidenceFor(result, null), []);
});

test('public aggregates preserve pre-match and Cloud9 comparison', () => {
  const previous = summarizeSeries('before');
  const cloud9 = summarizeSeries('cloud9');
  const all = summarizeSeries('all');
  assert.equal(previous.rounds, 40);
  assert.equal(previous.cells.D5, 18);
  assert.equal(cloud9.rounds, 10);
  assert.equal(cloud9.cells.D5, 4);
  assert.equal(all.rounds, 50);
  assert.equal(all.cells.D5, 22);
});
