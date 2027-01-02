# Practice Review

The module has three parts:

- Shared review and scheduling. The Obsidian workspace MCP server lists due items, saves ended attempts with any reflection from the learner, and updates review metadata (see **MCP tools**). `00_index.md` opens `scripts/dashboard/practice-review/view.js`: the read-only dashboard for totals, a seven-day schedule, scheduling stages, and domain/status/search filters. Dashboard interactions never record attempts or change scheduling metadata.
- `consumers` in the module configuration registers each module that uses spaced review: whether it is enabled, its own module, its authoritative workflow, its review time limit and an optional `placement_interval`. Algorithm, System Design and SD Blocks use their own skills for guidance, assessment and domain-specific saving.
- `Content/<domain>.md` defines what belongs in a review item, including its neutral prompt, the material to recall, and questions to revisit after an attempt.

Use `algorithm`, `system-design` or `sd-blocks` for the domain. The selected workflow owns practice and assessment. This module owns the closing message, optional reflection and scheduling.

## English conversation and clarification

- Conduct practice and review conversations entirely in English, including module choices, problem prompts, hints, feedback, and reflection questions. Present non-English source material in English while preserving exact identifiers, links, and code. These rules remain active through domain-workflow handoffs and take precedence over their default language choices.
- The Algorithm, System Design and SD Blocks workflows also apply these rules when entered directly. Write new note content, template-derived text, and diagram labels in English while preserving existing filenames, links, metadata identifiers, and historical user content.
- Ask the learner to use English for explanations, interview answers, and reflections. When they reply in another language, ask them to restate their meaning in English before using that explanation or saving the reflection. Keep their own English wording in new records; preserve historical records as written.
- When a reply is unclear, identify the ambiguous phrase and ask a focused question about what they mean. For example, if "calculate directly in the array" could mean building a result list or modifying the input, ask which they intend. Wait for clarification before assessing that claim or recording that reflection; do not infer their intent or silently replace it with a polished interpretation.
- Accept concise, clear English without requiring extra justification or a grammar exercise. Keep clarification neutral during independent attempts. Language clarification alone is not substantive solution help; record any actual problem-solving assistance separately in the assessment.

## What the learner must read

A client may hide text written before a tool call or a choice popup in the same turn. So whatever the learner has to read goes at the very end of the turn, as the final reply, with no tool call after it. Open a choice popup only where its own question and choices hold everything the learner needs, such as choosing a domain. The **Closeout card** holds the result and its buttons together, so it may end a turn: write nothing the learner must read before that call. Only while teaching a point, an SD Blocks primer keeps its own order of text and visuals.

## Interactive entry

`/practice` selects a domain and completes its due reviews. When none are due, it starts a new problem. Use the client's choices when available and honor a domain already supplied in the request or current conversation. The entry has no practice/Review mode menu.

Call `practice_reviews` for the selected domain and use its `overdue` and `today` items, ordered by next review date and stable ID. Start the first item directly, and give the review order in the same final reply. A ready entry of `redos` takes its place among them by date, as **Redos and mistake notes** says. Each review uses its domain’s attempt format, then the **Closing message**. After the save report, a reply of `next` refreshes the queue and starts the next due item. After a card save, go on as **Closeout card** describes. A paused or unsaved attempt stays on the current item. One saved as not finished leaves its item due. Do not start it again in this sitting unless the learner asks: go on with the next due item instead. `upcoming` and `unstarted` items are outside this due-review sequence.

Reviews and new practice never run into each other:

- **Nothing was due at the start**, no review and no redo: enter the selected domain's workflow for a new problem. Without a topic, ask for a new problem or interview question through that workflow's topic-input step; do not reuse the last reviewed topic or automatically restore an unrelated WIP session.
- **After the last due review**: say in the save report, or in one line after a card save, that the domain's due reviews are done, and stop. When one is still not finished, say that the other due reviews are done and name it, such as `Longest Tram Ride is not solved yet, so it stays due.` When the learner named a new problem in the original request, offer it by name and wait.
- **After new practice**: stop, without starting a review. Blocks triaged in the sysd-solve **Pre-problem check** still return to the problem the learner chose, after a reply of `next` or a card save.

Honor an explicit request to continue, pause, stop or change direction. The domain workflow owns initialization, guidance, assessment and domain-specific saving.

