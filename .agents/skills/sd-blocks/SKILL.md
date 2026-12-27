---
name: sd-blocks
description: >-
  Spaced review of system design building blocks: triage, primers and
  20-minute canvas reviews that rotate through each block's points.
disable-model-invocation: true
---

<!-- module: sd-blocks -->
> [!GUARD] Read `system/modules/sd-blocks/module.md`. If `enabled: false` → reply "⛔ Module **sd-blocks** is disabled. Enable it via `/module-toggle sd-blocks`." and STOP. Do NOT proceed.

> Read `system/modules/practice-review/module.md` before starting. If disabled, explain that SD Blocks requires spaced review, offer `/module-toggle practice-review`, and stop. If its enabled state cannot be verified, report that and stop.

Review a building block: $ARGUMENTS

Read `Learning/Practice/Review/AGENTS.md` and `Learning/Practice/Review/Content/sd-blocks.md`.

## English conversation

Read and apply **English conversation and clarification** in `Learning/Practice/Review/AGENTS.md` for both direct invocations and `/practice` handoffs.

## Start

Call `practice` with `domain: sd-blocks`. It checks the block map and returns `blocks`: every block in `Blocks.md`, in map order, with its title, article `note`, number of points and its review item (`item_id`, `status`, `stage`, `next_review`), or `item: null` when the block has no item yet. It also returns `time_limits`, `pass_criteria` and `placement_intervals` for `sd-blocks`. If SD Blocks is unavailable, report the reason and every listed map error, and stop.

- A block named in `$ARGUMENTS`, by id or title, is reviewed first: triage when its `item` is null, otherwise a **Review** of its item. An archived item follows the archived-item rule in `Learning/Practice/Review/AGENTS.md`: the attempt is judged but not scheduled until the learner reactivates the item, and it is never a placement.
- Otherwise call `practice_reviews` with `domain: sd-blocks` and review its `overdue` and `today` items in order, as `/practice` does.
- When none are due and some block has `item: null`, suggest the first such block in map order and let the learner choose another. Wait for the choice. Then triage it.
- When none are due and every block has an item, there is nothing to triage. Say that every block is enrolled, and list the `upcoming` items from `practice_reviews` with their dates; archived blocks are finished. Offer an early review of an upcoming item, which counts like an on-time one, and otherwise end. Do not suggest triage.

Every attempt has one UUIDv4 attempt ID, kept through retries and saves.

## Triage

Triage only a block whose `item` is null: one with any item, active or archived, already has attempts and is never placed. Name the block, without listing its points, and ask how well the learner knows it: not at all, vaguely, or well.

- **Not at all** or **vaguely**: run a **Primer**.
- **Well**: run a **Review** as a placement.

## Primer

1. Read the block's article (`note`) with `practice_read_note`, or with `read_note` chunks when it is too large. Take the points from the block's entry in `practice`; call `practice_review` once the item exists.
2. Teach the points one at a time, with a visual first and only a sentence or two of text around it. Code from the article does not count towards that limit. Cover each point's mechanism and its main tradeoff. Aim for about 20 minutes.
   - Ask what the learner already knows.
   - Show the mechanism with the best visual this client can render: a step-through animation for a process over time, a diagram for structure, a side-by-side for a tradeoff. The learner controls the steps. If the client cannot render interactive visuals, show a short sequence of diagrams instead.
   - When the article explains the point with code, a query or a command, show that code in the visual and highlight the line that runs at each step. Use the article's code, trimmed only of lines that affect neither the result nor any question. Do not refer to code the learner has not been shown.
   - Before the key step, ask the learner to predict what happens, then reveal it. Put the question in the same visual, beside the drawing it is about, and label any choices A, B, C. When the client lets a visual send a message to the chat, have it send the learner's answer; otherwise ask the learner to reply in the chat.
   - Make every visual and its question complete:
     - The original state is labelled and stays visible beside the current state, such as the account balances before the transaction.
     - For a process over time, every actor and every command they send is listed from the first step, in time order, with the current one highlighted and later ones marked as not run yet.
     - Only the one thing being asked about is hidden, shown as `?`, plus any rule that gives it away, as described in the check below. Never leave out anything else to avoid giving away the answer: say what is hidden instead.
     - The question names the exact command or moment it asks about, not "what happens next".
   - Before sending a visual with a question, test it as a learner who sees only the drawing:
     1. List every fact needed to reach the answer, except a rule being taught that gives the answer directly: keep that rule out of the drawing and the text until the reveal, and tell the learner it is hidden.
     2. Point to where each fact appears in the drawing. If one is missing, or is only in the text, add it to the drawing.
     3. Read the question again. If it can be understood in two ways, or asks two things, rewrite it.

     Do not send it until all three pass.
   - When the learner says a visual is unclear or incomplete, redraw the whole step with its question.
   - Ask them to restate the point in their own words.

   Do not teach a point with text alone.
