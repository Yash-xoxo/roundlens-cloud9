import { analyze, evidenceFor, BINS } from './analysis.js';
import { demo } from './demo.js';
import { summarizeSeries } from './public-evidence.js';

let data = demo;
let filters = { team: 'Aster', map: 'Meridian', ability: 'Tripwire', player: 'all', side: 'Defense' };
let current = null;
const $ = (id) => document.getElementById(id);
const fmt = (n) => new Intl.NumberFormat('en-US').format(n);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let realZone = 'D5';
function renderPublicEvidence() {
  const summary = summarizeSeries($('real-series').value);
  const maximum = Math.max(1, ...Object.values(summary.cells));
  $('real-grid').innerHTML = Array.from({ length: 36 }, (_, index) => {
    const zone = `${String.fromCharCode(65 + index % 6)}${Math.floor(index / 6) + 1}`;
    const count = summary.cells[zone] || 0;
    return `<button class="real-cell ${zone === realZone ? 'selected' : ''}" style="--density:${count / maximum}" data-zone="${zone}" aria-label="Zone ${zone}, ${count} rounds" aria-pressed="${zone === realZone}"><span>${zone}</span><strong>${count || '·'}</strong></button>`;
  }).join('');
  const count = summary.cells[realZone] || 0;
  $('real-zone-title').textContent = `Zone ${realZone}`;
  $('real-zone-count').textContent = `${count} / ${summary.rounds} attack rounds · ${summary.rounds ? Math.round(100 * count / summary.rounds) : 0}%`;
  $('real-zone-detail').textContent = `${summary.series.length} ${summary.series.length === 1 ? 'match' : 'matches'} in the selected scope. Buy-phase casts are excluded.`;
  document.querySelectorAll('.real-cell').forEach(button => button.addEventListener('click', () => { realZone = button.dataset.zone; renderPublicEvidence(); }));
}
$('real-series').addEventListener('change', renderPublicEvidence);
renderPublicEvidence();

function selectOptions(id, values, selected, allLabel) {
  const el = $(id);
  el.innerHTML = `<option value="all">${allLabel}</option>` + values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('');
  el.value = selected;
}

function refreshOptions() {
  selectOptions('team-filter', [...new Set(data.rounds.map((r) => r.team))].sort(), filters.team, 'All opponents');
  const maps = [...new Set(data.rounds.map((r) => r.map))].sort();
  if (!maps.includes(filters.map)) filters.map = maps[0] || 'all';
  selectOptions('map-filter', maps, filters.map, 'Choose a map');
  $('map-filter').querySelector('option[value="all"]').disabled = true;
  selectOptions('ability-filter', [...new Set(data.casts.map((c) => c.ability))].sort(), filters.ability, 'All abilities');
  selectOptions('player-filter', [...new Set(data.casts.map((c) => c.playerName).filter(Boolean))].sort(), filters.player, 'All players');
  $('side-filter').value = filters.side;
}

function insightText(a) {
  if (!a.top) return { title: 'No positional evidence', detail: 'Try another filter combination or import a larger analysis file.' };
  const pct = Math.round(a.topRate * 100);
  const scope = filters.ability === 'all' ? 'an ability' : filters.ability;
  return { title: `${pct}% of rounds show ${escapeHtml(scope)} in zone ${a.top.label}.`,
    detail: `${a.top.roundIds.size} of ${a.rounds.length} selected team/map/side rounds across ${a.matchCount} matches. ${a.top.casts.length} cast events in this zone.` };
}

function renderHeatmap(a) {
  const max = Math.max(1, ...[...a.cells.values()].map((cell) => cell.casts.length));
  $('heat-cells').innerHTML = Array.from({ length: BINS * BINS }, (_, i) => {
    const row = Math.floor(i / BINS), col = i % BINS;
    const cell = a.cells.get(`${row}-${col}`);
    const count = cell?.casts.length ?? 0;
    const intensity = count / max;
    return `<button class="heat-cell ${cell?.key === a.top?.key ? 'hot' : ''}" style="--intensity:${intensity}" title="Zone ${String.fromCharCode(65 + col)}${row + 1}: ${count} casts, ${cell?.roundIds.size ?? 0} rounds" aria-label="Zone ${String.fromCharCode(65 + col)}${row + 1}: ${count} casts" data-key="${row}-${col}"><span>${count || ''}</span></button>`;
  }).join('');
  $('map-title').textContent = filters.map === 'all' ? 'COMBINED VIEW' : filters.map.toUpperCase();
  $('position-note').textContent = `${a.casts.length} POSITIONS / ${a.rounds.length} ROUNDS`;
  document.querySelectorAll('.heat-cell').forEach((button) => button.addEventListener('click', () => renderLedger(a, a.cells.get(button.dataset.key) ?? null)));
}