Read the workflow that `practice` returns for the selected domain and execute any module guard it declares before a domain action. Practice uses the source's full workflow. Review starts with a neutral prompt and is an independent attempt in every module. `consumers.<domain>.time_limit` supplies each module’s time limit, used as a one-time continuation check-in. When practice has already produced an assessment, the closing message reuses it.

Direct `/practice-review-today [id]` retains its queue listing or selected-item behavior; the automatic review sequence belongs to `/practice`.

## Entries and records

- `Items/<id>.md` is the private source of truth for a review object. Keep its `id` stable across attempts. The note stores its prompt, post-attempt focus, and the history of attempts and reflections. When the original submission already has a vault note, link to it instead of copying it.
- Date fields use the vault machine's local calendar. `review_count` counts rounds, passed or failed. `stage` runs from 0, never passed, to the number of `schedule.intervals`. `last_review` and `next_review` are null until the first attempt is recorded. `last_result` (`passed` or `failed`) and `unmet_criteria` describe the latest round. A redo is not a round: it changes none of these fields, only `redo_ids` and `open_points`. An attempt that was not finished is not a round either: it changes only `unfinished_ids` and `unfinished_on`, and gives a new item its first `next_review`.
- Use the MCP tools for writes to `review_count`, `stage`, `last_review`, `next_review`, `last_result`, `unmet_criteria`, `open_points`, `redo_ids`, `unfinished_ids`, `unfinished_on`, `status`, and `archived_on`. Listing or opening a prompt leaves the dates alone. Archived items stay in history and are omitted from the queue.
- Practice an archived item again by setting `status: active` and `next_review` to the desired due date in its note. It keeps its stage, so passing that review archives it again.
- An archived item refuses new records. Before finishing an attempt at a problem that already has an item, read it with `practice_review`. The tool fails with the error `review_archived` for an item that is not active; treat that error, or any returned item whose `status` is not `active`, as archived. Do not call `practice_finish_round` for it: report that the attempt is judged but not scheduled, and keep the other confirmed saves. Review items are not writable through MCP note tools, so reactivation is a local edit of the note. Once the learner has reactivated the item, record the attempt with its original ID and completion date.
- Keep the approved submission and notes factual. Save a reflection in the learner's own words; when they gave none, omit `reflection` and never invent one. A paused or ongoing session can resume in chat. Record the attempt only after the learner confirms its closing message.

## Schedule

This is the one rule every module follows; modules cannot change it. Its settings are under `schedule` in `system/modules/practice-review/module.md`. Intervals count from the actual day each attempt ends. They are a practical spaced review policy inspired by Ebbinghaus's forgetting curve.

| Result | Next review |
| --- | --- |
| Pass | Move up one stage and wait that stage's interval: 1, 3, 7, 14, then 30 days |
| Pass at the last stage | With `archive_after_final: true`, set `status: archived`, `archived_on` to the completion date and `next_review` to null |
| Pass at the last stage, directly after a failed round | Stay at the last stage and wait its interval once more; the next pass archives |
| Pass at the last stage while a point is still wrong, in a module with redos | Stay at the last stage and wait its interval once more; a pass that leaves no point wrong archives |
| Fail | Keep the stage (`on_fail.step_back: 0`) and retry after `on_fail.retry_days: 3`, but never later than the stage's interval; stage 0 uses the first interval |
| Not finished | Keep the stage and the next review, so the item is still due. A new item is due from that day on |

So a retry after a fail is the next day at stages 0 and 1, and after 3 days from stage 2 on.

Early attempts count like on-time ones. A pause is not recorded and leaves the schedule unchanged; resume the same session and attempt ID. Repeating an `attempt_id` does not record it again.

## Judging an attempt

Judge every ended attempt, including the first attempt at a new problem. An SD Blocks round with a selected point not assessed is closed as `⏸ NOT GRADED`. Each module declares `pass_criteria` in its own `module.md`, referring to `shared_criteria` here by id or adding its own with a rule. Judge every criterion of the module, once each, with the evidence for the judgment. Do not decide the result: the MCP server checks that every criterion was judged and passes the attempt only when all are met, apart from those that are only recorded. The closing message shows the expected result. In an SD Blocks round where a point has fixed checks, judge those checks as **Fixed checks** in `.agents/skills/sd-blocks/SKILL.md` says, and leave the results of those points and the criterion `points_answered` to the server. Below, such a round is a **round with checks**. **Finished or not finished** says what decides in Algorithm and System Design, and **Redos and mistake notes** what differs in a module with redos.

