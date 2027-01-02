---
name: sysd-solve
description: >-
  System design practice workflow - Delivery Framework guidance, review, pattern card logging. Use for /sysd-solve or system design interviews.
disable-model-invocation: true
---

<!-- module: system-design -->
> [!GUARD] Read `system/modules/system-design/module.md`. If `enabled: false` → reply "⛔ Module **system-design** is disabled. Enable it via `/module-toggle system-design`." and STOP. Do NOT proceed.

> Read `system/modules/practice-review/module.md` before starting or resuming. If disabled, explain that System Design requires spaced review, offer `/module-toggle practice-review`, and stop. If its enabled state cannot be verified, report that and stop.

Solve System Design problem: $ARGUMENTS

Read `Learning/Practice/System-Design/AGENTS.md` for module instructions.

## English conversation

Read and apply **English conversation and clarification** in `Learning/Practice/Review/AGENTS.md` for both direct invocations and `/practice` handoffs. Coach messages, learner explanations and reflections, and newly authored notes and diagram labels use English. Clarify unclear replies before assessing their meaning or recording them.

## Attempt type

Use the stable review item ID for this design problem across chats and sessions.
Check the review queue for that ID. For an existing item, read its summary with
`practice_review`. If lookup fails, retry the lookup before continuing.

- **New practice.** The topic has no review item yet. Coaching is allowed: let the learner draw first, ask them to trace one request, then give one targeted question or hint at a time. Leave the next edit to them. Register the item during the confirmed completion save.
- **Archived.** The topic's item is archived: `practice_review` fails with `review_archived`, or returns an item whose `status` is not `active`. Practice it like new practice, but it cannot be recorded until reactivated: follow the archived-item rule in `Learning/Practice/Review/AGENTS.md` and do not call `practice_finish_round` for it, because finishing would bind the session to a registration that cannot complete.
- **Review.** The topic has an active item. Before starting fresh, check this item's open WIP sessions for its own **Core coverage checkpoint** without a completion date. Offer to resume it with its round ID, active time and neutral questions; only restore its working design if the learner chooses that continuation. If the learner explicitly wants a fresh attempt instead, select an unused replacement path using Phase 0's folder rule before offering to retire the old checkpoint: preview one progress.md update that replaces the `system-design/wip` tag with `system-design/retired` (preserving other tags) and changes the heading to **Retired coverage checkpoint**. Do not mark it done, set a completion date or register a result. Verify that change before opening a fresh attempt; if declined or unsaved, pause rather than silently starting a second round. For a new review start from the neutral prompt and keep prior solutions and canvases closed until the attempt ends. Let the learner drive. Clarify the current functional flow during High-Level Design. In Deep Dives, follow **Step 6: choose and ask the deep dives**. Hold design feedback until the closing message.

Both are judged the same way (see **Judge the attempt**). There are no guided rounds or fixed round counts: the item's stage and the global schedule rule decide when it is reviewed next. Interviewer probes that ask the learner to explain or extend their own choices are not help. If the learner asks for guidance at any time, give it, keep the drawing, current step and UUID, and track it: substantive help fails `no_substantive_help`.

Announce the topic, whether this is new practice or a review, and the item's stage. Assign a UUIDv4 to a new attempt and use it as its attempt ID; progress.md saves it as `round_id`. Once the problem's row is known (see **Discover the assessment objectives**), call `practice_design_outline` with `id` for a registered item. Before registration, call it with `concept_ids` using the topic's concept list and retain that list as `concept_ids` for completion registration. Add the row's id as `problem` when there is a row; it often differs from the item's id, so never derive one from the other. **Step 6** uses the result.

After the learner confirms the closing message, record the attempt once, with the same UUID. Checkpoints, resumes and retries keep that ID.

## Judge the attempt

When the learner stops, apply the coverage gate at the start of Phase 2 before giving feedback. A coverage-only stop gets a neutral checkpoint offer without a closing message. Only on the graded path judge the ended attempt, including new practice. Judge each criterion in `pass_criteria["system-design"]` from `practice`, once each, with the evidence for your judgment:

