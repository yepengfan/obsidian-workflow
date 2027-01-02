---
module: knowledge-map
label: "Knowledge Map"
type: knowledge
status: active
enabled: true
created: 2027-01-02
updated: 2027-01-03
depends_on: [dashboard, practice-review]
requires:
  plugins: [dataview]
commands: []
templates: []
scripts: [scripts/dashboard/knowledge-map/model.js, scripts/dashboard/knowledge-map/view.js, scripts/dashboard/knowledge-map/view.css, scripts/dashboard/knowledge-map/fixtures.cjs, scripts/dashboard/knowledge-map/model.test.cjs, scripts/dashboard/knowledge-map/view.test.cjs]
hooks: []
folders: []
config_files: [Learning/Practice/Knowledge Map.md]
domains:
  system-design:
    enabled: true
    module: system-design
    source: sd-blocks
  full-designs:
    enabled: true
    module: system-design
    source: system-design
  algorithm:
    enabled: true
    module: algorithm
    source: algorithm
tags: [system/module]
---

## Overview

Shows every practiced knowledge point by topic, with what went wrong first: a map, a timeline per topic, and the past mistakes with what to remember from each. It only reads existing review records.

## Architecture

- `Learning/Practice/Knowledge Map.md` opens the page. The Knowledge Map card on `Home.md` shows the same totals.
- `scripts/dashboard/knowledge-map/model.js` reads the records into one shape for every domain: domain, group, point, and results with date, round, outcome and a link to the record. One adapter per `source` does the reading. `view.js` shows that shape and knows nothing about the records.
- **System Design** (`sd-blocks`): a group is an SD Block and a point is its point in `Learning/Practice/System-Design/Blocks.md`. Results are the `#### Points` lines of its review item. A `Redo` entry is one more result of its point, but not a round.
- **Full designs** (`system-design`): a group is a design problem. Its points are the ids under `#### Deep Dives` and `#### Core blocks`, and each mistake note about something else, such as a step. Designs whose rounds have no result per point are only counted.
- **Algorithm** (`algorithm`): a group is the `category` of the pattern notes and a point is a pattern note. Its `problems` list connects it to the review items. The bold result line of a round is the outcome. A passed round with the line ``Recorded `no_substantive_help` `` counts as with hints, and one with only mistake notes as partly right but still solved alone. A problem in several patterns appears in each of them and counts once in the totals.
- A `Not finished` entry is a result, but not a round. Only the last ones are read, as many as `unfinished_ids` names.

### Reading the page

- **Coming up again**: the latest result of the point, or of the problem, is not correct. If that result has a mistake note, the page says when instead: **redo on** a date, or **asked first next time** when the point has no redo of its own or the normal round comes first.
- **still due**: the last attempt at the problem was not finished, or the point was not right in the unfinished last attempt at its design. An unfinished design without such a point shows no label here, and a new one without any point is not on the page yet; Practice Review says that it is due. Home has no number for it.
- **No label**: a mistake in a solved problem or in a full design is only recorded. Nothing asks it again.
- **archived**: the latest result is not correct or not finished, but the block, design or problem is archived, so nothing asks it again. It is not counted as coming up again, and its topic is listed after those with something coming up.
- **2nd time**: the same point was missed again. It does not say that it was the same error.
- **What you did**, **The gap**, **What is right** and **Remember** come from the `#### Mistakes` note of the result. A round of an Algorithm problem can have several notes; the first one is the line in the lists.
- Without a note, **Remember** is still always quoted from the record: the reflection, else the "next time" advice in the feedback that fits the point, else the first useful sentence of the evidence. Nothing is added or reworded, and a missing text is shown as missing.
- Points that were never asked appear only as a number, because the next review asks them first.
- A record that cannot be read or matched is listed on the page, and the Home card says how many problems there are.

## Configuration

`domains` registers each kind of practice: whether it is `enabled`, its `module`, and the `source` that writes its records. A domain appears only when this module, its entry, its module and its source module are all enabled.

To add a kind of practice, add its adapter to `ADAPTERS` in `model.js` and its entry here. The page needs no change.

## Quick Start

1. Open **Knowledge Map** from `Home.md`. The footer link opens the Mistakes tab.
2. Choose a topic for its timeline, or a mistake for what to remember.

## Dashboard UI

The page uses the shared Home shell in `scripts/dashboard/ui/`. See `scripts/dashboard/README.md` for navigation, controls, private-data boundaries, and validation.