- `no_substantive_help` means the same in every module: the learner proposed every mechanism, approach and answer direction. Neutral interviewer probes are not help; a hint, a named technique, a corrected approach or a revealed answer is.
- `within_time_limit` uses the module's `time_limit`. Work may continue past it to finish, but the attempt does not pass, unless the module only records this criterion.

A module with a `placement_interval` can record an item's first attempt as a placement (`placement: true`). A passed placement moves the item to the stage that waits that interval; a failed one is an ordinary fail.

An active item is overdue when its next date is earlier than today. An item is due today when its next date equals today. Items awaiting their first recorded attempt have a separate list.

## Finished or not finished

In Algorithm and System Design one criterion decides, the one `practice` returns in `finished_by`: `tests_pass` or `all_steps_done`.

| That criterion | Result | Item |
| --- | --- | --- |
| Met | `✅ PASS` | Moves up as **Schedule** says |
| Not met | `⏸ NOT FINISHED`, neither a pass nor a fail | Still due, with its stage and date unchanged |

- **Other criteria** are marked `recorded_only`. Judge them as strictly, with evidence, but help, overtime and weak or unreached core blocks never stop a pass.
- **Mistakes** are only recorded, as **Mistake notes**. There are no redos here: never say that a single mistake comes back.
- **Pause or stop.** A pause ends nothing: judge nothing, send no closing message, and go on later with the same attempt ID. A stop before the criterion is met ends the attempt as not finished. When it is unclear which one the learner means, ask.
- **Saving** an attempt that was not finished is optional. Once saved it is over and cannot change: the next one starts fresh, with a new attempt ID.

## Redos and mistake notes

This section holds only while `practice` returns `redo` for the module, and then goes before the rest of this file. Today that is SD Blocks. For Algorithm and System Design, only **Mistake notes in Algorithm and System Design** holds.

Each examined point has one of three results. Use these words with the learner; the tools and records keep the stored ones.

| Result | Stored as | What happens to the point |
| --- | --- | --- |
| ✅ Right | `mastered` | Nothing is left to do |
| ➖ Partly right | `partial` | It is only recorded, and asked first in the next round |
| ❌ Wrong | `weak` | It comes back alone as a redo after `after_days` days (3), for about `minutes` minutes (5) |

### Judging with redos

- A round fails only when every examined point is wrong. Then the stage stays and the whole round comes again, so its points get no redo. Every other round passes.
- The server judges `points_answered` in every round, with or without fixed checks. Leave it out of `attempt.criteria` and `message.criteria`.
- Help does not fail the round. Judge `no_substantive_help` as not met, and set `helped: true` on the point that got the help: it is then at most partly right.
- Overtime is only recorded. Judge it like any criterion; `recorded_only` in `pass_criteria` marks the criteria that never fail a round.
- A primer never passes. Send `primer: true`: in `attempt` in the text flow, beside it for the card.
- A passed placement with a wrong point starts at stage 1.
- A block is not archived while one of its points is wrong. A partly right point does not hold it back.

### Mistake notes

Write one note for each wrong or partly right point and send them as `mistakes` in `attempt`. With fixed checks, a point is right when all are yes, wrong when none is, and partly right otherwise. A point that is only partly right because of help gets a note too.

| Field | What it says | Example |
| --- | --- | --- |
| `answered` | How the learner answered | The job stays locked until the worker reports back. |
| `right` | What is right | The lock has an end time, so another worker can take the job. |
| `gap` | The difference between the two | A crashed worker never reports back. |
| `remember` | The line to keep | Every lock needs an end time. |

Each field is one line in your own words, never the wording of a check. The notes take the place of **Fix next time**, which these rounds do not have.

### Mistake notes in Algorithm and System Design

Write one note per mistake, with the same four fields and its own `id`, and send them as `mistakes` in `attempt`:

| Domain | What gets a note | `id` |
| --- | --- | --- |
| Algorithm | A wrong pattern or tool, a bug, a missed edge case, or a solution slower than needed. Not a typo or an optional refinement | A short slug you choose, such as `free-workers-first` |
| System Design | Each deep dive and core block answered `partial` or `weak`, and a gap in a step | The id of the deep dive or core block, or the step: `requirements`, `core-entities`, `api`, `data-flow`, `high-level-design` or `deep-dives` |

After an attempt that was not finished, `right` names the one missing idea, never the full solution. Send **Fix next time** lines only when there are no notes, never both.