function renderLedger(a, cell = a.top) {
  const rows = evidenceFor(a, cell);
  $('evidence-total').textContent = `${cell?.casts.length ?? 0} EVENTS`;
  $('evidence-table').innerHTML = rows.length ? rows.map(({cast, round}) => `<tr><td><strong>${escapeHtml(round?.matchId ?? 'Unknown')}</strong><small>ROUND ${round?.roundNumber ?? '—'}</small></td><td>${escapeHtml(cast.playerName ?? '—')}</td><td>${escapeHtml(cast.ability)}</td><td>${escapeHtml(round?.side ?? '—')}</td><td>${Math.round(cast.seconds)}s</td><td><span class="zone-chip">${cell.label}</span></td></tr>`).join('') : '<tr><td colspan="6" class="empty-table">No events in this view.</td></tr>';
}

function renderStability(a) {
  const byMatch = new Map();
  for (const round of a.rounds) {
    if (!byMatch.has(round.matchId)) byMatch.set(round.matchId, { id: round.matchId, date: round.matchDate || '', rounds: 0, zoneRounds: 0 });
    const item = byMatch.get(round.matchId);
    item.rounds++;
    if (a.top?.roundIds.has(round.id)) item.zoneRounds++;
  }
  const matches = [...byMatch.values()].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  $('stability-total').textContent = `${matches.length} MATCHES`;
  $('stability-bars').innerHTML = matches.length ? matches.map((match) => {
    const rate = Math.round(match.zoneRounds / match.rounds * 100);
    return `<div class="stability-item"><div><strong>${escapeHtml(match.id)}</strong><small>${escapeHtml(match.date || 'MATCH')}</small></div><div class="stability-track"><div style="width:${rate}%"></div></div><span>${match.zoneRounds} / ${match.rounds}</span><b>${rate}%</b></div>`;
  }).join('') : '<p class="stability-empty">No matches in the selected view.</p>';
}

function render() {
  current = analyze(data, filters);
  const a = current;
  $('cast-count').textContent = fmt(a.casts.length);
  $('round-count').textContent = fmt(a.rounds.length);
  $('map-count').textContent = fmt(a.mapCount);
  $('top-rate').textContent = a.top ? `${Math.round(a.topRate * 100)}%` : '—';
  $('top-rate-caption').textContent = a.top ? `${a.top.roundIds.size} / ${a.rounds.length} eligible rounds` : 'No events';
  renderHeatmap(a);
  const read = insightText(a);
  $('insight-body').innerHTML = `<span class="signal-label">HIGHEST FREQUENCY ZONE / ${a.top?.label ?? '—'}</span><h3>${read.title}</h3><p>${read.detail}</p><div class="quality-note"><strong>Interpretation</strong><span>Cast origin only. The denominator includes all selected team/map/side rounds, even when this ability was not used. This does not identify the ability's landing point or prove a counterstrategy.</span></div>`;
  $('add-brief').disabled = !a.top;
  const max = Math.max(1, ...Object.values(a.phaseCounts));
  $('phase-bars').innerHTML = Object.entries(a.phaseCounts).map(([phase, n]) => `<div class="phase-row"><span>${phase}</span><div class="bar-track"><div style="width:${n / max * 100}%"></div></div><strong>${n}</strong></div>`).join('');
  renderLedger(a);
  renderStability(a);
}

for (const [id, key] of [['team-filter','team'],['map-filter','map'],['ability-filter','ability'],['player-filter','player'],['side-filter','side']]) {
  $(id).addEventListener('change', (event) => { filters[key] = event.target.value; render(); });
}
$('reset-filters').addEventListener('click', () => { filters = { team:'all', map:'all', ability:'all', player:'all', side:'all' }; refreshOptions(); render(); });
$('add-brief').addEventListener('click', () => {
  const text = insightText(current);
  $('brief-empty').hidden = true;
  $('brief-content').hidden = false;
  $('brief-finding').innerHTML = `<span>${escapeHtml(data.sourceLabel)}</span><strong>${text.title}</strong><p>${text.detail}</p>`;
  $('coach-brief').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('brief-shortcut').addEventListener('click', () => $('coach-brief').scrollIntoView({ behavior: 'smooth', block: 'center' }));
$('clear-brief').addEventListener('click', () => { $('brief-empty').hidden = false; $('brief-content').hidden = true; $('counterplay').value = ''; });
$('print-brief').addEventListener('click', () => window.print());
$('import-button').addEventListener('click', () => $('local-file').click());
$('local-file').addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed.kind !== 'roundlens-analysis-v1' || !Array.isArray(parsed.rounds) || !Array.isArray(parsed.casts)) throw new Error('Unsupported analysis format');
    data = { ...parsed, sourceLabel: parsed.sourceLabel || file.name };
    filters = { team:'all', map:'all', ability:'all', player:'all', side:'all' };
    refreshOptions(); render();
    document.querySelector('.data-badge').innerHTML = '<span class="badge-dot"></span> LOCAL ANALYSIS LOADED';
    $('interactive-source').textContent = 'INTERACTIVE WORKSPACE / LOCAL ANALYSIS LOADED';
    $('source-footer').textContent = `${data.sourceLabel} is loaded locally in this browser. Do not publish licensed event exports.`;
  } catch (error) { window.alert(`Could not import file: ${error.message}`); }
  event.target.value = '';
});
refreshOptions();
render();