- `no_substantive_help`: the learner proposed every mechanism, approach and answer direction. A hint, a named technique, a corrected approach or a revealed answer is help.
- `within_time_limit`: the attempt reached the end of Deep Dives within the System Design time limit (`time_limits["system-design"]`) of verified active time. Continuing past the check-in is allowed, but this criterion is then not met. Unknown elapsed time is not met.
- `all_steps_done`: all six steps were completed.
- `core_blocks_partial`: use the Problems row found while discovering the objectives, and submit its id as `problem`. Met when every block in its `core` column has assessed learner evidence tagged with that `block` in this attempt, and none is `weak`. Ignore `uncovered`: it is not assessed evidence, even alongside `mastered` or `partial`. The server checks this judgment. For a problem without a row, judge it on the item's `concept_ids` instead and leave out `problem`.

The MCP server checks that every criterion was judged and computes the result.

## Phase 0 - Initialize the Solution folder

> [!WARNING] `Solutions/` content is excluded by `.gitignore`, except for `AGENTS.md` and `00_index.md`. To find WIP sessions, use shell `ls` to enumerate folders and read each `progress.md` frontmatter. Do not use `Glob` or `Grep`: they respect `.gitignore` and can silently return no results, causing a false conclusion that no session is in progress.

For all resume decisions, a WIP folder qualifies only while its attempt has no recorded `round_completed_on` date and is not marked **Retired coverage checkpoint**. Never offer a retired attempt for resume or registration. Offer Finish registration for an ended WIP attempt. Reuse its saved topic ID, attempt ID (`round_id`) and completion date. For a scheduled review, first check the matching topic's WIP progress for a saved **Core coverage checkpoint** without `round_completed_on`. Offer to continue that same attempt with its saved `round_id`, active time, step and outstanding questions. Do not start a second attempt automatically. Otherwise a scheduled review starts fresh even if an earlier folder has pending saves.

### Automatic resumption with no arguments

When `$ARGUMENTS` is empty for a direct `/sysd-solve` invocation:

1. Run shell `ls Learning/Practice/System-Design/Solutions/` to enumerate subfolders. Read each `progress.md` and check for the `system-design/wip` tag. Follow the warning above rather than using Glob/Grep.
2. **One WIP session** → restore it using **Resume a session** below, checking both progress.md and Excalidraw, and continue from the interrupted step.
3. **Multiple WIP sessions** → list the topic, start date, and current progress of each, then ask which one to continue.
4. **No WIP sessions** → reply that no practice session is in progress, and suggest a problem as described in **Choose a new problem**.

When `/practice` hands off to a new problem without a topic, suggest one as described in **Choose a new problem** and wait, instead of automatically restoring an unrelated WIP session. A new independent review (not a continuation of its own core coverage checkpoint) starts from its neutral prompt and uses Phase 2 after submission; do not restore old designs before that attempt.

### Choose a new problem

`practice` with domain `system-design` returns `roadmap`, the learning plan's progress. Reuse that result only when this conversation already has it and nothing has been saved since, such as an attempt, a review or a triage. A save can finish the suggested problem or change its gaps. Otherwise, including a direct `/sysd-solve` and an overview handoff, call `practice` with domain `system-design` again before suggesting a problem: the overview carries no `roadmap`, and the call only reads. When its `status` is `ready` and it has a `next` problem, suggest that problem by default: its title, phase and core gap count from `next.preflight` (see **Pre-problem check**). Do not show its `focus`, which names the technique the problem trains. Say when the check is unavailable, with its `error`. Let the learner choose another problem instead. When the roadmap is complete (`next` is null), say so. When it is null or `unavailable`, give the returned `reason` if any. In those cases ask for a problem, for example `/sysd-solve Design YouTube`.

### With arguments

1. Extract the short topic name from `$ARGUMENTS`, such as "Design YouTube" → "YouTube" or "Bitly" → "Bitly".
2. Use shell `ls Learning/Practice/System-Design/Solutions/` to enumerate matching `<topic>-*` folders. Do not use Glob/Grep.
   - **A progress.md qualifies for WIP resumption** → use **Resume a session** to check progress.md and Excalidraw, then continue from the interrupted step.
   - **A progress.md has `system-design/planned`** → run the **Pre-problem check** first. Once the learner starts the design, either directly or after any triage, replace that tag with `system-design/wip`. Then check both files using **Resume a session**, and continue from the recorded next step. Start at Step 1 if the session is empty.
   - **Matching folders exist, but none are resumable or planned** → tell the learner how many times they have practiced the topic and ask whether to start another attempt.
   - **No matching folder exists** → create a Solution folder and files as described below.