### Redos

- A redo asks one wrong point again, with a new small scenario. It is not a round: the block's stage and next review stay as they are. Right closes the point, partly right leaves it for the next round, and wrong again brings another redo after 3 days.
- `practice_reviews` lists them under `redos`, one entry per block. An entry is ready when its `due` is not after `date`. Sort the ready entries among the overdue and today items by date, then ID.
- When the block's normal round is due by today, or no later than one day after the redo, the redo is part of that round. It has no entry then. The round asks the point first, and `redo_first` says how many such points there are.
- In the queue and at the start, name only the block, the number of points and the minutes, such as `Job Queue: redo 1 point, 5 minutes`, or `1 point to redo first` for a round. Never say which point.
- Open earlier notes of the point only after the attempt ends.
- A round still examines two or three points and asks no more questions than before.

**Redo** in `.agents/skills/sd-blocks/SKILL.md` says how to run one.

## Closing message

When a graded attempt or a redo ends, or an SD Blocks round ends that cannot be graded, show the closing message once and end the turn. An attempt that was not finished counts as a graded attempt here and below. Never open a choice tool in that turn. The message is both the feedback and the save preview: send no separate debrief, reflection question or second preview.

Use one of two flows, never both at once:

- **Card**, the default when `practice_closeout_preview` is available, writes are enabled and this client shows MCP Apps cards. Follow **Closeout card**. When you cannot tell whether the client shows cards, use this flow.
- **Text** otherwise, without trying the card first. For example, a terminal session such as Claude Code has the tool but shows no card. Send the message as the final reply. In a graded round with checks, or a redo with checks, call `practice_closeout_preview` all the same, for the first message and every update, and send its `closing_message` with the **Replies** as the final reply: it holds the server's results and every check. If a failed call cannot be corrected, write the message yourself, with every check, yes or no, and its evidence.

Parts, in this order:

1. **Heading**: result, title and next review date (or that a pass archives the item), worked out from **Schedule** and the item's `stage` and `last_result`. It is the expected result; the server decides. After an attempt that was not finished, give the unchanged date, such as `still due since 2026-11-11`, and `Stage and date stay as they are` on the next line; for a new item, `due from today until it is solved`. For a redo, see **Headings**.
2. **Results table**: one row per item, `✅ Mastered`, `⚠️ Partial` or `❌ Weak`. Say what the learner showed only for partial or weak. The domain skill names the rows. In a round with checks the server gives the results and lists every check of every examined point with yes or no and its evidence, so add no note to a point with checks. In a module with redos the words are `✅ Right`, `➖ Partly right` and `❌ Wrong`, and below the table each missed point has its mistake note: the line to remember in bold, the gap, the learner's answer, what is right, and then `redo on <date>` or `asked first next time`, or neither when the pass archives the block. In Algorithm and System Design, a row with a mistake note has only its result, and the note stands below the table in the same form, after the row's name and without a date. A note without a row, such as every Algorithm note, stands under **Fix next time**.
3. **Criteria** on one line, such as `No help ✅ · Time ✅ 18/20 min`. Give a reason only for an unmet one. In a round with checks the server writes the one for the points, and one partial point can pass. In a module with redos, leave out the one for the points. Show an unmet one that is only recorded without a ❌, such as `Time 23/20 min, only recorded`.
4. **⚠️ Fix next time**: one short line per gap, saying what to do differently, without repeating the table. Leave it out when there are no gaps, and always in a module with redos.
5. **💡 Best solution**: only when **When to show the best solution** says so.
6. **💭 Your reflection**: only when the learner gave one, word for word in a code block that it cannot close.
7. **📝 To save**: one line naming everything that will be written, and whether each card or item is new or updated.
8. **Replies**: one last line with the short replies that apply, from **Replies** below.

For example, after an Algorithm problem solved with a hint:

```markdown
### ✅ PASS · LC 9001 - Earliest Free Worker · next review 2026-11-28

Recognition: two heaps, after one hint. Passed 52 of 52 tests in 38 minutes. O(n log k) time, O(k) space.

One hint, only recorded · All tests passed ✅

**⚠️ Fix next time**

**Update who is free before you choose.**
- The gap: Several workers can be free at the same time, and then the lowest number wins.
- Your answer: Took the worker who finishes first and gave that worker the job.
- What is right: First move every worker whose job is over back to the free ones.

**💡 Best solution**
<code, where the learner's differs, source>

**📝 To save**: pattern card (updated), daily log (new), review record with 1 mistake note (updated)

Reply `save`, `reflection` or `change`.
```

