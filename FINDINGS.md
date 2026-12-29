# Scouting finding: a repeatable Haven turret origin

**Category 1 / VALORANT tactical scouting.** This is a small aggregate result from the organizer's licensed GRID and Cloud9 data. It does not include raw events or positions.

## What we observed

For FlyQuest Red on Haven attack, the most frequent six-by-six **cast-origin** bin for the `turret` ability was **D5**. Across its three most recent Haven series before the Cloud9 GC match, this bin contained a turret cast in **18 of 40 attack rounds (45%)**.

| Series date | Opponent | Attack rounds with D5 turret cast | All attack rounds |
| --- | --- | ---: | ---: |
| 2026-05-06 | SEN Otters | 7 | 15 |
| 2026-05-30 | Ghost Gaming | 4 | 13 |
| 2026-06-04 | Shopify Rebellion Gold | 7 | 12 |
| **Pre Cloud9 GC total** | | **18** | **40** |
| 2026-07-20 | Cloud9 GC | 4 | 10 |

The Cloud9 GC match is a retrospective check of the earlier pattern. The zone repeated there in **4 of 10** attack rounds. This is a review cue, not proof of a prospective prediction or a successful counterstrategy.

## How to use it

A coach can go directly to the D5 origin sector during Haven VOD review, inspect whether the turret placement and surrounding setup are consistent, and prepare a varied clearing route for practice. The feed records the **caster's position when the ability was used**. It does **not** record the turret's final location. The normalized grid is a coordinate reference, not an official map diagram.

## Method

The local exporter reads the four selected series from the official [GRID starter repository](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter). It uses `meta/games.csv` to retain valid Haven games, `meta/rosters.csv` to link players to teams, full `game-started-round` snapshots for team side, `round-ended-freezetime` and `game-ended-round` for live-round boundaries, and the ability supplement for interpolated cast positions. Only `in_grid: true`, `quality: ok` casts within a live round and map bounds are included. Positions are normalized by each game's map bounds and binned into a six-by-six grid. Multiple casts in one round count once toward the round-frequency numerator.

For this analysis, 102 FlyQuest Red Haven rounds and 955 usable casts across both sides and all abilities were exported privately. The public finding is limited to aggregate counts. The local export is ignored by Git and must not be uploaded.

## Limits

- The selected signal was found through exploratory analysis. The Cloud9 GC series is a retrospective check, not an untouched prospective test.
- The denominator is **all selected Haven attack rounds**, including rounds in which this ability was not used.
- Casts during the buy phase are excluded. This can omit pre-round utility setup and the reported percentages should not be interpreted as all turret use.
- Four series are a small sample; the team could change setups, roster, composition, or patch.
- A cast origin is not the final ability position, and one map bin can contain several tactical micro-locations.
- This finding alone does not establish causal value for any counterplay.

The source data remains under the organizer's [proprietary hackathon license](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/main/LICENSE.md).
