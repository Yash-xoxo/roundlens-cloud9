// Small, aggregate round counts from the documented four-series hackathon finding.
// These values do not include raw events, player paths, or source data files.
export const SERIES = [
  { id: '2934538', date: '2026-05-06', label: 'vs SEN Otters', rounds: 15, cells: { D5: 7, C5: 4 } },
  { id: '2934566', date: '2026-05-30', label: 'vs Ghost Gaming', rounds: 13, cells: { D5: 4, C5: 2, E3: 1 } },
  { id: '2934574', date: '2026-06-04', label: 'vs Shopify Rebellion Gold', rounds: 12, cells: { D5: 7, C5: 4 } },
  { id: '2972883', date: '2026-07-20', label: 'vs Cloud9 GC', rounds: 10, cells: { C5: 3, D5: 4, A4: 1, D3: 1 } },
];

export function summarizeSeries(selection) {
  const series = selection === 'before' ? SERIES.slice(0, 3)
    : selection === 'cloud9' ? SERIES.slice(3)
      : selection === 'all' ? SERIES
        : SERIES.filter(s => s.id === selection);
  const cells = {};
  for (const match of series) for (const [zone, rounds] of Object.entries(match.cells)) {
    cells[zone] = (cells[zone] || 0) + rounds;
  }
  return { series, cells, rounds: series.reduce((sum, match) => sum + match.rounds, 0) };
}
