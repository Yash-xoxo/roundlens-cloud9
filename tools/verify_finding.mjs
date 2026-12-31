import fs from 'node:fs';
import assert from 'node:assert/strict';
import { analyze } from '../src/analysis.js';
import { SERIES } from '../src/public-evidence.js';

const path = process.argv[2] ?? 'derived-data/flyquest-haven.json';
const data = JSON.parse(fs.readFileSync(path, 'utf8'));
const preMatch = ['2934538', '2934566', '2934574'];
const cloud9Match = '2972883';
const selected = (ids) => ({ ...data, rounds: data.rounds.filter((round) => ids.includes(round.matchId)) });
const filters = { team: 'FlyQuest Red', map: 'Haven', side: 'Attack', ability: 'turret' };
const discovery = analyze(selected(preMatch), filters);
const check = analyze(selected([cloud9Match]), filters);
assert.equal(discovery.top?.label, 'D5');
assert.equal(discovery.rounds.length, 40);
assert.equal(discovery.top.roundIds.size, 18);
assert.equal(check.rounds.length, 10);
assert.equal(check.cells.get(discovery.top.key)?.roundIds.size, 4);
for (const match of SERIES) {
  const result = analyze(selected([match.id]), filters);
  const actualCells = Object.fromEntries([...result.cells.values()].map(cell => [cell.label, cell.roundIds.size]).sort(([a], [b]) => a.localeCompare(b)));
  const publishedCells = Object.fromEntries(Object.entries(match.cells).sort(([a], [b]) => a.localeCompare(b)));
  assert.equal(result.rounds.length, match.rounds, `rounds for ${match.id}`);
  assert.deepEqual(actualCells, publishedCells, `cells for ${match.id}`);
}
console.log(JSON.stringify({
  discovery: { series: preMatch, zone: discovery.top.label, rounds: discovery.rounds.length, zoneRounds: discovery.top.roundIds.size },
  retrospectiveCheck: { series: cloud9Match, rounds: check.rounds.length, zoneRounds: check.cells.get(discovery.top.key).roundIds.size },
}, null, 2));