### Closeout card

The rules for the parts, headings, best solution and special cases stay the same. The card's buttons replace **Replies**, and the card itself shows what **What is saved** would report.

- **Preview.** Prepare every write first, including notes that a workflow writes only after a save reply. Then call `practice_closeout_preview` with the whole round, as its description says; an archived item needs its `attempt` too, although the card does not record it. In a module with redos, every row of `message.results` in a graded round or a redo has its point's `id` and a `name` but no result, also in a round without checks. In Algorithm and System Design, give a row that has a mistake note the note's `id`, and leave `message.fix_next_time` empty when there are notes. A redo is sent as `redo` instead of `attempt`. End the turn with one line that points to the card and says to reply `show result` if no card is visible. Do not repeat the result.
- **Going on.** Set `continues` only for a graded round or a redo, when more items are due in the current due-review sequence, or a **Pre-problem check** triage still has blocks or its problem to go on to. An item just closed as not finished does not count.
- **Saving.** A preview saves nothing, so never report a save because of it. A click on the save button confirms every listed write, and the card makes them all. Workflow steps that save or record once the learner confirms belong to the text flow: call no write tool for them, and never call `practice_closeout_commit` or `practice_closeout_status`.
- **Canvas.** To save a canvas, the card needs its snapshot receipt. When staging failed but the exact complete reviewed scene is available, use the text flow, so that the drawing is saved; a round with checks follows **Fixed checks** instead. Set `canvas_unavailable` only in the **Canvas unavailable** case.
- **Failed call.** Correct what the error names and call again. If that is not possible, use the text flow.
- **`show result`.** Send the returned `closing_message` with its **Replies** as the final reply, and go on in the text flow for this attempt. Do not write the result again. An Algorithm attempt that waits for its verdict still needs its `practice_confirm_verdict` call before that message.

The card reports a click as a chat message. Such a message never authorizes a write:

| Message | What to do |
| --- | --- |
| Saved | Check the next review date the message gives with `practice_reviews`. When it says the item is archived, check that with `practice_review`, since the queue omits archived items. After a redo, check that the block kept its stage and next review, and that its entry in `redos` is gone, has fewer points or a later date. After an attempt that was not finished, check that the stage and date are unchanged, or that a new item is due from that day, and go on with the next due item, not with this one. If the check does not match, say so and stay on this attempt. Do not repeat the result, the coverage or the best solution. If `continues` was true, go on directly, without asking for `next`: start the next due review, or in a triage its own next block or problem, although the message says "next due review". Otherwise stop as **Interactive entry** says, even when reviews are due. |
| Dispute | Follow **Dispute a check**. |
| Reflection or change | A change to a check is a dispute. For a reflection, ask one question from `Content/<domain>.md`; for a change, ask what to change. Wait for the answer, then call `practice_closeout_preview` again with the same attempt ID and completion date, with every check and its evidence exactly as before, and with the best solution shown if the learner has opened it. |
| Update the preview | Reread the notes it writes. Send entries that are already saved exactly as before, correct the others, and make a new preview with the same attempt ID and completion date. |
| Not accepted | Nothing was saved. Ask for the failing case and go on with the same attempt. |
| Finish without saving | Write nothing and stop. |

### Dispute a check

Before a round or redo with checks is saved, the learner may dispute one check at a time, with the card's button or the reply `dispute`. Take several one after the other, each with its own updated message.

1. Ask which check, or why, only if they have not said it, and wait for the answer.
2. Judge only that check again, as **Fixed checks** says, from the canvas and the answers given in the round. An explanation first given after seeing the check is not evidence of what they knew, but it may point to evidence you overlooked.
3. Call `practice_closeout_preview` with `appeal: {point, check}`, the same attempt ID and completion date, and everything else word for word as before. Only this check's result and evidence may change, and a **Fix next time** line or mistake note that depended on it. A point that is now right has no note.
4. End the turn as the flow in use does. When the result stays, say so plainly, with the reason in the check's evidence.

### Headings

Use the first row that applies:

