---
tags: template
for: Work/Weekly View
updated: 2026-12-27
---

%% Reference template for Work/Weekly View.md. Not used to create new notes — edit the live file directly. Update this file whenever the view structure changes, and bump the `updated:` frontmatter date. Append a new dated `> [!note]` entry to Design Decisions when making structural changes. %%

## Design Decisions

> [!note] 2026-12-27 - Standalone view
> - The work overview page was removed. This view stands on its own and its back link now points to Home.

> [!note] 2026-03-10 — Initial structure
> - **Why a separate file**: Weekly detail (full task lists) is too verbose for Home, so it lives in its own page.
> - **Section order**: Today → This Week Incomplete → This Week Completed. Rationale: what needs action now comes first; completed tasks are a separate review section below.
> - **Today section**: Shows full `dv.taskList` (all tasks, not filtered). The intent is to open this view when you want to work, so seeing everything, including completed, gives full context.
> - **Incomplete/Completed split**: Kept as separate sections (not grouped by day) so incomplete items are a single consolidated list — easier to prioritise across days without jumping between headings.
> - **Back link**: `← [[Home]]` at the top for quick return navigation.
> - **Tag filter**: `p.file.tags.includes("#work-daily")` instead of `p.tags`, which is unreliable in Dataview. `p.file.tags` is the canonical array populated from YAML frontmatter.

---

## Reference Content

%% The sections below mirror the live file. Keep in sync when making structural changes. %%

### Today

```dataviewjs
const todayStr = dv.date("today").toFormat("yyyy-MM-dd");
const notePath = "Work/" + todayStr.slice(0, 4) + "/" + todayStr;
const todayPage = dv.page(notePath);
if (todayPage) {
    dv.taskList(todayPage.file.tasks, false);
} else {
    dv.paragraph("No note for today yet. Click today's date in the Calendar to create one.");
}
dv.container.createEl("div", { attr: { style: "margin-top:8px;font-size:0.85em;" } }).innerHTML =
    `<a class="internal-link" data-href="${notePath}">Open today's note →</a>`;
```

### This Week — Incomplete

```dataviewjs
const today = dv.date("today");
const dow = today.weekday; // 1=Mon, 7=Sun
const weekStart = today.minus({days: dow - 1});
const weekEnd = weekStart.plus({days: 6});

const pages = dv.pages('"Work"')
    .where(p => p.file.tags.includes("#work-daily"))
    .where(p => {
        const d = dv.date(p.date);
        return d && d >= weekStart && d <= weekEnd;
    })
    .sort(p => p.date, "asc");

const tasks = pages.file.tasks.where(t => !t.completed);
if (tasks.length > 0) {
    dv.taskList(tasks, true);
} else {
    dv.paragraph("All caught up this week!");
}
```

### This Week — Completed

```dataviewjs
const today = dv.date("today");
const dow = today.weekday;
const weekStart = today.minus({days: dow - 1});
const weekEnd = weekStart.plus({days: 6});

const pages = dv.pages('"Work"')
    .where(p => p.file.tags.includes("#work-daily"))
    .where(p => {
        const d = dv.date(p.date);
        return d && d >= weekStart && d <= weekEnd;
    })
    .sort(p => p.date, "asc");

const tasks = pages.file.tasks.where(t => t.completed);
if (tasks.length > 0) {
    dv.taskList(tasks, true);
} else {
    dv.paragraph("No completed tasks this week yet.");
}
```