3. **Create a Solution folder**:
   - Under `Learning/Practice/System-Design/Solutions/`, use `<topic>-<today>` only if unused. For a collision use `<topic>-<today>-<new-round-UUID>` (generate another UUID if occupied). Keep the chosen path for the whole new round. Never reuse a retired folder.
   - Create the chosen folder and its files create-only. If creation races with another attempt, stop and select a new unused path; never overwrite existing progress or drawings.
   - Run `node scripts/sd-excalidraw-template.js "<topic>"` and save the output to `<topic>.excalidraw.md` in that folder.
   - Create progress.md with this frontmatter:
     ```yaml
     topic: <full problem description>
     started: <today>
     source: Hello Interview
     excalidraw: "[[Learning/Practice/System-Design/Solutions/<chosen-folder>/<topic>.excalidraw]]"
     tags: [system-design/wip]
     ```
     Include an empty Progress table with all six steps marked ⬜, empty Pending Questions and Key Learnings sections, and an empty Next Session section.

4. Tell the learner: "The Solution folder is ready. Open Excalidraw to start drawing." Use the same verified canvas wikilink as progress.md, substituting the actual chosen folder (including any UUID suffix).

For new practice, run the **Pre-problem check** before step 3 creates the folder, and before a planned skeleton becomes WIP or its canvas is opened. A planned skeleton stays planned while the learner triages blocks or stops before starting the design, so it is never offered as a session to resume.

### Discover the assessment objectives

Once the topic is known, prepare privately before the first interview question in either mode, including scheduled reviews. Resolve the topic through the Question Breakdowns index described in the module guide. Read the matching breakdown, then look up relevant notes in `Learning/Practice/System-Design/Core Concepts/`, `Key Technologies/` and `Design Patterns/` (all under the same System-Design folder). Read only notes relevant to this problem. If a reference is missing, use the available sources and the agreed scope; identify any unsupported assessment as such in progress.md.

Find the problem's row in the Problems table of `Learning/Practice/System-Design/Blocks.md` by its breakdown note now, and keep the row's id for `problem`. Every block in its `core` column is an essential objective, judged by `core_blocks_partial`: plan where in the attempt the learner can show it, and do not apply the completion rule while a core block has no learner answer. A problem without a row has no core blocks beyond its `concept_ids`.

Choose the other essential objectives and distinguish supporting knowledge. In Deep Dives, the essential objectives are what **Step 6: choose and ask the deep dives** selects, plus any core block assessed there. For each essential objective, specify its stage, knowledge category, and what the learner could demonstrate to satisfy it. Refine the selection once requirements are agreed. Keep reference solutions, pattern names and expected mechanisms out of the neutral prompt and public checkpoint summary before the independent attempt. The learner may demonstrate the same understanding through a different sound design.

### Pre-problem check

New practice only: a scheduled review stays neutral, so it never names the problem's blocks before the attempt ends. Once the breakdown is resolved, call `practice_design_preflight` with its note title as `breakdown`, or with the row's id as `problem`. The result lists the problem's `core` and `uses` blocks, each with its SD Blocks `review` and `gap`:

- `not_enrolled`: the block has no review yet.
- `last_failed`: its latest review failed.
- `null`: no gap. An archived block has finished its schedule.

`core_gaps` counts the core blocks with a gap.

A block's name names a technique, and naming a technique before or during the attempt is substantive help. So the result stays private unless the learner chooses triage: tell the learner only how many core gaps there are.

