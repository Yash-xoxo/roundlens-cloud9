// Fully synthetic fixture. Names, rounds, and locations are invented for UI development.
function rng(seed) { let state = seed >>> 0; return () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296); }
const random = rng(20261229);
const clamp = (n) => Math.max(0.02, Math.min(0.98, n));
const rounds = [];
const casts = [];
const teams = ['Aster', 'Northline'];
const maps = ['Meridian', 'Foundry'];
const abilities = ['Tripwire', 'Recon pulse', 'Smoke screen'];
for (const team of teams) for (const map of maps) for (let match = 1; match <= 3; match++) {
  for (let roundNumber = 1; roundNumber <= 18; roundNumber++) {
    const id = `${team}-${map}-${match}-${roundNumber}`;
    const side = roundNumber <= 9 ? 'Defense' : 'Attack';
    rounds.push({ id, team, map, matchId: `${team}-${map}-${match}`, matchDate: `2026-11-${String(match * 7).padStart(2, '0')}`, roundNumber, side });
    for (let i = 0; i < 2; i++) {
      const ability = abilities[(roundNumber + i) % abilities.length];
      const clustered = team === 'Aster' && map === 'Meridian' && side === 'Defense' && ability === 'Tripwire' && random() < 0.82;
      const center = clustered ? [0.24, 0.35] : [random(), random()];
      casts.push({ id: `${id}-${i}`, roundId: id, ability,
        playerName: i === 0 ? `${team} Anchor` : `${team} Flex`,
        x: clamp(center[0] + (random() - 0.5) * 0.08),
        y: clamp(center[1] + (random() - 0.5) * 0.08),
        seconds: Math.round(8 + random() * 84) });
    }
  }
}
export const demo = { kind: 'roundlens-analysis-v1', sourceType: 'synthetic', sourceLabel: 'Synthetic demo fixture', rounds, casts };
