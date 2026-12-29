"""Export selected GRID series to a private, local RoundLens analysis file.

The source and export are hackathon-licensed. Never commit or upload the output.
"""

from __future__ import annotations

import argparse
import bisect
import csv
import json
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

import zstandard


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as stream:
        return list(csv.DictReader(stream))


def read_jsonl_zst(path: Path):
    with zstandard.open(path, "rt", encoding="utf-8") as stream:
        for line in stream:
            yield json.loads(line)


def timestamp(value: str) -> float:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()


def valid_games(data_dir: Path, series_ids: set[str], map_name: str) -> dict[str, dict[str, str]]:
    return {
        row["game_id"]: row
        for row in read_csv(data_dir / "meta/games.csv")
        if row["title"] == "val"
           and row["series_id"] in series_ids
           and row["session_valid"] == "True"
           and (map_name == "all" or row["map"].lower() == map_name.lower())
    }


def read_rounds(data_dir: Path, series_ids: set[str], games: dict[str, dict[str, str]]):
    """Read full round snapshots; use freeze-end as the live-round start."""
    rounds: dict[tuple[str, str], dict] = {}
    bounds: dict[str, dict] = {}
    for series_id in sorted(series_ids):
        feed = data_dir / f"val/events_{series_id}_grid.jsonl.zst"
        if not feed.is_file():
            raise FileNotFoundError(f"Missing selected GRID feed: {feed}")
        for envelope in read_jsonl_zst(feed):
            occurred = timestamp(envelope["occurredAt"])
            for event in envelope["events"]:
                event_type = event["type"]
                actor = event.get("actor") or {}
                target = event.get("target") or {}
                if event_type == "game-started-round":
                    game_id, round_id = actor.get("id"), target.get("id")
                    if not isinstance(game_id, str) or not isinstance(round_id, str) or game_id not in games:
                        continue
                    state_games = (event.get("seriesState") or {}).get("games") or []
                    state = next((game for game in state_games if game.get("id") == game_id), {})
                    map_info = state.get("map") or {}
                    if map_info.get("bounds"):
                        bounds[game_id] = map_info["bounds"]
                    sides = {
                        team["id"]: team.get("side")
                        for team in state.get("teams") or []
                        if team.get("id")
                    }
                    rounds[(game_id, round_id)] = {
                        "game_id": game_id,
                        "round_id": round_id,
                        "series_id": series_id,
                        "start": occurred,
                        "live_start": None,
                        "end": None,
                        "sides": sides,
                    }
                elif event_type == "round-ended-freezetime":
                    round_id = actor.get("id")
                    for key, record in rounds.items():
                        if key[1] == round_id and record["series_id"] == series_id and record["live_start"] is None:
                            record["live_start"] = occurred
                            break
                elif event_type == "game-ended-round":
                    game_id, round_id = actor.get("id"), target.get("id")
                    if isinstance(game_id, str) and isinstance(round_id, str):
                        record = rounds.get((game_id, round_id))
                        if record:
                            record["end"] = occurred
    return rounds, bounds


