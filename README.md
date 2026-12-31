# RoundLens

A tactical scouting desk for the Cloud9 x JetBrains Sky's The Limit Hackathon 2026, Category 1. The prototype visualizes **ability cast origins**, shows the round denominator behind each tendency, and turns a finding into a printable coach brief.

**[Live demo](https://yash-xoxo.github.io/roundlens-cloud9/)** · [Video](https://youtu.be/u2mVuMxU3xw) · [Scouting finding](FINDINGS.md) · [Devpost submission draft](SUBMISSION_DRAFT.md)

## Current status

The interactive evidence explorer contains a small set of **real aggregate round counts** from the [GRID/Cloud9 finding](FINDINGS.md), backed by a local, reproducible exporter. It allows judges to compare previous matches with the Cloud9 GC match without downloading the event files. The separate full scouting workspace defaults to **synthetic data**. The event-level export stays on the participant's machine. The application does not infer where an ability landed.

## Run

Requirements: Python 3 for the local static server, Node.js for tests.

```bash
cd roundlens
python3 -m http.server 4173
```

Open `http://localhost:4173`. Run `node --test tests/*.test.js` to test the analysis layer.

## Reproduce the local GRID analysis

After joining the hackathon, clone the [official starter repository](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter) as a sibling of `roundlens/`. Follow its license and keep all source and derived data local. Set up the Python dependency in a virtual environment:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python tools/export_grid.py --series 2934538 2934566 2934574 2972883 --team 'FlyQuest Red' --map haven --output derived-data/flyquest-haven.json
node tools/verify_finding.mjs derived-data/flyquest-haven.json
```

The export is ignored by Git. Load it through **Import local analysis** to explore real event-level evidence privately in your own browser. The static public page shows only a small aggregate finding and a synthetic interactive fixture.

## Explore

1. Use the real evidence explorer to select a match scope and a grid cell. Each value is a count of rounds in which the turret was cast from that zone.
2. In the separate interactive workspace, select opponent, map, ability, player, and side.
3. Read the top zone frequency as **rounds with at least one cast in that zone / all selected team/map/side rounds**. Multiple casts in one round count once toward the numerator. The match-by-match strip shows whether the pattern persists across series.
4. Hover or focus heatmap cells to see event and round counts; click one to filter the evidence ledger.
5. Pin the top finding and write a counterplay hypothesis. Print the brief for review.
6. Import a local `roundlens-analysis-v1` JSON file when an analysis export is available. This stays in the browser and is not uploaded.

## Analysis format

```json
{
  "kind": "roundlens-analysis-v1",
  "sourceType": "local",
  "sourceLabel": "My local analysis",
  "rounds": [{ "id": "round-1", "team": "Opponent", "map": "Map", "matchId": "series-1", "matchDate": "2026-12-01", "roundNumber": 1, "side": "Defense" }],
  "casts": [{ "id": "cast-1", "roundId": "round-1", "playerName": "Player", "ability": "Tripwire", "x": 0.25, "y": 0.35, "seconds": 24 }]
}
```

Coordinates are normalized to the unit square. The six-by-six grid is intentionally schematic and does not use game map art. For official data, production analysis must normalize positions using each map's bounds and preserve source IDs locally for verification.

The GRID exporter counts only casts after freeze time ends and before the round ends. Buy-phase casts are excluded, which can omit pre-round utility setup. Choose a single map before interpreting a spatial zone.

## Licensed data boundary

The official GRID/Cloud9 starter data is proprietary and may be used only under its [hackathon license](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/main/LICENSE.md). Do not commit or publish feeds, metadata tables, event extracts, or derived datasets. Keep the starter repository beside this project and any analysis exports under ignored `private-data/` or `derived-data/`. Small aggregate results may be shown to judges as allowed by the license.

## Submission work remaining

- Continue using PyCharm on the project and document actual JetBrains work accurately.
- Complete the Devpost submission with the published demo video and final project details.

The [submission specifics](https://cloud9.devpost.com/details/submission-specifics) and [official rules](https://cloud9.devpost.com/rules) govern the final entry.
