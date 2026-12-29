# How AI and PyCharm shaped RoundLens

We used Codex to turn the coaching brief into a working prototype and to review the official data documentation. PyCharm 2026.3.2 supplied the Python project structure, code formatting, and static inspections for the GRID exporter. This is the actual workflow so far; we did not use Junie or JetBrains Air.

## The problem we gave the tools

The product needed to answer a narrow question: “Where does an opponent repeatedly cast a utility ability, and how many separate rounds support that observation?” The AI assistant helped build a streaming exporter and a browser UI, but the source data and calculations stayed on the participant's machine. The assistant also had to preserve the distinction between cast origin and ability landing location.

## What PyCharm caught

After an initial exporter run, we invoked PyCharm's formatter on `tools/export_grid.py` and its project inspection on `tools/`. The inspection reported type warnings around nullable event IDs and interpolated position fields, plus a shadowed variable. We made the event ID checks explicit, verified the position coordinates before normalizing, renamed the shadowed variable, and reran the real export and the public aggregate check. This made failure cases clearer without changing the verified counts.

## How we verified the AI-assisted work

The exporter generated a private local file from four selected Haven series. `tools/verify_finding.mjs` independently recomputed the public aggregate: D5 in 18 of 40 FlyQuest Red attack rounds before the Cloud9 GC match, then 4 of 10 in the Cloud9 GC match. Unit tests check grid boundaries and the distinct-round denominator. We documented the exploratory nature of the finding and did not present a counterplay hypothesis as a proven outcome.

## What we would improve next

With additional VOD review, we would annotate map areas and test whether the origin pattern corresponds to a repeatable final turret placement. We would also compare setup changes by patch and roster. These are future checks, not current claims.