def export(data_dir: Path, series_ids: set[str], team_name: str, map_name: str) -> dict:
    games = valid_games(data_dir, series_ids, map_name)
    if not games:
        raise ValueError("No valid selected maps found")
    rosters = [
        row for row in read_csv(data_dir / "meta/rosters.csv")
        if row["title"] == "val" and row["game_id"] in games
    ]
    series_dates = {row["series_id"]: row["scheduled_start"][:10] for row in read_csv(data_dir / "val/series.csv")}
    player_teams = {(row["game_id"], row["player_id"]): row["team_id"] for row in rosters}
    player_names = {(row["game_id"], row["player_id"]): row["player_name"] for row in rosters}
    team_names = {
        (row["game_id"], row["team_id"]): row["team_name"] for row in rosters
    }
    selected_team_ids = {
        (game_id, team_id)
        for (game_id, team_id), name in team_names.items()
        if name.casefold() == team_name.casefold()
    }
    if not selected_team_ids:
        raise ValueError(f"Team not found in the selected maps: {team_name}")

    raw_rounds, bounds = read_rounds(data_dir, series_ids, games)
    by_game: dict[str, list[dict]] = defaultdict(list)
    for record in raw_rounds.values():
        if record["live_start"] is not None and record["end"] is not None:
            by_game[record["game_id"]].append(record)
    for records in by_game.values():
        records.sort(key=lambda item: item["start"])

    rounds = []
    round_lookup = {}
    for game_id, records in by_game.items():
        for number, record in enumerate(records, start=1):
            for selected_game, team_id in selected_team_ids:
                if selected_game != game_id:
                    continue
                side = {"attacker": "Attack", "defender": "Defense"}.get(record["sides"].get(team_id), "Unknown")
                round_id = f"{record['series_id']}:{game_id}:{record['round_id']}:{team_id}"
                rounds.append({
                    "id": round_id,
                    "team": team_names[(game_id, team_id)],
                    "map": games[game_id]["map"].title(),
                    "matchId": record["series_id"],
                    "matchDate": series_dates.get(record["series_id"], ""),
                    "roundNumber": number,
                    "side": side,
                })
                round_lookup[(game_id, record["round_id"], team_id)] = round_id

    casts = []
    excluded = Counter()
    for series_id in sorted(series_ids):
        supplement = data_dir / f"val-ability-supplements/{series_id}.jsonl.zst"
        if not supplement.is_file():
            raise FileNotFoundError(f"Missing selected ability supplement: {supplement}")
        for event in read_jsonl_zst(supplement):
            game_id = event.get("game_id")
            if game_id not in by_game:
                excluded["unselected_game"] += 1
                continue
            team_id = player_teams.get((game_id, event.get("player_id")))
            if (game_id, team_id) not in selected_team_ids:
                excluded["other_team"] += 1
                continue
            if not event.get("in_grid") or event.get("quality") != "ok":
                excluded["quality_or_missing_grid"] += 1
                continue
            position = (event.get("interpolated") or {}).get("position")
            boundary = bounds.get(game_id)
            if not isinstance(position, dict) or not boundary or position.get("x") is None or position.get("y") is None:
                excluded["missing_position_or_bounds"] += 1
                continue
            occurred = timestamp(event["occurred_at"])
            records = by_game[game_id]
            starts = [record["live_start"] for record in records]
            index = bisect.bisect_right(starts, occurred) - 1
            if index < 0 or occurred > records[index]["end"]:
                excluded["outside_live_round"] += 1
                continue
            record = records[index]
            round_id = round_lookup.get((game_id, record["round_id"], team_id))
            if not round_id:
                excluded["missing_round"] += 1
                continue
            minimum, maximum = boundary["min"], boundary["max"]
            x_span, y_span = maximum["x"] - minimum["x"], maximum["y"] - minimum["y"]
            if x_span <= 0 or y_span <= 0:
                excluded["invalid_bounds"] += 1
                continue
            x = (position["x"] - minimum["x"]) / x_span
            y = (position["y"] - minimum["y"]) / y_span
            if not (0 <= x <= 1 and 0 <= y <= 1):
                excluded["outside_bounds"] += 1
                continue
            casts.append({
                "id": event["grid_event_id"],
                "roundId": round_id,
                "ability": event.get("ability") or "unknown ability",
                "playerName": player_names.get((game_id, event.get("player_id")), "Unknown"),
                "x": round(x, 6),
                "y": round(y, 6),
                "seconds": round(occurred - record["live_start"], 2),
            })
    return {
        "kind": "roundlens-analysis-v1",
        "sourceType": "licensed-grid-local",
        "sourceLabel": f"GRID / {team_name} / {map_name}",
        "rounds": rounds,
        "casts": casts,
        "coverage": {
            "seriesIds": sorted(series_ids),
            "validGames": len(by_game),
            "liveRounds": len(rounds),
            "usableCasts": len(casts),
            "excluded": dict(excluded),
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=Path("../stl-hackathon-2026-grid-starter"))
    parser.add_argument("--series", nargs="+", required=True)
    parser.add_argument("--team", required=True)
    parser.add_argument("--map", default="all")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    result = export(args.data_dir, set(args.series), args.team, args.map)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
    print(json.dumps(result["coverage"], indent=2))
    print(f"Private export written to {args.output}")


if __name__ == "__main__":
    main()
