# Devpost submission draft

## Title

RoundLens — evidence-first tactical scouting

## Tagline

From ability cast origins to a coach-ready plan in minutes.

## Category

Category 1: VALORANT Tactical Scouting, Utility Placement & Operator Profiler

## What it does

RoundLens turns official match telemetry into a visual scouting workflow. Its public evidence explorer lets a judge inspect real aggregate round counts and compare three earlier matches with Cloud9 GC. A separate workspace lets a coach filter by opponent, map, side, player, and ability; see a normalized cast-origin heatmap; check how many distinct rounds support each hotspot; inspect the underlying events locally; and pin a finding into a printable coach brief with a counterplay hypothesis. This workspace defaults to clearly labeled synthetic data. The participant can import a local analysis export of licensed GRID data in their browser; that file is never uploaded.

## Why we built it

Tactical preparation can bury a useful pattern under hours of VOD and event logs. A single heatmap can also be misleading: repeated casts in one round or a small sample can make a hotspot look stronger than it is. RoundLens keeps the round denominator and match count next to the visual, then gives the coach a short path from observation to a VOD review and practice question.

## Real finding

Using the official GRID/Cloud9 dataset, we examined FlyQuest Red's three most recent Haven series before facing Cloud9 GC. On attack, the `turret` ability was cast from normalized zone D5 in 18 of 40 rounds. The same origin zone occurred in 4 of 10 Haven attack rounds in the Cloud9 GC series. Each of the four matches contained the pattern. Casts during the buy phase are excluded. This is a retrospective scouting cue, not a claim about turret landing locations or counterplay success. See [FINDINGS.md](FINDINGS.md) for per-match counts, method, and limitations.

## How we built it

The data exporter streams selected `.jsonl.zst` files, joins official metadata, uses full round snapshots and freeze-time boundaries, filters low-quality or out-of-round casts, normalizes positions to map bounds, and writes a private local JSON file. The browser analyzes this file with a six-by-six spatial grid, counting each round only once per cell. The frontend is dependency-light HTML, CSS, and JavaScript, and the exporter is Python with `zstandard`.

## JetBrains tools

We used **PyCharm 2026.3.2** on the project. Its formatter formatted the Python exporter. Its headless inspection identified type-safety and shadowing warnings in the round parser; we tightened ID checks, verified position fields, and reran inspections. The shareable `.idea` project configuration is in the repository. Codex assisted with implementation and with interpreting the inspection output; all computed findings were checked by the reproducible local script.

## Challenges and decisions

- The supplement records the **caster's position**, not ability landing coordinates. The interface says “cast origin” throughout.
- Each GRID feed is large when decompressed. We stream selected series and keep all source and derived event files outside Git.
- A cast count can exaggerate a tendency when multiple casts occur in one round. The main frequency metric uses distinct rounds, with all selected team/map/side rounds as the denominator.
- The position grid is schematic because source coordinate bounds alone are not an official map image.

## Testing instructions

1. Open the public demo URL and use the synthetic fixture to filter opponent, map, ability, player, and side.
2. Hover or focus a cell for cast and round counts; click it to see the evidence ledger.
3. Pin the strongest finding, enter a counterplay hypothesis, and print the brief.
4. To reproduce the real finding as a registered participant, follow the local GRID instructions in [README.md](README.md), then import the generated file through **Import local analysis**. The export is processed entirely in your browser.

## Links to fill before submission

- Public code repository: https://github.com/Yash-xoxo/roundlens-cloud9
- Working demo: https://yash-xoxo.github.io/roundlens-cloud9/
- Public YouTube demo (76 seconds): https://youtu.be/u2mVuMxU3xw
- Bonus workflow story: [AI_SHOWCASE.md](AI_SHOWCASE.md)