| Case | Heading | Best solution |
| --- | --- | --- |
| Redo | `✅ REDO · RIGHT`, `➖ REDO · PARTLY RIGHT` or `❌ REDO · WRONG`, then how the point comes back and that the block is unchanged | Do not show it |
| SD Blocks, a selected point not assessed | `⏸ NOT GRADED` | Do not show it |
| Finished SD Blocks primer | `📘 LEARNED` | Show it |
| Algorithm with an online judge, solution passed review, verdict not reported | `⏳ PASS once Accepted` | Show it in the save report, once the save succeeds |
| Algorithm or System Design, the `finished_by` criterion not met | `⏸ NOT FINISHED` | See the next section |
| A criterion not met, other than one only recorded | `❌ FAIL` | Show it |
| Every other graded attempt | `✅ PASS` | Show it |

A primer never passes by design, so never present it as a fail, before or after saving. Its criteria line says only that the block was taught in this session, without a ❌; the table still shows how each point of the drawing check went. The record and the schedule are those of any failed attempt.

### When to show the best solution

Hold it back after `⏸ NOT FINISHED`, because the same problem is still due. Show it after every other graded round, in SD Blocks also when points are weak or the learner did not know: the next review uses a new scenario.

If the learner asked for and got the full solution during the attempt, also by giving up, show it in every case. Asking only to stop or finish is not such a request. When it is held back, a mistake note or **Fix next time** line may name the one missing idea, but nothing in the message gives the full design or code. After `show solution`, show it in full, then give the other replies again.

What it contains:

- The solution comes first, as a drawing or code in Markdown text that a note can keep, such as a flow in a code block; a chat visual cannot be saved. Then say where the learner's differs, why the best one is better for these requirements, and when the learner's would be the better choice.
- When the learner's solution is already the best, `Same as yours` is enough. Do not invent an improvement.
- Name the source, and say which parts are your own judgment because no source covers them.
- Cover only what was assessed. Do not restate the learner's solution or the gaps already listed. It never changes a result.

### Replies

These belong to the text flow.

| Reply | When |
| --- | --- |
| `save` | Every graded attempt and redo, unless the next row or a special case replaces it |
| `accepted, save` and `not accepted` | Under `⏳ PASS once Accepted`, instead of `save` |
| `finish without saving` | Under `⏸ NOT FINISHED`; write nothing and stop |
| `show solution` | The best solution is held back |
| `reflection` | Every graded attempt that will have a review record |
| `change` | Every graded attempt and redo |
| `dispute` | A graded round or a redo, with checks; follow **Dispute a check** |

- Accept any clear equivalent. One save reply confirms every write named in **To save**: ask for no second confirmation.
- Apart from System Design step autosave, nothing is written before a save reply. Saving without a reflection skips it.
- `accepted, save` reports the verdict and confirms the save together. When a reply gives only one of the two, ask for the other. `not accepted` saves nothing: the attempt stays open and code review goes on with the same attempt ID.
- After `reflection`, ask one question from `Content/<domain>.md`. After a reflection or a change, send the updated message with its replies.
- The answer to `show solution` and every updated message end their turn like the first message.

### What is saved

- The saved record stays complete: attempt ID, paths, scenario or submission, evidence for every point and criterion, and sources. Do not show these in the message, but show them, or any file's full text, when the learner asks. For a point with fixed checks the server saves only a count, such as `2 of 3 fixed checks met`. Never put the text or evidence of a check in anything else that is saved, such as **Fix next time**, `observations`, the best solution, a mistake note or a criterion's evidence: name the gap in your own words.
- `observations` holds **Fix next time** as shown, if the message has it, plus the best solution in full with its sources when it was shown before saving. When it was held back and not opened, save the note `Best solution not viewed` instead. Under `⏳ PASS once Accepted`, save the note `Best solution shown after saving`.
- In the text flow, after saving, send one save report as the turn's final reply: the server's result and the next review date or archiving. For an attempt that was not finished, say that it is saved and that the item stays due with the same stage and date. For a redo, report its result, how the point comes back, and that the block is unchanged. For a primer, report only `📘 LEARNED`, that it is saved, and the next review date. Below it, show the **Coverage tables**, or the best solution that waited for the verdict.
- When more reviews are due, or a **Pre-problem check** triage still has blocks or its problem to go on to, end the save report by naming what comes next and saying to reply `next`. Take the next review from the queue already read: do not refresh it, open a canvas or start the next item in that turn.
- After a failed or partial save, stay on this attempt and report what was and was not saved, without offering `next`. Say to reply `retry`, which retries only the missing write with the original attempt ID and date.

