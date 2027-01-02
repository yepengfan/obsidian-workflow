---
name: practice
description: >-
  Choose a practice module and work through its due reviews, or start a new
  problem in its practice workflow when none are due.
disable-model-invocation: true
---

<!-- module: practice-review -->
> [!GUARD] Read `system/modules/practice-review/module.md`. If `enabled: false`, tell the user how to enable it with `/module-toggle practice-review`, then stop.

Read `Learning/Practice/Review/AGENTS.md`. Resolve `$ARGUMENTS` and the user's explicit choices in the current exchange. Keep the selected module, review progress and any explicitly supplied new topic through subsequent replies.

## English conversation

Apply the shared **English conversation and clarification** rules in `Learning/Practice/Review/AGENTS.md` throughout module selection, reviews, and new practice. Keep these rules active when handing off to a mapped workflow, overriding its default language choice.

## Select module

Use the client's available single-choice input, or numbered choices when that input is unavailable. A bare `/practice` offers `Algorithm` (`algorithm`), `System Design` (`system-design`) and `SD Blocks` (`sd-blocks`). Use a module already supplied in the request or current exchange; otherwise wait for the selection. Do not ask the learner to choose practice or Review.

At a fresh practice entry, check enabled System Design practice for saved
in-progress sessions before presenting the choices. Use the session catalog
when available. In a local vault, list the direct session folders under
`Learning/Practice/System-Design/Solutions/` and inspect their `progress.md`
frontmatter for the exact `system-design/wip` tag and no `round_completed_on` or `round_stopped_on` date. For an ended WIP round, offer Finish registration separately. Check the review history first, send the closing message again if its save was never confirmed, and finish with the original ID and date. If registration already succeeded, recover the session closeout without counting it twice. Planned, completed and
retired sessions do not qualify. Keep saved sessions separate from the due counts.

With one unfinished session, name it and ask whether to resume. With several,
list the topic and session folder or start date, and ask which one to resume.
Also offer the ordinary practice choices and wait. If the learner selects a
session, follow **Resume a session** in sysd-solve for that exact folder,
reopening its saved progress and drawing. Check that the selected folder is still WIP and its round is open before reopening its canvas.
If they decline, continue the normal
practice flow. An explicit topic or review request takes precedence.

Call the `practice` MCP tool with the selected `domain`. It checks that the module can be reviewed and returns its authoritative workflow, review time limit and pass criteria. If it reports the module as disabled or unavailable, explain the reported reason, how to enable it, and return to the module choice. Read the returned workflow source and execute any module guard it declares before starting a domain action. Read `Learning/Practice/Review/Content/<domain>.md` for the selected module's review content.

## Complete due reviews

- Call `practice_reviews` with the selected `domain`. Use its `overdue` and `today` lists, ordered by `next_review` ascending and then stable ID. Start the first item without another mode or item-selection menu, and give the counts and review order briefly in the same final reply. `upcoming` and `unstarted` items are not due reviews. When the result has `redos`, its ready entries are due too: sort them in by date, and count them apart from the reviews, such as `3 reviews and 1 redo`.
- If the learner explicitly selected a review item, call `practice_review` with its `id` to verify that it is active and belongs to the selected module. Resolve a mismatched or unknown object before starting. Review that item first, then continue with the remaining due items.
- For each item, run the selected-item procedure in `.agents/skills/practice-review-today/SKILL.md`: neutral prompt, independent attempt, mapped workflow assessment, and the closing message. Wait for the learner's submission, and for their save, before advancing. Keep each item's own stable `attempt_id` through retries and follow-ups.
- Show each item with its stage and date. Show a redo without a stage, as the block, the number of points and the minutes, and never say which point it asks. When the learner replies `next` to the save report, call `practice_reviews` again for this module and start its next due item. After a card save, go on as **Closeout card** in `Learning/Practice/Review/AGENTS.md` describes. A paused or unsaved attempt remains on the current item, and one saved as not finished is not started again in this sitting.
- If nothing was due at the start, no review and no redo, go straight to **Start a new problem**. After the last due review, stop as **Interactive entry** in `Learning/Practice/Review/AGENTS.md` describes, offering any problem the learner named at the start. Honor an explicit request to pause, stop or change direction.

## Start a new problem

- Enter the mapped workflow for new practice, passing through a new topic supplied for this invocation. If none was supplied, ask for a new problem or interview question using that workflow's topic-input step and wait. For SD Blocks, new practice is the next block to triage, chosen as in **Start** of its skill, which also covers a map where every block is enrolled. Do not reuse the last reviewed topic or automatically restore an unrelated WIP session. An explicit request to continue a session takes precedence.
- That workflow owns initialization, guidance, assessment and optional domain-specific saving. Do not add a shared topic menu or infer a topic from earlier conversation. For example, for Algorithm, enter `algo-solve` and ask for a new problem number or title when none was supplied.
- Begin one stable `attempt_id` for this attempt and keep it through continuation and retries. If the round needs a review item, prepare it as in steps 1-2 of `.agents/skills/practice-review-add/SKILL.md`; the confirmed save registers it. Use an existing item's stable ID when available.
- Close the round with **Close and save** in `.agents/skills/practice-review-today/SKILL.md`, then stop without starting a review.
