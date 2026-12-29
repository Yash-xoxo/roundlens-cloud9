export const BINS = 6;

export function zoneOf(cast) {
  const col = Math.min(BINS - 1, Math.max(0, Math.floor(Number(cast.x) * BINS)));
  const row = Math.min(BINS - 1, Math.max(0, Math.floor(Number(cast.y) * BINS)));
  return { col, row, key: `${row}-${col}`, label: `${String.fromCharCode(65 + col)}${row + 1}` };
}

export function filterAnalysis(data, filters) {
  const rounds = data.rounds.filter((round) =>
    (filters.team === 'all' || round.team === filters.team) &&
    (filters.map === 'all' || round.map === filters.map) &&
    (filters.side === 'all' || round.side === filters.side));
  const roundIds = new Set(rounds.map((round) => round.id));
  const casts = data.casts.filter((cast) => roundIds.has(cast.roundId) &&
    (filters.ability === 'all' || cast.ability === filters.ability) &&
    (!filters.player || filters.player === 'all' || cast.playerName === filters.player) &&
    Number.isFinite(Number(cast.x)) && Number.isFinite(Number(cast.y)));
  return { rounds, casts };
}

export function analyze(data, filters) {
  const { rounds, casts } = filterAnalysis(data, filters);
  const roundById = new Map(rounds.map((round) => [round.id, round]));
  const cells = new Map();
  const phaseCounts = { Early: 0, Mid: 0, Late: 0 };
  for (const cast of casts) {
    const zone = zoneOf(cast);
    if (!cells.has(zone.key)) cells.set(zone.key, { ...zone, casts: [], roundIds: new Set() });
    const cell = cells.get(zone.key);
    cell.casts.push(cast);
    cell.roundIds.add(cast.roundId);
    const phase = cast.seconds < 30 ? 'Early' : cast.seconds < 70 ? 'Mid' : 'Late';
    phaseCounts[phase]++;
  }
  const ranked = [...cells.values()].sort((a, b) => b.roundIds.size - a.roundIds.size || b.casts.length - a.casts.length || a.key.localeCompare(b.key));
  const top = ranked[0] ?? null;
  const topRate = rounds.length && top ? top.roundIds.size / rounds.length : 0;
  const matchCount = new Set(rounds.map((round) => round.matchId)).size;
  const mapCount = new Set(rounds.map((round) => round.map)).size;
  return { rounds, casts, cells, top, topRate, matchCount, mapCount, phaseCounts, roundById };
}

export function evidenceFor(analysis, cell = analysis.top, limit = 9) {
  return cell ? [...cell.casts].sort((a, b) => a.seconds - b.seconds).slice(0, limit).map((cast) => ({ cast, round: analysis.roundById.get(cast.roundId) })) : [];
}