### Coverage tables

In the text flow, once a graded SD Blocks or System Design round and all its files are saved, show the tables in the save result's `coverage` below the report. A redo has none. For example:

```markdown
**Dealing with Contention · 2/3 covered**

| Point | Examined | Last result |
| --- | --- | --- |
| Conditional writes (this round) | 2 | ✅ Mastered |
| Retry after a lost race | 1 | ⚠️ Partial |
| Lock expiry | 0 | - |
```

- Show every row, in the order and with the counts returned, and mark those with `this_round`. Never sort or count by hand. Leave out a table whose `total` is 0.
- In a module with redos, write the last result as ✅ Right, ➖ Partly right or ❌ Wrong.
- Use `name` as it is, apart from capitals. Do not add a description: it often holds the answer.
- Show the tables in chat only. Never write them, or the names of items never examined, into a note.
- With `status: unavailable`, the round is still saved: say in one line that the table is unavailable, and do not save again. Say nothing when the reason is `problem_not_named` or the result has no `coverage`.

### Special cases

- **Canvas unavailable**: **To save** says "record only, no canvas", and the reply is `save record`. Never offer to save a canvas that is not available.
- **Archived item**: the heading says "archived, not scheduled" instead of a date. Do not offer a review record; `save` covers only the other files, and is left out when there are none.
- **Writes disabled**: say that nothing will be saved, and leave out `save`. Under `⏳ PASS once Accepted`, offer `accepted` instead of `accepted, save`, and show the best solution after it.
- **`⏸ NOT GRADED`**: the heading says the next review is unchanged, and the table marks the open points `➖ Not assessed`, the only case with this fourth state. Leave out the criteria line. Do not call `practice_finish_round`. The only replies are `save canvas`, when the canvas is available, and `finish without saving`. Then stop: the item keeps its due date, and a block without an item stays without one.
- **Redo not assessed**: when the learner stops before the point can be judged, send no closing message and save nothing. Say in one line that the redo stays due.

## MCP tools

The Obsidian workspace MCP server is the only implementation of scheduling, both in local sessions and in other clients. Local practice calls the same tools.

| Tool | Use |
| --- | --- |
| `practice` | Check that a module can be reviewed and return the schedule rule, its workflow, time limit, pass criteria and entry instructions. `time_limits`, `pass_criteria` and `placement_intervals` are keyed by domain, also for a single-domain call: `time_limits["system-design"]`, `pass_criteria.algorithm`. So are `redo`, which names only modules with redos, and `finished_by`, which names the criterion that decides in Algorithm and System Design. Without a domain it lists every module with the reason any is unavailable. For `sd-blocks` it also returns `blocks`, every block of the map with its item. |
| `practice_reviews` | One domain's `overdue`, `today`, `unstarted`, and `upcoming` lists, already ordered by date and stable ID. In a module with redos also `redos`, and `redo_first` on a review. `unfinished_on` marks a due item whose latest attempt was not finished. |
| `practice_review` | One item's prompt, source and scheduling metadata, without its history. Read the note after the attempt when comparing past evidence. An SD Blocks item also returns its `block` with the points in **Asking order**. In a module with redos each point also has `open`: null, or its state with its `redo` date. |
| `practice_add_review` | Register `id`, `domain`, `title`, and `prompt`, with optional `source`, `review_focus`, and `concept_ids`. An existing item is returned unchanged with `created: false`. |
| `practice_finish_round` | Confirmed completion in every enrolled module: ensure the item exists, record the attempt and verify its schedule. In Algorithm and System Design, `finished` in the result says whether it was finished. Pass the System Design `progress_path` to close its session. |
| `practice_finish_redo` | Record the redo of one wrong point in the text flow. |
| `practice_closeout_preview` | Show an ended round's or redo's closing message as a card with its save buttons, as **Closeout card** describes, and return the same message as text. `appeal` names a disputed check. It writes no note. Only the card calls `practice_closeout_commit` and `practice_closeout_status`. |
| `practice_confirm_verdict` | Prepare the save of an Algorithm solution that passed review. algo-solve **Close the attempt** owns its use. It does not exist when writes are disabled. |
| `practice_record_review` | Record one ended attempt on an existing item. |
| `practice_block_template` | A fresh SD Blocks review canvas showing the scenario, at `Blocks/Reviews/<block>/`. With `points`, the server also fixes the examined points and their checks for the attempt; this changes no note and needs no confirmation. With `redo: true` and exactly one point, it is the canvas of a redo. |
| `practice_block_checks` | The fixed checks of an SD Blocks attempt, once the learner has submitted the drawing. **Fixed checks** in the sd-blocks skill owns its use. It does not exist when writes are disabled. |
| `practice_design_outline` | System Design follow-ups for an item `id`, or for `concept_ids` before registration. With `problem`, also the problem's `deep_dives` in **Asking order**. |
| `practice_design_preflight` | A System Design problem's core and supporting blocks with their SD Blocks reviews and gaps, by `problem` id or `breakdown` title. |
| `practice_rebuild_design_profile` | Rebuild `Learning/Practice/System-Design/Profile.md` from session assessments. |