3. End with a short drawing check on two of the points, following **Review** steps 2 to 6. Use a new scenario and do not show the teaching visuals again.
4. Judge and save as in **Judge the attempt** and **Save**. The guidance given fails `no_substantive_help`, so the item starts at stage 0 and is reviewed the next day.

## Review

1. For an existing item, call `practice_review` with its `id`. Its `block.points` are already ordered for rotation: points never examined, then points last answered weakly, then the least recently examined. For triage, use the block's points in map order. Pick two or three points from the top that one scenario can examine together; skip a point that does not fit and take the next. Do not show the learner the chosen points.
2. Write a neutral scenario in which those points decide the design: the situation, its scale and what to draw, without naming a mechanism. Use a problem from the `Problems` table of `Blocks.md` that uses the block when one fits. For example: "In the last ten seconds of an auction, thousands of people bid at once. Draw a bid's path from the client to storage, and show how the highest bid is never overwritten."
3. Call `practice_block_template` with the block id, the attempt ID and the scenario. It opens a fresh canvas showing the scenario. Keep earlier review canvases and the article closed until the attempt ends. Start the learner's time limit, `time_limits["sd-blocks"]` minutes, and follow the canvas rules in the MCP entry instructions.
4. When the drawing is done, ask one or two follow-up questions about the examined points the drawing left open. Neutral probes, such as what happens when a component fails or the load grows tenfold, are not help. Naming the technique, correcting the approach or giving the answer is.
5. Debrief. For each examined point, give a result of `mastered`, `partial` or `weak` with its evidence from the canvas or the answers. Then explain what was missed, with the article as reference.
6. Show the best solution for this scenario, after the results. It never changes a result.
   - Give the solution first, with a drawing or code. Then say where the learner's differs, why the best one is better for these requirements, and when the learner's would be the better choice. Do not restate the learner's solution, which is on the canvas, or the gaps already explained in step 5.
   - Take it from the block's article, or from another block's article when that fits better, and name the source. Say which parts are your own judgment because no article covers them.
   - If the learner's solution is already the best, say so. Do not invent an improvement.
   - Cover only points assessed in this attempt.

## Judge the attempt

Judge each criterion in `pass_criteria["sd-blocks"]`, once each, with its evidence:

- `no_substantive_help`: the learner proposed every mechanism and answer direction. A primer always fails it.
- `within_time_limit`: the drawing and follow-up questions ended within `time_limits["sd-blocks"]` minutes of active time. Unknown elapsed time is not met.
- `points_answered`: met only when every examined point is `mastered`.

Do not decide pass or fail yourself; the server computes it. Show each judgment and point result in the debrief and in the save preview.

## Save

1. Ask for the learner's own short reflection, then preview the canvas save and the review record together and wait for explicit confirmation.
2. Save the canvas with `practice_save_canvas` at the template's path, using a null revision.
3. Call `practice_finish_round`. Put `id: sdb-<block>`, `domain: sd-blocks`, the block's title and the prompt `Review the <title> building block in a fresh scenario.` in `topic`. Put the attempt ID, the actual local completion date, the reflection, `criteria`, `points` (one `{id, result, evidence}` per examined point) and the scenario as `submission` in `attempt`. Add `placement: true` only for a triage review of a familiar block, whose `item` was null, so it is always the item's first attempt. Add the best solution and the difference to `observations`, under **Best solution**.
4. Report the returned stage and next review date. A passed placement starts at the stage that waits `placement_intervals["sd-blocks"]` days. Continue with the next due review, or offer the next block to triage.
