---
module: sd-blocks
label: "SD Blocks"
type: knowledge
status: active
enabled: true
created: 2026-11-28
updated: 2027-01-02
depends_on: [dashboard, practice-review, system-design]
requires:
  plugins: [dataview, excalidraw]
  mcp: [practice]
commands: [sd-blocks]
templates: []
scripts: []
hooks: []
folders: [Learning/Practice/System-Design/Blocks/Reviews/]
config_files:
  - .agents/skills/sd-blocks/SKILL.md
  - Learning/Practice/Review/Content/sd-blocks.md
pass_criteria:
  - no_substantive_help
  - within_time_limit
  - id: points_answered
    rule: Every point examined in this review was answered fully, on the canvas or in the follow-up questions. A partial or weak answer to any examined point is not met. In a round with fixed checks the server decides this instead, and it is also met when exactly one point is partial and all the others, at least one, are mastered. While wrong points come back as redos, the server always decides it, and it is met unless every point is wrong or the round was a primer.
recorded_only: [no_substantive_help, within_time_limit]
tags: [system/module]
---

## Overview

Spaced review of the system design building blocks: the Core Concepts, Design Patterns, Key Technologies and Advanced Topics articles under `Learning/Practice/System-Design/`. Each article is one block and one review item. A review is a short scenario drawn on a canvas, followed by up to two questions, that examines two or three of the block's points. A single wrong point comes back after 3 days as a 5-minute redo. The aim is fluent command of each block, so it can be combined in full problems.

Coach messages, learner explanations and reflections, and new note content use English. Shared language and clarification rules live in `Learning/Practice/Review/AGENTS.md`.

## Architecture

- **`Learning/Practice/System-Design/Blocks.md`**: the block map and the single source for blocks, their points and the problems that use them. You maintain it; the MCP server only reads it.
- **`Learning/Practice/System-Design/Block Checks.md`**: optional fixed yes/no checks for the points of the map. You maintain it, it is private like `Blocks.md`, and only the MCP server reads it for a round.
- **Articles**: the block notes themselves stay as you maintain them. Reviews never edit them.
- **`Blocks/Reviews/<block>/`**: one canvas per review, named after the attempt.
- **`Learning/Practice/Review/Items/sdb-<block>.md`**: each block's review item. Its practice history records which points each review examined and how each was answered.
- **Patterns/** cards are examples under their block. They are not reviewed on their own.

## Blocks.md

The map has one section per block, then one table of problems:

```markdown
## dealing-with-contention
note: [[Design Patterns/Dealing with Contention]]
cards: [[Patterns/Key Generation]], [[Patterns/Presigned URL]]
- conditional-write: Conditional writes guard the contested row
- occ: A version column detects conflicts; the loser rereads and retries

## Problems

| problem | note | core | uses |
| --- | --- | --- | --- |
| ticketmaster | [[Question Breakdowns/Ticketmaster]] | dealing-with-contention, redis | elasticsearch |
```

- A block heading is its stable id. `note` links its article, relative to `Learning/Practice/System-Design/`. `cards` is optional. Each block lists 4 to 20 points as `- <id>: <text>`, with ids unique within the block. One point is one decision or one mechanism that can be explained in five minutes. The number of points follows from the article, not from a target count.
- Each problem row names its breakdown note, the blocks it cannot be designed without (`core`, at least one) and others it uses (`uses`, may be empty). A block is in one column at most.
- Text before the first block heading is free. Any other line inside a section is an error.

Review records refer to block and point ids only, so the text of a point can change freely. Removing or renaming an id needs a migration of the items that refer to it. The MCP server checks the map on every SD Blocks call: every link resolves, every id is well formed and unique, and every problem refers to defined blocks. Any error makes SD Blocks unavailable with the reason `invalid_block_map`, listing each error; a missing file reports `block_map_missing`.

## Block Checks.md

The file has one section per point. Only its checks decide the point's result; everything else is background. For example:

```markdown
## parcel-lockers / expired-pickup-code
needs: a customer who asks for a new code
- c1: States that a new pickup code makes the old one invalid
- c2: Shows where the expiry time is stored
advice:
- Mentions clock differences
source: invented example

## parcel-lockers / locker-size
checks: none
```

- The heading holds the block and point ids of `Blocks.md`. `needs` says what a round must contain for the point. `advice` never changes a result, and `source` is for you only.
- A check says only what the design cannot work without, in at most 500 characters. A point has 1 to 12 checks, before `advice`, or `checks: none`. Only the first 20 `advice` lines are used.
- A point without a section or with `checks: none`, and every point while the file does not exist, is judged by the coach alone. After renaming a point in `Blocks.md`, rename its heading here too: otherwise it silently loses its checks.
- An error never stops practice. It affects only its own point, which is then judged without checks, and the round reports it by line number. A heading that cannot be read affects every examined point without a section, and an unreadable file affects all of them.
- The server fixes the checks of a round when its canvas opens, so an edit counts from the next round.

## Reviews

- **Triage.** A block without a review item is triaged first. The learner chooses how to start it: **Teach me first** runs a primer, and **Test me now** runs a placement review.
- **Primer.** Teaches the block's points one at a time: explain the point, say what the drawing means, demonstrate one full example with nothing hidden, ask a question on new values, then have the learner restate it. Headings in the chat mark where each point, its question and the drawing check start. It ends with a short drawing check on a new scenario. A primer stopped before that check saves nothing, and a later one teaches the rest. Like every ended attempt, a finished primer is judged; it never passes, so the item starts at stage 0 and is reviewed the next day. The learner sees it as `📘 LEARNED`, not as a fail.
- **Placement.** An ordinary review recorded with `placement: true` on the item's first attempt. Passing it without a wrong point starts the item at the stage that waits `placement_interval` days (14), instead of stage 1. Failing it is an ordinary fail.
- **System Design signals.** A System Design round that answers a block `partial` or `weak` brings the block's review forward to the next day, and reactivates it when it was archived. The item keeps its stage.
- **Judging.** With `redo` in the practice-review module, a round fails only when every examined point is wrong. Otherwise the block moves up, a wrong point gets a redo, and a partly right one is asked first in the next round. Each missed point gets a short mistake note. Help makes its point at most partly right, and overtime is only recorded: that is what `recorded_only` sets. A block is not archived while a point is wrong. Without `redo`, every criterion can fail the round.
- **Redo.** One wrong point with a new small scenario, about 5 minutes. It changes neither stage nor next review. When the normal round is close, the point is asked first there instead.
- **Review.** A 20-minute scenario drawn on a fresh canvas, then up to two follow-up questions. Fixed checks decide the points that have them, by the `points_answered` rule above. Each review examines two or three points, taken in the **Asking order** of `Learning/Practice/Review/AGENTS.md`. One closing message gives the results, the best solution with a drawing or code, and what will be saved. When a selected point was not assessed, the round is not graded and the best solution is not shown.

## Quick Start

1. Run `/practice` and choose SD Blocks, or run `/sd-blocks`.
2. Complete the due block reviews. When none are due, triage the next unreviewed block.

## Dashboard UI

SD Blocks appears as its own group on the Practice Review dashboard.