- **Two or more core gaps, at least one of them `not_enrolled`.** Offer triage of the `not_enrolled` core blocks before the problem. Explain that triage names the blocks the problem needs, so this attempt will then not meet `no_substantive_help` and is retried as **Schedule** in `Learning/Practice/Review/AGENTS.md` says. Let the learner choose:
  - **Triage.** Triage each core block whose gap is `not_enrolled`, one at a time, following **Triage** in `.agents/skills/sd-blocks/SKILL.md`, after loading SD Blocks with `practice` and domain `sd-blocks` for its points and pass criteria. The learner chooses, for each block, to be taught first with a primer or tested now with a placement review. Then return to this problem. If any block was triaged, judge `no_substantive_help` not met, citing the triage.
  - **Start now.** Name no block, and start the problem.
- **Otherwise**, with fewer than two core gaps or only `last_failed` ones, start the problem without naming any block.
- **`sd_blocks` is `unavailable`.** The blocks have no reviews. Say that the check could not see them, and start the problem.
- **`problem` is null.** Blocks.md has no row for this breakdown. Start the problem. After the closeout, once the best solution has been shown, draft a row for the learner to confirm: an id from the breakdown's title in kebab-case, `[[Question Breakdowns/<title>]]`, and `core` and `uses` taken from the patterns and technologies the breakdown relies on, using only block ids from Blocks.md. A block may not be in both columns. The learner maintains Blocks.md, and the MCP server only reads it. In a session with file access, add the confirmed row to the Problems table. Otherwise, give it to the learner to add. The server sees the row once the vault syncs. This attempt has no `problem`, so `core_blocks_partial` is judged on `concept_ids`.

Every core block is already an essential objective (see **Discover the assessment objectives**), assessed at its own stage whatever the number of gaps. For a core block with a gap that was not triaged, `last_failed` or `not_enrolled`, make that assessment a neutral question that does not name its technique. A supporting block with a gap gets no Deep Dives question of its own, except in the fallback of **Step 6**, within its limit and after the core blocks assessed there. Record the supporting gaps left out as future learning in progress.md.

Save the result in progress.md with the closeout, and show it only if the learner asks after the attempt ends. A weak answer about a tagged block brings its review forward (see **Phase 3**).

### Pre-created roadmap problems

A learning plan may create Solution skeletons before practice begins. Their progress.md uses `tags: [system-design/planned]`, with all six steps marked ⬜.

- A planned problem is not a WIP session. A direct `/sysd-solve` without arguments must not list or automatically resume it.
- When the learner specifies that problem, run the **Pre-problem check**, then switch its tag to `system-design/wip` as described above once the design starts, then begin guidance.
- The dashboard shows planned problems as unstarted, with links to their existing progress files.

### Resume a session

> [!WARNING] For every resumed session, including automatic WIP resumption and explicitly selected wip/planned sessions, read both progress.md and Excalidraw. The learner may have drafted FR/NFR, estimates, entities, or APIs on the canvas without updating progress.md. Reading only progress.md can repeat questions they have already answered.

1. Read the session's progress.md for the Progress table, Pending Questions, Key Learnings, and next-step section. Preserve legacy section names in existing files.
2. Use shell `ls` on the session folder to find its `*.excalidraw.md` file. The filename uses the original short topic name and may differ from progress.md's full `topic` or the current `$ARGUMENTS`; use the actual listing. Read the text between `## Text Elements` and `%%`. This is uncompressed canvas text; there is no need to decompress the Drawing section's compressed-json.
3. **Compare both sources**, ignoring the template placeholders listed below:
   - If Excalidraw contains drafts missing from or inconsistent with progress.md, first synchronize progress.md:
     - Add the drafts to the relevant step's Notes and Key Learnings.
     - Update that step's Progress marker (⬜/🔄/✅) to reflect actual completion.
     - Update the next-step section to the current next action so resumption does not use a stale pointer.
   - If both agree, or Excalidraw contains only template placeholders, resume from progress.md's next step.
4. Restore the assessment state described below. For older checkpoints, reconstruct it once from the reference, saved progress and canvas. Apply the completion check before continuing. Continue from the recorded next step without asking again about content already clear on the canvas. Focus on missing or empty parts. If the next-step section is empty and the canvas contains only placeholders, begin at Step 1.

