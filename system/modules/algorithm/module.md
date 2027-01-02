---
module: algorithm
label: "Algorithm Practice"
type: knowledge
status: active
enabled: true
created: 2026-05-07
updated: 2027-01-03
depends_on: [dashboard, practice-review]
requires:
  cli: [claude]
  plugins: [dataview]
commands: [solve]
templates: [Templates/Algorithm Pattern.md, Templates/Algorithm Log.md, Templates/Algorithm Atom.md]
scripts: [scripts/dashboard/algorithm/view.js, scripts/dashboard/practice/view.js]
hooks: []
folders: [Learning/Practice/Algorithm/, Learning/Practice/Algorithm/Patterns/, Learning/Practice/Algorithm/Log/, Learning/Practice/Algorithm/Atoms/]
config_files:
  - .agents/skills/algo-solve/SKILL.md
  - Learning/Practice/Algorithm/AGENTS.md
pass_criteria:
  - no_substantive_help
  - id: tests_pass
    rule: The final submission passed every test case of the item's judge, LeetCode or the source's own. Without an online judge, it passed every public example and each edge case checked in review.
finished_by: tests_pass
tags: [system/module]
---

## Overview

LeetCode coaching focused on recognizing patterns and matching them to corresponding solution tools. Decomposition and bottleneck analysis support these two core skills. Brute-force baseline → bottleneck and property analysis → recognize structure → match tools → derive and review an optimized solution. Confirm correct pattern/tool matches and proceed to implementation without requiring justification. Diagnose incorrect matches and teach unfamiliar mechanisms; treat implementation bugs separately.

Coach messages, learner explanations and reflections, and new note content use English, including direct `/algo-solve` sessions. Shared language and clarification rules live in `Learning/Practice/Review/AGENTS.md`.

## Architecture

- **Patterns/**: One file per pattern, with recognition cues, mechanisms, applicability limits, and frontmatter driving Dataview queries.
- **Atoms/**: Reusable techniques shared across patterns, one file per atom. Pattern cards reference atoms through `## Composed Of`; each atom's Used By section automatically resolves backlinks through `file.inlinks`.
- **Log/**: Daily solution outcomes and learning evidence: recognition outcomes, selection errors, separate implementation errors, and effective feedback.
- **Legacy/**: Original files from before migration, for read-only reference.

### Data Flow

- **Input**: `/algo-solve <LC#>` → guided problem solving → code review → one closing message with the result, the best solution when it applies and what will be saved → one confirmation saves a pattern card, log entry and practice review record.
- **Result**: a solution that passes all tests moves the problem up. Help and mistakes are only recorded, each mistake as a short note. Without one, the attempt is not finished: it can be saved, and the problem stays due.

## Quick Start

1. Run `/algo-solve 543` to start a problem-solving session in Claude Code or Cursor. With `/algo-solve` alone, enter the problem number or title when prompted.

## Dashboard UI

The module dashboard uses the shared Home shell in `scripts/dashboard/ui/`. See `scripts/dashboard/README.md` for navigation, controls, private-data boundaries, and validation.
