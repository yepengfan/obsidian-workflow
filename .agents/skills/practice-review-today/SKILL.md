---
name: practice-review-today
description: >-
  Show today's spaced practice queue, or guide one selected review through
  independent practice, one closing message, and rescheduling.
disable-model-invocation: true
---

<!-- module: practice-review -->
> [!GUARD] Read `system/modules/practice-review/module.md`. If `enabled: false`, tell the user the module is disabled and how to enable it with `/module-toggle practice-review`, then stop.

Read `Learning/Practice/Review/AGENTS.md`. Use the practice MCP tools for queue and metadata operations.

## List or select

- With no item in `$ARGUMENTS`, call `practice_reviews` for each enabled module. Show the counts and titles for today, overdue, and waiting for their first recorded attempt. Include the stable IDs so the learner can choose one. When a module returns `redos`, list its ready entries among the due items by date, as the block, the number of points and the minutes, such as `Job Queue: redo 1 point, 5 minutes`. Say `1 point to redo first` on a review with `redo_first`. Never say which point.
- With a selected redo, follow **Redo** in the sd-blocks skill instead of the steps below. When an item has a ready redo, selecting it means that redo.
- With a selected item, call `practice_review` with its `id`. Check that it is active. Call `practice` with its `domain` to resolve the module's workflow, time limit and pass criteria, read the mapped source and execute any module guard it declares. Read `Content/<domain>.md` for the review content.
- Present the neutral prompt and the time limit that `practice` returns for the domain, used as a one-time continuation check-in. When `source` is a problem URL, display it as a clickable Markdown link alongside the title; follow `Content/<domain>.md` for domain-specific link and submission requirements. For System Design, follow **Attempt type** before issuing a fresh prompt or UUID: offer to resume the selected item's own open Core coverage checkpoint with the same round ID, active time and neutral questions. Otherwise start a fresh independent review. For SD Blocks, follow **Review** in the mapped skill, which writes a fresh scenario for the item's next points and opens its canvas, then **Judge the attempt**. For other domains, let the learner make an independent attempt in the format appropriate to the selected workflow and report their actual time. Start a stable unique `attempt_id` and keep it through retries and follow-ups.
- Use only the neutral prompt and problem link before independent practice. Open earlier code, diagrams, answers, notes and the item's `review_focus` after the attempt ends. If the learner asks for help during practice, provide targeted help and judge `no_substantive_help` accordingly.
- After submission, use the mapped workflow's existing assessment section. For system design, enter `sysd-solve` Phase 2 after the independent submission. Record the confirmed attempt once with its UUID. Restoring the learner's own active design is permitted only for a chosen continuation of that same round; otherwise Phase 0 restoration belongs to resumed practice and must not expose an old design before a cold review.

## Close and save

1. Use the mapped workflow's assessment, reusing one already produced when closing a normal practice attempt. Judge every criterion in the domain's `pass_criteria`, following **Judging an attempt** in `Learning/Practice/Review/AGENTS.md`.
2. Show the **Closing message** from the same file, with the rows and details the mapped workflow gives for its domain. Wait for the learner. With the **Closeout card**, send the `topic` and `attempt` of step 3 without `observations`, and follow that section instead of steps 3 and 4.
3. In the text flow, after a save reply, save the files named in **To save**, as the mapped workflow describes. For SD Blocks, save an available review canvas first with `practice_save_canvas`, so the round never advances while the drawing is unsaved. Then call `practice_finish_round` once, unless the item is archived or the round is `⏸ NOT GRADED`. Put the selected item's exact `id`, `domain`, `title` and neutral `prompt` in `topic`. Put the original attempt ID, the actual local day the attempt ended as `completed_on`, `criteria`, any reflection in the learner's words, `submission` or its existing link, `observations`, System Design `concept_observations`, `problem` and `deep_dives`, and SD Blocks `points` and `mistakes` in `attempt`. For a System Design solution folder include `progress_path` as `<session-folder>/progress.md`.
4. Report the outcome as **What is saved** describes, and end the turn.