> [!NOTE] Template placeholders are not learner content. `node scripts/sd-excalidraw-template.js` pre-fills the following fixed skeleton, which does not establish that a step is complete:
> - Headings such as `Design: <topic>`, `1. Requirements`, `Functional Requirements`, `Non-Functional Requirements`, `Below the line (out of scope)`, `Back-of-Envelope`, `2. Core Entities`, `3. API / Interface`, `4. Data Flow`, `Write Flow:`, `Read Flow:`, `5. High-Level Design`, and `6. Deep Dives`.
> - Empty numbered placeholders, such as a list of numbers 1 through 5 or 1 through 2 with no actual text.
> - Empty estimate prompts: `- read/write ratio:`, `- QPS:`, and `- storage:` with no value after the colon.
> Count these as draft content only after the learner adds or replaces them with actual text.

## Automatic checkpoints during Phases 1 and 2

Before advancing to the next numbered step, checkpoint the current session's exact Excalidraw drawing and progress.md in Obsidian. This includes leaving Deep Dives for the Final Design canvas section or Phase 2. Save the latest learner edits first and verify the drawing, then record the completed step and next step in progress.md. Treat this transition as a checkpoint even when fewer than three exchanges have passed. Step-transition autosave is enabled for these two session files. Announce it when starting or resuming and checkpoint without a separate prompt at each step. If the learner opts out, skip both checkpoint writes and advance in chat. Set the session checkpoint’s **Saved** field to “Unsaved” and retain the active drawing and draft progress.

If either write fails, keep the drawing open and the transition pending. Report which file was verified and retry the outstanding write using the same session. Preserve concurrent edits. A checkpoint does not complete the attempt or advance spaced repetition. Honor an explicit finish request by entering the Phase 2 coverage gate even if a save is pending.

During guidance, read and update progress.md when any of these conditions applies:

1. **A step changes status**: ⬜ becomes 🔄 (in progress) or ✅ (complete). Update its Progress row and Notes.
2. **A key design decision occurs**: the learner makes an important choice or learns a key concept, such as "302 vs 301" or "a cache is needed for 100K QPS". Append it to Key Learnings.
3. **A pending question emerges**: append an issue requiring later resolution to Pending Questions.
4. **At every checkpoint**: update the next-step section to the current next action.

Write only when state actually changes. An ordinary question such as "What is QPS?" does not require a checkpoint after the explanation.

When a canvas client supplies review timing, retain it as optional session
metadata. On the next approved progress.md save, append the submitted timing
objects to the `canvas_reviews` frontmatter list. Preserve each review's UTC timestamp and sequence, the stopwatch state, total elapsed seconds at the click, and the timed interval since the last
successful review. When the learner starts a timer, retain its start timestamp.
Untimed reviews have an idle timer and zero elapsed time. Paused time is excluded.
Deduplicate by review timestamp and sequence. Only record supplied measurements, and assess the
design independently of elapsed time.

Track the reference-derived objectives privately throughout the attempt. For each one, keep its knowledge category, primary or supporting role, completion criterion, status (open, demonstrated, or assessed with a gap) and evidence.

Until the attempt ends, keep every learner-visible checkpoint, save preview and progress.md neutral. Record the current step, the learner's stated choices and open questions, each Deep Dives question already asked in its neutral wording with the learner's answer, the time-limit check-in threshold and decision, verified elapsed time and source (or unknown), any help given, and whether the attempt continues or pauses. Keep reference-derived targets, pattern names, criteria and gap assessments private. On resume, rebuild the private assessment from the matching references and reconcile it with the learner's recorded evidence and canvas before asking another question. In Deep Dives, call `practice_design_outline` again: the unfinished round is not in its history, so it selects the same deep dives. Match them to the recorded questions and answers, and ask only the ones not asked yet. The confirmed closeout adds the objectives, evidence, strengths, remaining essential gaps, unassessed objectives, future learning and stopping reason to progress.md. Apart from the coverage tables after the save, show them only if the learner asks.

Checkpoint roughly every 3-5 exchanges rather than on every reply.

## Session status in chat

Show the learner where the session stands with a **Session checkpoint** list followed by a **Delivery Framework** table:

- when a session starts or resumes, before the first question;
- whenever a step starts, completes, or is reopened;
- when the learner pauses or ends the sitting;
- whenever the learner asks where they are.

