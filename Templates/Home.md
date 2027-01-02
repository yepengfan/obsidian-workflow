---
tags: template
for: Home
updated: 2027-01-02
---

%% Reference template for Home.md. Not used to create new notes — edit the live file directly. Update this file whenever the dashboard structure changes, and bump the `updated:` frontmatter date. Append a new dated `> [!note]` entry to Design Decisions when making structural changes. %%

## Design Decisions

> [!note] 2027-01-02 - Redo number on the Practice Review card
> - When a redo of a single wrong point is due, the card shows their number between Due today and Overdue. Otherwise the card keeps its three numbers. A redo that is part of a due round is not counted.

> [!note] 2027-01-02 - Knowledge Map card
> - Add Knowledge Map to the Learning group with three totals: Wrong, Partly right and With hints. Each missed point or problem counts once, by its worst result.
> - The footer shows how many are coming up again and opens the Mistakes tab; the header link opens the map. The records are read after Home is shown, so they do not hold it up.

> [!note] 2026-12-27 - Work card removed
> - The Work Dashboard is no longer used, so its page, view script and Home card were removed. Brownbag keeps its own card.

> [!note] 2026-11-17 - Consistent module navigation and presentation
> - Home and all module dashboards share the same header, icons, typography, spacing, and English control labels. Module libraries use shared search, filters, result counts, and pagination.

> [!note] 2026-11-17 - Module summary dashboard
> - Home uses compact module cards with icons, large numbers and small charts. Each card opens its independent dashboard.
> - Full task editing, book shelves, practice analysis and Profile visualization live in module views under `scripts/dashboard/`.
> - Feeds and vault inventory tables no longer appear on Home. Existing feed data and pipeline configuration are preserved.
> - Journal keeps its independent-entry semantics in a compact Home summary and a full `Journal/Dashboard.md` view.


> [!note] 2026-11-11 - Practice at the top
> - Place the Practice statistics section first, immediately after frontmatter and before Journal.

> [!note] 2026-11-11 - Practice review overview
> - Add a standalone Practice section before Learning with four counts and a link to the full review board.
> - Unstarted, today and overdue counts use active review items. Cumulative attempts include recorded history from active and archived items.
> - Use four columns on desktop and two on mobile. Open `Learning/Practice/Review/00_index.md` through the workspace link handler.

> [!note] 2026-11-09 - Separate Journal entries
> - Each click on today starts a new conversation and a separate `YYYY-MM-DD-timestamp.md` note, using a Unix millisecond timestamp. Continue an entry through its existing conversation.
> - Recorded dates with multiple notes offer a file chooser; today also exposes its saved notes. Statistics count distinct recorded days and followups retain each source path. Legacy date-only notes remain readable.

> [!note] 2026-11-09 - Journal above Task Board
> - Render the standalone Journal view before the Work/Profile section so it appears above the task matrix on Home. Keep the divider between Journal and Work/Profile.

> [!note] 2026-11-09 - Compact Journal date buttons
> - Replace the add button and statistics/detail panels with seven local-date buttons. Today's highlighted date initializes/reuses today's journal and enters AI; recorded past dates open their notes, while empty past dates are disabled.
> - Today uses an independent label, a larger bold date, a 2px accent border and a static tinted outer ring. All date buttons have the same minimum height. Today's highlight is independent of the saved-content check-in dot.
> - Hide record titles, note/review summaries and history links. Keep pending followups in a closed disclosure, plus three plain counts: total, current month and last seven days. Empty templates do not count.
> - Refresh on file changes, local midnight, foreground visibility and window focus. Resolve today's date again at click time, so sleeping through midnight cannot initialize yesterday's file. Existing chat targets retain their original date.
> - Keep `Journal/Guide.md`, module documentation and `scripts/journal/view.test.cjs` aligned with this presentation.

> [!note] 2026-11-09 - Journal overview and single add button
> - Home renders `scripts/journal/view.js` after Work/Profile and before Feeds. The overview shows seven local days, this month's recorded days, pending followups, last reflection, recent/history notes and rolling Review summary.
> - `+ 新增 Journal` initializes/reuses today's daily and Review from templates, then starts/resumes Chatting with AI. Both mobile and desktop follow `Journal/Guide.md`; `/journal-review` is the desktop skill entry. No weekly mode.
> - Updates listen to Journal file changes with component-scoped cleanup and a local midnight rollover. Empty scaffolding does not count as a recorded day. Data stays private through `.gitignore`.
> - Plugin integration uses guarded internal APIs from 0.12.0; failures preserve initialized files and show a copyable startup prompt. Tests: `node --test scripts/journal/view.test.cjs`.