An attempt has `attempt_id`, `completed_on`, the actual local day the attempt ended, and `criteria`: one `{id, met, evidence}` per criterion the module declares. Optional fields are `reflection`, `submission`, `observations`, System Design `concept_observations`, `problem` and `deep_dives`, and `placement` where the module declares a `placement_interval`. A System Design `problem` is the id of the topic's row in the Problems table of `Blocks.md`. SD Blocks attempts also require `points`: one `{id, result, evidence}` per examined point, with `result` `mastered`, `partial` or `weak`. A point with fixed checks takes `{id, checks}` instead, with one `{id, result, evidence}` per check, `result` `yes` or `no` and evidence of at most 500 characters. In a module with redos, a point may have `helped`, and the attempt `primer`. `mistakes` holds the mistake notes. System Design `deep_dives` have the first shape, one per deep dive asked, and require `problem`; they never affect the pass result. Reuse the same `attempt_id` and `completed_on` when retrying a save; a repeated `attempt_id` is recorded only once.

`practice_finish_round` with a System Design `progress_path` stores `concept_observations` in a `practice-observations` YAML fence under the session's Assessment. Without that path it only registers the attempt and schedule.

Each observation has `observation_id`, `concept_id`, `performance` (`mastered`, `partial`, `weak`, or `uncovered`), `summary`, and `anchor`, and an optional `block`: the id of the `Blocks.md` block it concerns. It never changes an SD Blocks review. Once any observation is tagged, the Profile groups concepts by block. Its `attempt_id` defaults to the enclosing attempt and must match it; `date` defaults to the completion date. `learner` defaults to true; interviewer-supplied answers must not be credited as learner evidence. Use the same optional `error_id` for the same error across attempts so it can be identified as repeated. Use `date` for the answer date and `evidence_order` for its known chronological position among that day's answers, including across sessions. Do not invent historical timestamps or ordering. Legacy observations without ordering use stable session-path order and their saved order within each note to break same-day ties.

Observations are deduplicated by `observation_id`; conflicting copies fail instead of overwriting evidence. The latest dated, ordered learner answer determines the current conclusion; `uncovered` does not replace an evidenced answer. Earlier observations and contrary evidence remain available. An error is repeated only when it occurs in two distinct attempts. A failed profile rebuild preserves the existing profile; retry `practice_finish_round` with the same attempt ID and confirmed payload without advancing another round.

`practice_design_outline` returns this problem's concepts first, then in-scope weak or uncovered follow-ups and mastered-concept spot-checks. Follow-ups cite saved evidence when available; a concept without learner evidence receives a first diagnostic question. Save the same `concept_ids` on the item during registration. With `problem`, the id of the Problems row, it also returns `deep_dives`: one `{id, title, asked, last_result, last_asked}` per numbered deep dive in the problem's breakdown, in **Asking order**. The list is empty when the breakdown has none. sysd-solve **Step 6** owns how a round uses the list.

### Asking order

The server returns an SD Blocks item's points and a problem's `deep_dives` in the order a round should ask them. In SD Blocks, the points the latest recorded round left `weak` come before all others, then those it left `partial`. In a module with redos, the points that are still wrong come before these, then those still partly right, also when a later round did not ask them. For the rest:

1. Never asked, in the order of the source note.
2. Last answered `weak`, then last answered `partial`; within each, least recently asked first.
3. Last answered `mastered`: fewest `mastered` results first, then least recently asked.

Remaining ties keep the order of the source note. Only `mastered` results count in group 3, so earlier `partial` or `weak` answers do not push an entry back. An attempt that was not finished does not change the order. Use the order as returned; never sort or count by hand.