Do not repeat it on ordinary turns within a step.

```markdown
**Session checkpoint**
- **Problem:** <topic from progress.md>
- **Source:** <source>
- **Started:** <started date>
- **Attempt:** <new practice, or review at stage N>
- **Current step:** Step <n> - <step name>
- **Previous focus:** <last completed step or key decision, or "None yet">
- **Next:** <next action>
- **Saved:** <"Up to date" or what is not yet saved to progress.md>

**Delivery Framework**
| Step | Status |
|------|--------|
| 1. Requirements | ✅ Done |
| 2. Core Entities | 🔄 In progress |
| 3. API / Interface | ⬜ Pending |
| 4. Data Flow | ⬜ Pending |
| 5. High-Level Design | ⬜ Pending |
| 6. Deep Dives | ⬜ Pending |
```

Derive statuses from progress.md, the canvas reconciliation in **Resume a session**, and progress made in this conversation. Use the same ⬜/🔄/✅ meaning as the Progress table. Showing the status is not a save; report unsaved progress in **Saved** instead of implying it was written.

## Phase 1 - Guide the design

1. Receive the problem name or description.
2. Confirm scope and key constraints.
3. Guide the learner through the six-step framework without directly giving a complete design.
4. Use targeted questions to support their thinking at each step.

**New-practice prompts** (in a review, use the review pacing in **Attempt type**):

- Start with Requirements: "What are the three core functions of this system? What are its non-functional requirements?"
- Guide estimates during Step 1: "What is the expected DAU? Read/write ratio? Storage scale?"
- Progress through Core Entities → API → Data Flow → High-Level Design → Deep Dives.
- If the learner remains stuck for more than two exchanges, offer a more direct hint, still short of a complete design.
- Give a complete design only when explicitly requested, for example "show me the design" or "I give up".
- Use the module's **Core principles** in `Learning/Practice/System-Design/AGENTS.md`: derive architecture from requirements, make tradeoffs explicit, estimate scale, and design incrementally.

**Hello Interview Delivery Framework**:

1. Requirements: functional requirements, non-functional requirements, and back-of-envelope estimates.
2. Core Entities: entities and relationships, focused on business concepts.
3. API or Interface: core interfaces and their inputs and outputs.
4. Data Flow: the complete path from a request to storage or a response.
5. High-Level Design: let the learner sketch the minimum components and trace each agreed functional requirement from its trigger to its outcome, including user requests, scheduled jobs and event-driven work where applicable. Assess the essential Core Concepts and Key Technologies through those flows: what each component does and why its technology or architectural tradeoff fits. While they are explaining, give them room to finish. If a functional path is missing, ask one question about that path. Advance once every agreed functional requirement has a working path and those choices have been assessed.
6. Deep Dives: follow **Step 6: choose and ask the deep dives**.

**Step 6: choose and ask the deep dives**

`deep_dives` in the outline result lists the breakdown's own deep dives, already in the **Asking order** of `Learning/Practice/Review/AGENTS.md`. A problem's deep dives are covered over several rounds, at most three per round.

- **Select.** Take the first three, or all of them when there are fewer. Do not skip or swap one. Read its section in the breakdown for what a sound answer shows.
- **Ask.** Ask them one at a time, in that order. Give each a neutral scenario: the situation, its scale or failure, and what to explain. Name no technique and do not quote the title. State any requirement the scenario needs that the learner's scope lacks. Assess the mechanism, a relevant failure and the essential tradeoff. A deep dive the learner has already answered earlier in the attempt counts as asked, with that evidence; do not ask it again or replace it.
- **Cover the core blocks.** The deep dives may not cover every core block. Ask about an uncovered one separately, in step 5 or 6, with a neutral question. It does not count towards the three and gets no deep dive result, even when it touches on another deep dive.
- **Keep the selection private.** Before the attempt ends, do not tell the learner which deep dives are planned, which are not, or their history.
- **Record.** Give each asked deep dive a result of `mastered`, `partial` or `weak`, with evidence from the learner's own answers. One that was not asked gets no result. Neither a result nor an unasked deep dive decides a pass criterion. An answer that is also evidence for a core block still counts under `core_blocks_partial`.
- **Fallback.** When `deep_dives` is empty, or the problem has no row, select up to three primary Design Patterns supported by the breakdown and agreed requirements, and assess each in the same way. Ask the concepts in this problem's `concept_ids` first, then the outline's in-scope weak or uncovered follow-ups in a new scenario. A mastered concept can take one variant. Do not ask about a concept outside this problem. Record no deep dives.