> [!note] 2026-11-08 - Dedicated drag handle column
> - Reserve 44px at the right of each classified task for a 36px drag handle column with a subtle left divider. The handle spans the task height and stays centered as long titles wrap.
> - The entire right column supports dragging and the existing quadrant menu; task text and metadata stay in the content area.

> [!note] 2026-11-08 - Move Home tasks between quadrants
> - Drag a task's ⋮⋮ handle onto Q1-Q4, or click the handle to choose a quadrant with the native menu (also available on mobile).
> - The destination controls ⭐ and urgency. Urgent destinations preserve an existing urgent due date or set it to today + 7 days. Nonurgent destinations remove urgent due dates and preserve dates beyond the rolling window. Domain tags, links, other dates, and task indentation are preserved.
> - Writes use `vault.process` and validate the current task text and Tasks section before changing it. A 10-second notice offers undo, which also refuses to overwrite a changed task.
> - Each task renders once, independently of children, so nested tasks can occupy different quadrants. Unclassified tasks must receive a domain on Task Board before moving.
> - Implementation: [[Home]] Task Board block. Regression checks: `node --test scripts/test_home_task_drag.cjs`.

> [!note] 2026-09-29 - Finished books remain reachable from Home
> - **Why**: The reading card filters `status: reading`, so a finished book disappeared. The Books Index link was also hidden when no reading books remained.
> - **Home**: Keep the Books Index link visible and list finished books as cover cards with direct links to the book MOC, `understanding.md` chapter maps, and `article.md` reading notes. Reuse the same cover resolver as the reading cards, including local `meta.cover` and WeRead fallback. Show the real chapter count and mapped count; ignore an exact repeated tail of bare `Chapter N` EPUB table-of-contents entries.
> - **Index**: The Finished table exposes direct map and reading-note links. The Learning DDD MOC includes the same destinations.