**When to end the interview**

Before every follow-up or canvas-review request, update objective statuses from the conversation, canvas and saved progress. Apply these rules in order:

1. On a finish request, start Phase 2 immediately. On a pause request, save the open attempt for resumption.
2. Once all essential objectives have been assessed, start Phase 2 in the same turn. An evidenced gap can be a final finding. Advance past a sufficiently assessed stage. Ask a follow-up only when it could materially change the assessment of an essential objective in the current stage. Otherwise start Phase 2 and keep optional improvements for progress.md.
3. Before the next substantive question, compare verified active minutes with the System Design time limit that `practice` returns (`consumers.system-design.time_limit` in the practice-review module). When the threshold is reached or passed and objectives remain, ask “Would you like to continue until we finish, or move to the final review now?” Wait for the answer. If the learner continues, finish the remaining steps; `within_time_limit` is then not met. If they finish, start Phase 2.
4. Use stopwatch intervals or learner-confirmed active time. Exclude pauses, and count each interval once across resets and resumed sittings. Unknown elapsed time cannot trigger the check-in. Preserve verified active time and the check-in decision in the checkpoint; restore them on resume. A new attempt starts with a fresh check-in.

**Step 5 diagram guidance**:

- Use Mermaid `graph LR` for the architecture.
- Group components with `subgraph`, such as Client, Server, and Data Layer.
- Label data flows with protocols such as HTTP, gRPC, and Pub/Sub.
- Iterate with the learner and save the confirmed diagram to the Pattern card.

## Phase 2 - Review the design

Before any feedback, reference comparison or preflight disclosure, privately check coverage. If missing core coverage is the only blocker, skip all numbered review steps: offer a neutral WIP checkpoint, retaining only learner-stated evidence, neutral open questions, round ID, step and verified active time. Invite optional reflection, preview the neutral checkpoint and on consent save it as **Core coverage checkpoint** without a completion date. If declined, do not write; state that the update was not saved and do not promise it can be resumed. In either case stop here: no feedback revealing target techniques, grade, Phase 3 or schedule change.

1. Receive the learner's design as text or a diagram.
2. Assess the agreed objectives using the available evidence. Apply these lenses where relevant:
   - **Requirements coverage**: are all functional requirements met?
   - **Scalability**: can it support the target scale?
   - **Tradeoffs**: are the benefits and drawbacks of key decisions explicit?
   - **Consistency and availability**: are the CAP considerations appropriate?
   - **Single points of failure**: are any present?
   - **Cost**: is the design overengineered?
3. Compare it with an appropriate reference design and identify gaps.
4. Give each deep dive asked this round its result and evidence. Do not name or describe a deep dive not asked this round, in the closing message or any saved note, with one exception: when something the learner drew or said there fails an agreed requirement, explain the problem and the best approach like any other gap, within **When to show the best solution**. Leaving a topic out is not such a problem. The exception gives that deep dive no result, and a later round still asks it. Only the **Coverage tables** after the save may list the deep dives not asked and the core blocks without evidence.
5. Prepare the Phase 3 files, starting with its classification, then send the **Closing message** in `Learning/Practice/Review/AGENTS.md`. For this domain:
   - **Results table**: one row per deep dive asked, including those of the fallback, and one per core block with learner evidence, or per concept when the problem has no row. Core blocks without evidence appear only as a count in the reason of the unmet criterion, such as "2 not assessed", without their names. Below the table give the coverage as a count only, such as "3 of 7 covered", counting every deep dive asked in this or an earlier recorded round. Leave the count out in the fallback.
   - **Best solution**: take it from the problem's breakdown and the related notes. Cover what was assessed this round, plus any problem that the exception in step 4 allows.
   - **To save**: progress.md, the canvas, the review record, each pattern card with a few words on what is added to it, and the daily log. One save reply confirms the classification and all these files.
   - **Closeout card**: send `progress_path`, the coverage count in `result_line`, and the progress.md edit, pattern cards and log as `notes`. Send `canvas` only when its latest reviewed drawing is not saved yet. Leave out a drawing that autosave has already saved, or the card opens as an interrupted save.

## Phase 3 - Save learning evidence

Do step 1 before the closing message, and the rest after a save reply. With the **Closeout card**, prepare the notes of steps 2 to 6 before the call; the card writes them and does the recording of step 6.

1. **Classify the patterns**:
   - Read the frontmatter of existing files under `Learning/Practice/System-Design/Patterns/`.
   - Identify relevant existing patterns; one problem may involve several.
   - Determine whether a new pattern is needed.
   - When the best solution is held back, classify only patterns the learner's own design used, so that **To save** does not reveal the others.

2. **Update existing patterns**:
   - Append the problem name to frontmatter `problems`.
   - Add a Problems table row with the name, difficulty, and today's date.
   - Set frontmatter `updated` to today.
   - Append any newly observed common mistake to Common Mistakes.

3. **Create new patterns**:
   - Use `Templates/SD Pattern.md`.
   - Set `id` to the highest existing card ID plus one.
   - Fill title, category, tags, problems, Key Insight, When to Use, Design Framework, Trade-offs, and Common Mistakes.
   - Assess `difficulty` from the pattern's complexity.

4. **Write the Log**:
   - Check for `Learning/Practice/System-Design/Log/YYYY-MM-DD.md`.
   - If absent, create it from `Templates/SD Log.md` and fill the first entry.
   - Otherwise append a new `##` section and update frontmatter `problems_solved`.
   - Include the pattern wikilink, difficulty, result emoji, notes, requirements summary, and key decisions. Leave out the Reflection section when the learner gave none.

5. **Reference Design Patterns and Key Technologies building blocks**, when the problem is a main practice item in a learning roadmap:
   - Check its Design Pattern / Key Technology entries in `Learning/Plans/<CODE>/00_map.md`, if present.
   - Add wikilinks to the relevant `Design Patterns/<pattern>.md` and `Key Technologies/<tech>.md` documents in the Log entry.
   - The learner maintains those documents. Do not write or expand their content here; they should be prepared before the problem begins.
   - If a referenced document is missing or an empty shell, tell the learner without automatically filling it in.

6. **Mark complete**:
   - One attempt uses the same Solution folder across steps, checkpoints and chats. On final completion, use the shared practice review registration and recording workflows: select or register the topic's review item, include any reflection, and save one `concept_observations` entry per located answer. `performance` is `mastered`, `partial`, `weak`, or `uncovered`. Tag an answer about a building block of `Blocks.md` with that block's id as `block`, using the block whose article covers it; leave other answers untagged. A tagged block answered `partial` or `weak` brings its SD Blocks review forward to the next day, reactivating an archived one; tell the learner which blocks the result's `block_signals` moved. Interviewer explanations are not learner evidence. Submit the judgment of every criterion from **Judge the attempt**, and the results from **Step 6** as `attempt.deep_dives`: one `{id, result, evidence}` per deep dive asked, with its `id` copied from the outline, next to `attempt.problem`. Leave `deep_dives` out when none was asked. The server computes pass or fail and the next date. Use this attempt's stable ID and actual completion date to record its spaced-repetition schedule once. If recording or the profile rebuild fails, keep the session resumable and retry the same attempt. A retry must not record the attempt twice or save a second copy of an observation.
   - When saving an ended attempt, record its actual local completion date as `round_completed_on` in progress.md even if the canvas save is pending. Pausing leaves this field unset.
   - Use the shared finish command with the progress path. It verifies the registration before marking the session done. Track outstanding artifact saves separately.
   - Report as **What is saved** in `Learning/Practice/Review/AGENTS.md` describes. The **Coverage tables** list the problem's deep dives and its core blocks, counted for this problem only: SD Blocks reviews of the same block are not included.
   - Retain progress.md, Excalidraw, Pattern cards, Logs, and Design Pattern / Key Technology documents as the complete practice record.