> [!note] 2026-09-14 — Task Board matrix mobile-friendly
> - **Why**: The 2×2 matrix and composer wrap poorly on a phone; tap targets and quadrant titles were sized for desktop.
> - **Layout only**: Reuse existing `const isMobile = app.isMobile`. Composer title `min-width:100%` on mobile so it takes a full row; area/star/due/+ Task padding bumped for tap targets. Matrix is a single column (`1fr`) with tighter gap/cell padding. Filter pills slightly smaller. Quadrant titles drop parentheticals on mobile (`Q1 重要·紧急`, …). Desktop styles and titles unchanged.
> - **Unchanged**: add-task write-back, `ensureBoard`, click-to-open-board, urgency (today+7), and quadrant bucketing.
> - **Why**: Editing on Home crowded the matrix. Home is now capture + overview; editing lives on the Task Board page.
> - **Home change**: `renderTasks` gives each task li `cursor:pointer` and a click handler that opens `Tasks/Board.md` (checkbox clicks still toggle completion — guarded by `e.target.tagName === "INPUT"`). The inline `attachEdit` drawer was removed from Home.
> - **Board side**: the `✎` inline edit/delete drawer now lives in `Tasks/Board.md` / `Templates/Task Board.md` (see that template's Design Decisions). Home's add-task composer is unchanged.

> [!note] 2026-09-14 — Add-task composer on Home Task Board
> - **Why**: Home should be the capture surface, not just a view. A task written here is stored on `Tasks/Board.md` `## Tasks`; the matrix derives the quadrant (⭐ × 📅 due ≤ today+7 × `#task/<area>`), so it lands in Q1–Q4 without a second "move to quadrant" step.
> - **UI**: Title input + Work/Life/Other pills (default work) + ⭐ toggle (off = not important) + optional `type=date` due + `+ Task`. Enter submits. Empty title / bad due → Notice, no write. Missing board file: `+ Task` creates `Tasks/` + a stub `Board.md` then appends.
> - **Write**: `- [ ] [⭐ ][📅 YYYY-MM-DD ]<title> #task/<area>` inserted after `## Tasks`, skipping fenced code blocks when locating headings (Board.md's dataviewjs sits above `## Tasks`). Vault modify retriggers Dataview so the new card appears in the matching cell.

> [!note] 2026-09-14 — Home Work tab: drop navToday date button
> - **Why**: Same cleanup as Work Dashboard and the 7-day work-log rows. Home's Work tab is the Task Board, not a work-daily launcher.
> - **Removed**: `navToday` (the `yyyy-MM-dd` button) and its entire create-or-open + carryover handler. Creating a work daily note remains `/work-daily`.
> - **Kept**: `+ Zettel` on the Work panel row; `Task Board` on the topBar.

> [!note] 2026-09-14 — Home Work tab: drop 7-day work log rows
> - **Why**: The rolling 7-day work-daily progress bars (`Sep 08 – Sep 14` / Today `N open · ⬆️ · ➡️ · done · total`) were leftover work-log chrome. The Work tab is now the Task Board, not a daily-note glance.
> - **Removed**: the entire `WEEKLY VIEW (Work tab)` block (`wkView`, `dv.pages('"Work"')` last-7-days query, four-segment bar, ghost Today row).
> - **Files left intact**: `Work/Weekly View.md` and `Templates/Work Weekly View.md` still exist as the dedicated weekly page; they are just no longer surfaced on Home.

> [!note] 2026-09-14 — Task Board matrix embedded on Home; Work Dashboard button removed
> - **Why**: The Covey matrix should be visible the moment Home loads, not one click away. Work Dashboard was no longer used, so its button was removed from the Work panel.
> - **Embed**: An IIFE renders the full Eisenhower 2×2 (+ Unclassified, All/Work/Life/Other pills, counts, Q2-empty hint) into `panels["work"]`. Work is the default tab, so the matrix shows on load. It reads `Tasks/Board.md` via `dv.page("Tasks/Board")` + `app.metadataCache.getFileCache` for `## Tasks`/`## Done` heading bounds, so checking a box writes back to the board file. Missing file → muted "运行 /task-board" hint.
> - **topBar button kept**: The `Task Board` button on the Work|Profile topBar remains as the "open the full board page" affordance (visible on both tabs).
> - **Removed**: `navDash` (`text: "Work Dashboard"`) button and its `openLinkText("Work/Work Dashboard")` handler.
> - **Scope isolation**: The embed is an IIFE so its locals (`today`, `q1`–`q4`, …) don't leak into the rest of the Home dataviewjs block.

> [!note] 2026-09-13 — 📖 读书 card shows reading channel (WeRead vs Apple Books)
> - **Why**: A book's `meta.md` recorded where the file/highlights came from, but the card gave no at-a-glance answer to "这本书我在哪个 App 读的". `reading_channel` was also semantically muddled — older values mixed file format with app (`EPUB + WeRead`, `EPUB + iBooks`).
> - **Semantics fixed**: `reading_channel` now means *the reading surface only* — canonical values `weread` / `apple-books` / `both`. File origin stays in `epub_path`/`pdf_path`; highlight sync stays in `weread_source`/`ibooks_source`. Documented in `Learning/Books/AGENTS.md`, `.agents/skills/book-init/SKILL.md`, and the module manifest.
> - **Card change**: Added `bookChannel(meta)` helper (mirror of `findWeReadProgress`) — reads `reading_channel`, normalizes legacy mixed values via regex (`/weread/`, `/apple|ibooks/`), and falls back to inferring from `weread_source`/`ibooks_source` when the field is absent. A pill (`WeRead` / `Apple Books` / `WeRead + Apple Books`) renders in row1 next to the archetype pill. `channelLabel` maps the canonical value to the display string.
> - **Brand colors**: The pill is colored to match each app's icon via `channelColor` — WeRead blue (`#2f80ed`), Apple Books orange (`#f59e0b`), each as `{ fg, bg (tint), bd (border) }`. `both` blends toward WeRead blue. Unknown channel falls back to muted `--text-muted`/`--background-modifier-border`.
> - **Unchanged**: live WeRead progress read (`findWeReadProgress`) — Apple Books has no progress field, so those books show the pill but no `%`. Cover resolution, chapter dots, buttons untouched.

> [!note] 2026-08-16 — 📖 读书 card progress: 费曼 → 落盘 (reading system rebuilt around capture)
> - **Why**: The book-learning system was rebuilt around low-friction capture (see `Learning/Books/AGENTS.md`). The deep Feynman/guardrail flow and the `articles/` write-review downstream are retired. Each chapter now produces one `understanding.md` record: an AI-generated 思维导图+核心概念 map plus the reader's own understanding, backed by a standard full-text cache (`.fulltext_cache/`, `extract_fulltext.py`). Capture layer is now dual: WeRead + Apple Books/iBooks.
> - **Card change**: The progress badge/dots no longer read a `feynman` field off `chapters/*.md` (that field never existed on the skeletons, so the badge was stuck at 0/N). They now read `meta.md`'s `progress` tracker — per-chapter `understanding` field. Badge relabeled `费曼 X/N` → `落盘 X/N`; a chapter counts as done when `progress.chNN.understanding` is set and not `not_started`. `chKey(n)` zero-pads the chapter number to match tracker keys (`ch01`, `ch02`, …).
> - **Progress tracker fields**: `feynman`/`write` → `map`/`understanding` per chapter. Older books keep legacy fields as read-only history (ignored by the card).
> - **Access to the 落盘 file from Home**: added a `📝 落盘` link on each card (left of ▶ 开始阅读) that opens `<book>/understanding.md` directly. Chapter dots now link to that chapter's section in understanding.md (`understanding.md#Ch{N}. {title}`) instead of the read-only `chapters/` skeleton — `chAnchor(c)` builds the heading string by stripping the leading `N. ` from `c.title` to match the record's `## Ch{N}. {title}` heading format. Not-yet-落盘 chapters have no heading yet, so those dots just open the file top.
> - **Two-stage progress (map pre-fill vs understanding)**: the capture system pre-fills the AI map per chapter (progress `map`), then the reader adds their understanding (progress `understanding`). Badge shows both: `图{mapCh}/理解{doneCh}` (was `落盘 {doneCh}/{total}`). Dots have three states: understanding done = solid accent; map pre-filled but understanding pending = accent **outline** (via `isChMapped`); neither = muted. `Ch{current}/{total}` bit unchanged (current = first chapter without understanding).
> - **Unchanged**: card layout, title→MOC link, cover resolution, live WeRead progress read, ▶ 开始阅读 button.

> [!note] 2026-08-13 — 📖 读书 card covers now support local (non-WeRead) sources
> - **Problem**: `findBookCover()` returned `meta.cover` as a raw string and passed it straight into `<img src>`. That works for WeRead-hosted covers (`https://res.weread.qq.com/...`) but silently 404s for books with no WeRead sync — e.g. books read via Apple Books (`ibooks_source`), which have no `cover:` field to fall back on at all.
> - **Fix**: `book_init.py` now auto-extracts the EPUB's embedded cover image (EPUB3 `cover-image` property → EPUB2 OPF `<meta name="cover">` → filename fallback) to `<book>/cover.{ext}` and writes it into `meta.md`'s `cover:` field at onboarding time — independent of reading channel. Added `resolveCoverUrl()` in `Home.md`: remote `http(s)` URLs pass through unchanged (WeRead case), vault-relative paths are resolved via `app.vault.getResourcePath()` into a usable `<img src>` (new EPUB-extracted case). Both call sites in `findBookCover()` (explicit `meta.cover` and the WeRead-folder fallback) route through it.
> - **`ibooks_source` as a first-class field**: Added alongside `weread_source` for books read via Apple Books — `book_init.py`'s new `find_ibooks()` fuzzy-matches `ibooks-highlights/*.md` by title the same way `find_weread()` matches `WeRead/*/`. Unlike WeRead's per-book folder with per-chapter headings, Apple Books' plugin export is one flat file per book with no chapter structure, so it's onboarding-time metadata only (no chapter-level linking, no live progress — Apple Books highlights exports don't carry a reading-percentage field).
> - **Backfill**: Existing books onboarded before this change don't get a cover retroactively — `extract_epub_cover()` was run once manually for already-onboarded books that needed it.

> [!note] 2026-08-11 — Clickable bars in Algorithm weekly activity chart
> - **Why**: The `📝 最近做题` bar chart (Algorithm tab, `🏋️ 长期练习`) only visualized weekly problem counts — there was no way to jump from a bar to the log(s) behind it.
> - **Data**: The per-week aggregation loop now keeps the matching log pages (`weekLogs`), not just the summed count — `weeks.push({ start: ws, count: cnt, logs: weekLogs })`.
> - **Click target**: Algorithm logs are per-day, not per-week, so a week can match multiple daily log files. Each non-empty bar links to that week's **most recent** daily log (`[...wk.logs].sort((a,b) => dv.date(b.date).ts - dv.date(a.date).ts)[0]`), consistent with the "latest match" convention already used by the practice-plan roadmap dots elsewhere in `Home.md`.
> - **Implementation**: Bar element switches from a plain `<div>` to `class="internal-link" data-href="<log path>"` (same convention as the weekly activity dots and roadmap dots) when `wk.logs.length > 0`, so Obsidian's built-in internal-link click handling opens it with no extra JS listener. `title` tooltip shows the week range, count, and target log date. Zero-count weeks remain plain, non-interactive `<div>`s.
> - **Fix (same day)**: The `internal-link`/`data-href` anchor didn't respond to clicks in practice. Replaced with a plain `<div>` + `bar.addEventListener("click", () => app.workspace.openLinkText(target.file.path, "", false))` — the same direct-call pattern already used by the SD tab's "Planned" session cards — instead of relying on Obsidian's automatic internal-link click delegation.
> - **Pivot (same day)**: The click destination itself was wrong, not just non-functional — jumping to one arbitrary day's raw log loses the other days' problems when a week spans multiple logs. Once `Learning/Practice/Algorithm/Weekly View.md` (dedicated week-aggregated view, see its own module notes) existed, the bar now sets `app.__algoWeeklyView.selectedWeekStart = wk.start.toFormat("yyyy-MM-dd")` and navigates to that page instead of a daily log file. `Weekly View.md` already reads this same `app.__algoWeeklyView` state on load to restore the selected week (added for its own click-persistence fix), so no changes were needed there — both pages compute Monday-anchored week boundaries identically, so the date strings always match. The now-unused per-week `logs` array and "latest log" sort were removed from the aggregation loop, reverting to a plain `count`.

> [!note] 2026-08-08 — Flattened slash-command hints after commands→skills migration
> - **Why**: Vault-wide migration retired `.claude/commands/` in favor of `.claude/skills/<name>/SKILL.md` as the single source of truth for both Claude Code and Cursor. Nested paths (`/module/command`) no longer resolve — flat hyphenated names (`/module-command`) are now the only valid invocation form.
> - **Changed**: 3 hardcoded hint strings in dataviewjs blocks — Engineering Blogs empty-state (`/feeds/engineering-blogs` → `/feeds-engineering-blogs`), System Design tab empty-state (`/sysd/solve` → `/sysd-solve`), Frontend tab empty-state (`/frnt/solve` → `/frnt-solve`).
> - **Verified**: All 9 dataviewjs blocks in Home.md still pass `node --check` after the edit.

> [!note] 2026-08-07 — 📖 读书 card reads WeRead progress live (not a static snapshot)
> - **Problem**: The 读书 card's `WeRead N%` badge read `m.weread_progress` — a static frontmatter field in each `Learning/Books/<book>/meta.md`, hand-copied at onboarding. It never tracked the live WeRead plugin data, so the badge silently went stale as the user kept reading (values happened to match only by coincidence). There was no sync mechanism — it was a one-time copy.
> - **Fix**: Added `findWeReadProgress(meta)` helper (mirror of `findBookCover`, direction reversed): resolves `meta.weread_source` → the plugin-synced WeRead note → reads its frontmatter `progress` via `app.metadataCache.getFileCache(f)`, returning that as the single source of truth. Falls back to the static `meta.weread_progress` only when the source note can't be found. Badge line changed from `if (m.weread_progress) …` to `const wr = findWeReadProgress(m); if (wr) …`.
> - **Why this works without new fields**: Every reading book's `meta.md` already carries a `weread_source:` pointer to its WeRead note, and all pointers resolved to valid files. So `weread_progress` is demoted from sole source to fallback-only; no writeback script or hook needed.
> - **Consumers**: `weread_progress` had exactly one reader (this card) — verified by grep — so a live read here fully solves staleness. Contrast the sibling `## Reading → Currently Reading` section, which was already live (`dv.pages('"WeRead"')`); only this production-layer card used the frozen field.

> [!note] 2026-08-07 — 🧬 最近更新的 Atoms card in Algorithm tab
> - **Why**: Pattern cards already surfaced recently-updated cards via "📝 最近 Pattern Cards"; Atoms/ (原子技术) had no equivalent, making it hard to see recent atom activity from Home.
> - **Placement**: Inside the Algorithm tab's `lPanels["algo"]` block, directly below "📝 最近 Pattern Cards" and above "All patterns →". Same card layout (name link + subtitle line + date), but atoms have no `category`/`problems` fields, so the subtitle shows `Atom · used by N patterns` instead — `N` computed from `atom.file.inlinks.length` (Dataview auto-tracks `[[wikilink]]` backlinks from pattern cards' `## Composed Of` sections, no manual list to maintain).
> - **Visual differentiation**: Left border uses `#8E8CD8` (already in the category donut's color palette) instead of `var(--color-accent)`, so atom cards are distinguishable from pattern cards at a glance despite identical layout.
> - **Data source**: `dv.pages('"Learning/Practice/Algorithm/Atoms"').where(x => x.file.tags.includes("#leetcode/atom"))`, sorted by `updated` desc, sliced to top 5 — mirrors the existing pattern-card query exactly.

> [!note] 2026-07-15 — 📖 读书 widget in Learning section (book production progress)
> - **Placement**: Inside the `## Learning` dataviewjs block, between 📚 学习计划 and 🏋️ 长期练习. Distinct from the existing `## Reading` section — that reads the WeRead **capture** layer (raw highlights); this reads the **production** layer (`Learning/Books/*/meta.md` with `status: reading`), i.e. books upgraded into the Feynman/write workflow.
> - **Data source**: One card per book where `meta.status === "reading"` (shows all in-progress, sorted by `started` desc). Chapter progress scans `<book>/chapters/*.md` frontmatter — `feynman` field drives done/current: done = `feynman && feynman !== "not_started"`; current chapter = lowest-numbered chapter still `not_started`. `chapter !== undefined` filter excludes non-chapter files like `_README.md`.
> - **Backward compatibility**: Older book chapter skeletons (DDIA, TFS) predate the `feynman` field — they only have `status: unread`. Undefined `feynman` is falsy, so those correctly count as 0 done rather than all done. New books (via updated book_init flow) carry `feynman`/`write` fields.
> - **Card visuals**: Mirror the 学习计划 card (3px accent bar + title-link badge → MOC, archetype pill tech-ref/cognitive, `ChN / total` stat). Chapter dots reuse the weekly-activity dot style: Feynman-done = filled accent, current = dashed border, else muted. Each dot links to its chapter file.
> - **▶ 开始阅读 button**: `app.workspace.openLinkText(mocPath)` opens the book's MOC (so Claudian ingests it as `<linked_note>`), then `app.commands.executeCommandById("realclaudian:open-view")` opens the Claudian chat. **Constraint**: Claudian (realclaudian v2.0.34) registers no URI protocol and its commands take no args — a button cannot auto-send a prompt. The button gets you to "book + chat open"; the user types the reading command (e.g. "Ch1 费曼"). Verified command id `realclaudian:open-view` (name "Open chat view", callback `activateView()` which reuses or creates the view).
> - **Empty state**: No `status: reading` books → "No books in production — 说「我要开始读 XXX」启动一本。" Footer links to `Learning/Books/Books Index.md`.
> - **gitignore note**: `Learning/` book content is gitignored (private), but Dataview indexes the working tree directly, so the widget renders fine locally. The widget code lives in the committed `Home.md`.

> [!note] 2026-03-10 — Note creation button (navToday)
> - **Why note creation lives in Home.md**: Home.md is the primary entry point to the vault. Centralising note creation here (rather than relying solely on Templater or Calendar) ensures the full toolbar experience (priority buttons, project selectors) is always applied to new daily notes.
> - **H1 format**: Daily notes use `# DayName` only (e.g., `# Tuesday`). The date is already in the filename and `date:` frontmatter — repeating it in H1 is redundant. The `navToday` button writes `"# " + dayName` (not `"# " + dateStr + " " + dayName`).
> - **Year folder auto-creation**: If `Work/<year>/` does not yet exist, the button creates it before writing the note. This makes the first daily note of a new year seamless.
> - **Project sections**: The button reads `Work/Projects.md` frontmatter (`projects:` list) to generate `### ProjectName` subheadings in the new note. This keeps the task-grouping convention consistent without manual setup.
> - **Priority toolbar**: Embedded as a dataviewjs block inside the created note — gives quick-insert buttons for 🔴/🟠/🟡/🟢 task priorities and per-project task insertion/movement. Toolbar code is inlined at creation time (not a separate template file) to keep the note self-contained.
> - **Idempotent open**: If the note already exists, the button simply opens it rather than overwriting. Safe to click multiple times.
> - **No reference template syncing**: Home.md is a single bespoke file with no structural variants. A reference template is maintained here for design decision history only — there is no "live file + mirror" sync requirement like the Work Dashboard views.

> [!note] 2026-03-12 — Four-segment progress bar (carryover system)
> - **Four segments** (left→right, dark→light): done (solid accent) | carried-away/carry-out (yellow) | carried-in/carry-in (30% opacity accent) | open (gray background). Open always at far right.
> - **Carried-away detection**: `t.status === ">"` in the Tasks section (between `## Tasks` and `## Notes`). These are tasks forwarded to the next day.
> - **Carried-in detection**: Level-2 heading where `h.heading.includes("Carryover")`. Unchecked (`t.status === " "`) tasks between that line and `carryoverEndLine` (the next `##` heading, or EOF). The end bound prevents tasks in later sections from being mis-counted as carried-in.
> - **Open uses `t.status === " "`** (not `!t.completed`) to exclude `[>]` tasks from the open count. `inTasksSection` is also capped at `min(notesLine, carryoverLine)` so Carryover tasks aren't double-counted when `## Notes` is absent.
> - **Total**: `open + done + carriedAway + carriedIn` — all four segments sum to 100%.
> - **Count badges**: `N open` | `N ⬆️` (carry-out, yellow) | `N ➡️` (carry-in) | `N done` | `N total` — all 5 always shown; zeros are dimmed (opacity 0.35) for layout consistency. Fixed `width:4.8em` per badge reserves space for 2-digit numbers. Badge order mirrors bar order (left→right).

> [!note] 2026-03-18 — Remove AI Daily Digest Generate button
> - **Why**: The Generate button relied on the Shell Commands plugin to invoke `run.sh` as a detached background process (`&`). Obsidian's stripped environment prevented the `claude` CLI from authenticating, causing the pipeline to silently fail after Step 0. Errors were invisible since the background process output is not captured.
> - **Change**: Replaced the button + polling + spinner block with a static placeholder message directing users to run `/ai-digest` in Claude Code instead.
> - **Supersedes**: The 2026-03-18 timeout note (timeout logic removed along with the button).

> [!note] 2026-03-31 — Fix baseball card tilt on fast mouse entry
> - **Problem**: Two independent bugs. (A) Chromium 3D hit testing triggers spurious `mouseleave` on `cardWrap` when the card tilts — the rotated card surface no longer aligns with the wrapper's 2D bounding box, so the browser thinks the cursor left. (B) `endInteraction()`'s 600ms animation-restart timer is never cancelled — re-entering within 600ms causes the old timer to re-apply `bc-float`, overriding the tilt transform.
> - **Fix A**: Guard `mouseleave` with a bounding-rect check — verify `e.clientX/Y` is actually outside `cardWrap`'s rect before calling `endInteraction()`. Spurious leaves (cursor still inside) are ignored.
> - **Fix B**: Store the timer ID in `floatTimer`, clear it in `startInteraction()` on re-entry. Timer callback also nulls `floatTimer`.
> - **Also (v1)**: Snap transform to neutral + disable transitions + force reflow before re-enabling on entry. First `mousemove` deferred via `requestAnimationFrame`.

> [!note] 2026-05-21 — Generate Feeds button with Agent SDK orchestrator
> - **Why**: Replaced the disabled AI-only Shell Commands button (2026-03-18 removal) with a unified "Generate Feeds ▶" button that triggers all 3 feed pipelines (ai-digest, github-trending, engineering-blogs) via a Claude Agent SDK orchestrator.
> - **Architecture**: Button calls Shell Command `shf4gf2026` → `load-env.sh` sources `~/.zshrc` for env vars → `main.py` runs Agent SDK `query()` loop with 7 custom MCP tools (check/fetch/enrich/write/archive/status). Enrichment uses Anthropic SDK + Haiku directly (no Claude CLI dependency), solving the original PATH failure.
> - **Status polling**: Button writes `Feeds/.feed-status.json` atomically (tmp+rename). Home.md polls every 3s via `app.vault.adapter.read()`, renders per-feed emoji badges (⏳/🔄/✅/⏭️/❌/⛔). Auto-stops when all feeds reach terminal state or 12-min timeout.
> - **Concurrent lock**: `StatusReporter.check_concurrent_lock()` refuses to start if running feeds < 15 min old in `.feed-status.json`.
> - **Supersedes**: 2026-03-18 removal note — button is back with a robust solution.

> [!note] 2026-06-01 — Removed CC Plugins feed
> - **Why**: cc-plugins pipeline was unreliable (persistent `KeyError: 'category'` failures due to data flow mismatch between enrich.py filtering and write_reports.py merge logic). Removed entirely: scripts, module, reports, Home.md section, and feed-orchestrator references.

> [!note] 2026-03-13 — Automatic carryover in navToday button
> - **Problem**: The create button generated clean daily notes without checking for unfinished tasks from the previous day. The `/daily` skill had carryover logic, but clicking the Home.md button did not.
> - **Solution**: After building the note content, the button now finds the most recent previous daily note (`Work/YYYY/YYYY-MM-DD.md` where basename < today), scans its `## Tasks` and `## 🔄 Carryover` sections for incomplete tasks (`- [ ]`), marks them as `- [>]` in the previous note, and appends a `## 🔄 Carryover` section to the new note with those tasks grouped by project.
> - **Task block logic**: Tasks are grouped into blocks (top-level + indented subtasks). Only blocks where the top-level task is incomplete are carried. Within a carried block, only `- [ ]` subtasks are included (completed `- [x]` subtasks are dropped).
> - **Code fence safety**: Uses the existing `fence` variable (`String.fromCharCode(96).repeat(3)`) to detect and skip code blocks when scanning headings and tasks, preventing false matches inside dataviewjs blocks.

> [!note] 2026-05-22 — Feed status badges reset daily + frontmatter race fix
> - **Problem 1**: Status badges persisted from yesterday's run — on-load check only tested `completed_at` existence, not date.
> - **Problem 2**: Article/repo counts showed `?/?` because `dv.page()` races with Dataview indexing on newly created files.
> - **Problem 3**: Badges could show stale intermediate state if Dataview re-rendered the block during a feed run.
> - **Solution**: (1) Compare `completed_at` date against today before rendering badges. (2) Replace `dv.page()` with `parseFM(content)` — parses YAML frontmatter directly from file content already read via `app.vault.read()`, eliminating Dataview dependency. (3) Added final re-read of status file on completion to ensure badges reflect latest state.

> [!note] 2026-06-02 — Fix "本周" stats using rolling 7-day window instead of calendar week
> - **Problem**: Algorithm tab stats line used `today.minus({ days: 7 })` (rolling 7-day window) while the bar chart used calendar week (Mon-Sun). This caused the "本周 X 题" number to disagree with the current week's bar.
> - **Solution**: Changed `weekAgo` to compute current week's Monday (`todayD.weekday === 1 ? todayD : todayD.minus({ days: todayD.weekday - 1 })`), matching the bar chart's calendar week logic. Changed "本月" (rolling 30 days) to "上月" (previous calendar month, e.g. May 1–31). Applied to both desktop and mobile code paths.

## Reference Content

---
cssclasses: [dashboard, module-dashboard]
---

```dataviewjs
const { Notice } = require("obsidian");
await dv.view("scripts/dashboard/home", { app, Notice });
```
