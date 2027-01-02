// redo.js also holds the date helpers; the page loads it before it renders.
let { dateKey, openRedos, redoEntry, redoSetting, shiftDay } =
  typeof dv === "undefined" ? require("./redo.js") : {};
const DOMAIN_LABELS = {
  algorithm: "Algorithm",
  "system-design": "System Design",
  "sd-blocks": "SD Blocks",
};
const RESULT_LABELS = {
  passed: "Passed",
  failed: "Failed",
  assisted: "With hints",
};
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const ICONS = {
  review:
    '<path d="M3 10a9 9 0 1 1 2.4 8.6M3 4v6h6"/><path d="m9 12 2 2 4-4"/>',
  due: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 11h18m-13 5 2 2 4-4"/>',
  overdue: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01"/>',
  upcoming: '<path d="M4 4h16v16H4zM4 9h16M8 2v5M16 2v5m-6 8 3 3 4-5"/>',
  attempts: '<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/>',
};

function byDue(a, b) {
  return (
    (a.nextReview ?? "9999-99-99").localeCompare(
      b.nextReview ?? "9999-99-99",
    ) ||
    a.id.localeCompare(b.id) ||
    a.path.localeCompare(b.path)
  );
}
function criterionLabel(id) {
  return String(id).replaceAll("_", " ");
}
/**
 * `review` holds the properties of the practice-review module; its `redo`
 * setting decides which domains have redos.
 */
function buildSnapshot(pages, today, intervals, review = null) {
  const items = [];
  const redos = [];
  for (const page of pages) {
    if (!["active", "archived"].includes(page.status)) continue;
    const status = page.status;
    const issues = [];
    const id = typeof page.id === "string" ? page.id : page.file.name;
    if (page.id !== page.file.name) issues.push("ID must match the filename");
    const attempts =
      Number.isInteger(page.review_count) && page.review_count >= 0
        ? page.review_count
        : null;
    if (attempts === null) issues.push("Invalid recorded attempt count");
    // Stage 0 has never passed; stage N waits intervals[N - 1] days.
    const stage =
      Number.isInteger(page.stage) &&
      page.stage >= 0 &&
      page.stage <= intervals.length
        ? page.stage
        : null;
    if (stage === null) issues.push("Invalid scheduling stage");
    const nextReview =
      page.next_review == null ? null : dateKey(page.next_review);
    if (page.next_review != null && !dateKey(page.next_review))
      issues.push("Invalid next review date");
    const lastReview =
      page.last_review == null ? null : dateKey(page.last_review);
    if (page.last_review != null && !lastReview)
      issues.push("Invalid last review date");
    const domain =
      typeof page.domain === "string" && page.domain.trim()
        ? page.domain
        : "unknown";
    if (domain === "unknown") issues.push("Missing domain");
    const result = Object.hasOwn(RESULT_LABELS, page.last_result)
      ? page.last_result
      : null;
    const unmet = Array.from(page.unmet_criteria ?? []).map(String);
    const setting = status === "active" ? redoSetting(review, domain) : null;
    const openPoints = setting ? openRedos(page.open_points) : [];
    if (!openPoints) issues.push("Invalid redo date");
    const bucket =
      status === "archived"
        ? "archived"
        : issues.length
          ? "attention"
          : nextReview == null
            ? "unstarted"
            : nextReview < today
              ? "overdue"
              : nextReview === today
                ? "today"
                : "upcoming";
    const redo =
      setting && !issues.length
        ? redoEntry({
            redos: openPoints,
            nextReview,
            today,
            minutes: setting.minutes,
          })
        : null;
    const item = {
      id,
      title: String(page.title || id),
      domain,
      path: page.file.path,
      status,
      attempts,
      stage,
      nextReview,
      lastReview,
      result,
      unmet,
      unfinishedOn: dateKey(page.unfinished_on),
      bucket,
      issues,
      redoFirst: redo?.merged ? redo.points : 0,
    };
    items.push(item);
    // A redo that is not part of the normal round is a line of its own.
    if (redo && !redo.merged)
      redos.push({
        ...item,
        redo,
        nextReview: redo.due,
        lastReview: redo.answered,
        bucket:
          redo.due < today
            ? "overdue"
            : redo.due === today
              ? "today"
              : "upcoming",
      });
  }
  items.sort(byDue);
  redos.sort(byDue);
  const active = items.filter((p) => p.status === "active");
  const counts = Object.fromEntries(
    ["overdue", "today", "upcoming", "unstarted", "archived", "attention"].map(
      (k) => [k, items.filter((p) => p.bucket === k).length],
    ),
  );
  counts.attempts = items.reduce((n, p) => n + (p.attempts ?? 0), 0);
  counts.active = active.length;
  const ready = redos.filter((p) => p.bucket !== "upcoming");
  counts.redos = ready.length;
  counts.redoMinutes = ready.reduce((n, p) => n + p.redo.minutes, 0);
  // What is scheduled for a day: normal rounds and redos.
  const upcoming = [...active, ...redos].filter((p) => p.bucket === "upcoming");
  counts.nextSeven = upcoming.filter(
    (p) => p.nextReview <= shiftDay(today, 7),
  ).length;
  const schedule = Array.from({ length: 7 }, (_, i) => {
    const day = shiftDay(today, i + 1);
    return {
      day,
      count: upcoming.filter((p) => p.nextReview === day).length,
    };
  });
  const stages = [0, ...intervals].map((days, stage) => ({
    stage,
    days: stage ? days : null,
    count: active.filter(
      (p) => p.stage === stage && p.attempts > 0 && p.issues.length === 0,
    ).length,
  }));
  return { items, redos, counts, schedule, stages, today };
}
function selectItems(
  snapshot,
  { domain = "all", status = "all", search = "", day = null } = {},
) {
  const q = search.trim().toLocaleLowerCase();
  // Redos are listed by date only; every other view counts items.
  const entries = ["due", "upcoming"].includes(status)
    ? [...snapshot.items, ...snapshot.redos].sort(byDue)
    : snapshot.items;
  return entries.filter((item) => {
    const statusMatches =
      status === "all" ||
      (status === "due"
        ? ["overdue", "today"].includes(item.bucket)
        : item.bucket === status);
    return (
      (domain === "all" || item.domain === domain) &&
      statusMatches &&
      (!day || item.nextReview === day) &&
      (!q ||
        `${item.id} ${item.title} ${DOMAIN_LABELS[item.domain] ?? item.domain}`
          .toLocaleLowerCase()
          .includes(q))
    );
  });
}

function renderDashboard(
  dv,
  app,
  {
    now = () => new Date(),
    page = globalThis.document,
    window: win = globalThis.window,
    container,
  } = {},
) {
  const root = container
    ? container.createEl("section", { cls: "practice-review-dashboard" })
    : dv.el("section", "", { cls: "practice-review-dashboard" });
  function icon(parent, name) {
    const span = parent.createEl("span", {
      cls: "pr-icon",
      attr: { "aria-hidden": "true" },
    });
    span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  }
  function link(parent, path, label, cls = "") {
    const a = parent.createEl("a", {
      text: label,
      cls,
      attr: { href: path, "data-href": path, class: "internal-link " + cls },
    });
    a.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      void app.workspace.openLinkText(path, "", false);
    });
    return a;
  }
  if (!container) {
    const header = root.createEl("header", { cls: "pr-header" });
    const heading = header.createEl("div", { cls: "pr-heading" });
    icon(heading, "review");
    heading.createEl("h1", { text: "Practice Review" });
    const navigation = header.createEl("nav");
    link(navigation, "Home.md", "Home ↗");
    link(navigation, "Learning/Practice/Review/AGENTS.md", "Review guide ↗");
  }
  const config = dv.page("system/modules/practice-review/module.md");
  if (!config || config.enabled !== true) {
    root.createEl("p", {
      text: config
        ? "Practice Review is paused."
        : "Practice Review configuration is unavailable.",
    });
    return;
  }
  const intervals = Array.from(config.schedule?.intervals ?? []);
  if (
    !intervals.length ||
    !intervals.every((n) => Number.isInteger(n) && n > 0)
  ) {
    root.createEl("p", {
      text: "The review intervals need a valid configuration.",
    });
    return;
  }
  const today = dateKey(now());
  const snapshot = buildSnapshot(
    Array.from(dv.pages('"Learning/Practice/Review/Items"')),
    today,
    intervals,
    config,
  );
  root.createEl("p", {
    cls: "pr-subtitle",
    text: `${new Date(`${today}T12:00:00`).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${snapshot.counts.active} active items`,
  });
  const { redos, redoMinutes } = snapshot.counts;
  const summary = root.createEl("div", { cls: "pr-metrics" });
  for (const [name, value, label, description] of [
    [
      "due",
      snapshot.counts.today,
      "Due today",
      redos
        ? `And ${plural(redos, "redo")}, ${redoMinutes} minutes`
        : "Scheduled for today",
    ],
    ["overdue", snapshot.counts.overdue, "Overdue", "Earlier than today"],
    [
      "upcoming",
      snapshot.counts.nextSeven,
      "Next 7 days",
      "Scheduled after today",
    ],
    [
      "attempts",
      snapshot.counts.attempts,
      "Recorded attempts",
      "Includes archived item history",
    ],
  ]) {
    const card = summary.createEl("article", {
      cls: "pr-metric" + (name === "overdue" && value ? " has-overdue" : ""),
    });
    icon(card, name);
    card.createEl("strong", { text: String(value) });
    card.createEl("span", { text: label });
    card.createEl("small", { text: description });
  }
  const hint = root.createEl("div", { cls: "pr-next-action" });
  const reviews = snapshot.counts.today + snapshot.counts.overdue;
  const due = reviews + redos;
  const next = selectItems(snapshot, { status: "upcoming" })[0];
  hint.createEl("strong", {
    text: redos
      ? `${[reviews && plural(reviews, "review"), plural(redos, "redo")].filter(Boolean).join(" and ")} ready`
      : due
        ? `${plural(due, "item")} ready for review`
        : "You’re clear for today",
  });
  hint.createEl("span", {
    text: due
      ? "Review overdue items first, then today’s queue."
      : next
        ? `Next review: ${next.nextReview}. Start a new problem whenever you’re ready.`
        : "No scheduled reviews. Start a new problem or add an item.",
  });
  const command = hint.createEl("button", {
    text: "Copy /practice",
    attr: { type: "button" },
  });
  const copyStatus = hint.createEl("small", {
    attr: { role: "status", "aria-live": "polite" },
  });
  command.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("/practice");
      copyStatus.textContent =
        "Copied. Paste /practice into your practice chat.";
    } catch {
      copyStatus.textContent = "Run /practice in your practice chat.";
    }
  });
  const domainCounts = new Map();
  for (const item of snapshot.items)
    domainCounts.set(item.domain, (domainCounts.get(item.domain) ?? 0) + 1);
  const domains = Array.from(
    new Set([
      ...Object.keys(config.consumers ?? DOMAIN_LABELS),
      ...domainCounts.keys(),
    ]),
  );
  const state = {
    domain: "all",
    status: due
      ? "due"
      : next
        ? "upcoming"
        : snapshot.counts.unstarted
          ? "unstarted"
          : "all",
    search: "",
    day: null,
    page: 0,
  };
  const charts = root.createEl("div", { cls: "pr-charts" });
  const schedule = charts.createEl("article", { cls: "pr-panel" });
  schedule.createEl("h2", { text: "Next 7 days" });
  schedule.createEl("p", {
    cls: "pr-caption",
    text: "Click a day to see its scheduled items.",
  });
  const dayButtons = new Map();
  const bars = schedule.createEl("div", { cls: "pr-schedule" });
  const max = Math.max(1, ...snapshot.schedule.map((p) => p.count));
  for (const point of snapshot.schedule) {
    const date = new Date(`${point.day}T12:00:00`);
    const b = bars.createEl("button", {
      cls: "pr-day",
      attr: {
        type: "button",
        "aria-label": `${point.day}: ${point.count} scheduled ${point.count === 1 ? "item" : "items"}`,
        "aria-pressed": "false",
      },
    });
    b.createEl("strong", { text: String(point.count) });
    const rail = b.createEl("span", { cls: "pr-bar-rail" });
    rail.createEl("i", {
      attr: { style: `height:${(point.count / max) * 100}%;` },
    });
    b.createEl("span", {
      text: date.toLocaleDateString("en-AU", { weekday: "short" }),
    });
    b.createEl("small", {
      text: date.toLocaleDateString("en-AU", {
        month: "short",
        day: "numeric",
      }),
    });
    dayButtons.set(point.day, b);
    b.addEventListener("click", () => {
      state.day = state.day === point.day ? null : point.day;
      if (state.day) state.status = "upcoming";
      state.page = 0;
      renderList();
    });
  }
  const stagePanel = charts.createEl("article", { cls: "pr-panel" });
  stagePanel.createEl("h2", { text: "Scheduling stages" });
  stagePanel.createEl("p", {
    cls: "pr-caption",
    text: "Active, practiced items by stage. A pass moves up one stage; a fail or an unfinished attempt keeps the stage.",
  });
  const stageMax = Math.max(1, ...snapshot.stages.map((p) => p.count));
  for (const stage of snapshot.stages) {
    const row = stagePanel.createEl("div", { cls: "pr-stage" });
    row.createEl("span", {
      text:
        stage.days === null
          ? "Stage 0"
          : `Stage ${stage.stage} · ${stage.days}d`,
      attr: {
        title:
          stage.days === null
            ? "Not passed yet"
            : `Waits ${stage.days} day${stage.days === 1 ? "" : "s"} after a pass`,
      },
    });
    const rail = row.createEl("div", { cls: "pr-stage-rail" });
    rail.createEl("i", {
      attr: { style: `width:${(stage.count / stageMax) * 100}%;` },
    });
    row.createEl("strong", { text: String(stage.count) });
  }
  stagePanel.createEl("small", {
    cls: "pr-stage-note",
    text: "These are scheduling intervals, not mastery scores.",
  });
  const library = root.createEl("section", { cls: "pr-library" });
  library.createEl("h2", { text: "Review items" });
  const filters = library.createEl("div", { cls: "pr-filters" });
  const domain = filters.createEl("select", {
    attr: { "aria-label": "Filter by practice domain" },
  });
  domain.createEl("option", {
    text: `All domains (${snapshot.items.length})`,
    attr: { value: "all" },
  });
  for (const id of domains)
    domain.createEl("option", {
      text: `${DOMAIN_LABELS[id] ?? id} (${domainCounts.get(id) ?? 0})`,
      attr: { value: id },
    });
  domain.value = "all";
  domain.addEventListener("change", () => {
    state.domain = domain.value;
    state.page = 0;
    renderList();
  });
  const search = filters.createEl("input", {
    attr: {
      type: "search",
      placeholder: "Search title or ID…",
      "aria-label": "Search review items",
    },
  });
  search.addEventListener("input", () => {
    state.search = search.value;
    state.page = 0;
    renderList();
  });
  const tabs = library.createEl("div", {
    cls: "pr-tabs",
    attr: { role: "group", "aria-label": "Filter by review status" },
  });
  const statusButtons = new Map();
  const states = [
    ["due", "Due now", due],
    [
      "upcoming",
      "Upcoming",
      selectItems(snapshot, { status: "upcoming" }).length,
    ],
    ["unstarted", "Not started", snapshot.counts.unstarted],
    ["all", "All items", snapshot.items.length],
    ["archived", "Archived", snapshot.counts.archived],
  ];
  if (snapshot.counts.attention)
    states.push(["attention", "Needs attention", snapshot.counts.attention]);
  for (const [id, label, count] of states) {
    const b = tabs.createEl("button", {
      text: `${label} ${count}`,
      attr: { type: "button", "aria-pressed": "false" },
    });
    statusButtons.set(id, b);
    b.addEventListener("click", () => {
      state.status = id;
      state.day = null;
      state.page = 0;
      renderList();
    });
  }
  const selection = library.createEl("div", {
    cls: "pr-selection",
    attr: { role: "status", "aria-live": "polite" },
  });
  const list = library.createEl("div", { cls: "pr-table-wrap" });
  const pager = library.createEl("div", { cls: "pr-pagination" });
  const PAGE_SIZE = 20;
  function renderList() {
    for (const [id, label] of states) {
      const button = statusButtons.get(id);
      const count = selectItems(snapshot, {
        domain: state.domain,
        status: id,
        search: state.search,
      }).length;
      button.textContent = `${label} ${count}`;
      button.setAttribute("aria-pressed", String(state.status === id));
    }
    for (const [day, b] of dayButtons)
      b.setAttribute("aria-pressed", String(state.day === day));
    const rows = selectItems(snapshot, state);
    state.page = Math.min(
      state.page,
      Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1),
    );
    selection.empty();
    selection.createEl("span", {
      text: `${rows.length} item${rows.length === 1 ? "" : "s"}${state.day ? ` scheduled for ${state.day}` : ""}`,
    });
    if (state.day) {
      const clear = selection.createEl("button", {
        text: "Clear date",
        attr: { type: "button" },
      });
      clear.addEventListener("click", () => {
        state.day = null;
        state.page = 0;
        renderList();
      });
    }
    list.empty();
    pager.empty();
    if (!rows.length) {
      list.createEl("p", {
        cls: "pr-empty",
        text:
          state.search || state.day || state.domain !== "all"
            ? "No items match these filters."
            : state.status === "due"
              ? "No overdue or due-today reviews. Your upcoming schedule is shown above."
              : state.status === "unstarted"
                ? "No active items are waiting for their first attempt."
                : state.status === "archived"
                  ? "No archived items."
                  : "No review items yet. Use /practice-review-add to register one.",
      });
      return;
    }
    const table = list.createEl("table");
    const head = table.createEl("thead").createEl("tr");
    for (const text of ["Item", "Next review", "Stage", "Last result"])
      head.createEl("th", { text, attr: { scope: "col" } });
    const body = table.createEl("tbody");
    // Group by module, keeping due order within each module.
    const order = (item) => {
      const index = domains.indexOf(item.domain);
      return index < 0 ? domains.length : index;
    };
    const grouped = rows
      .map((item, index) => ({ item, index }))
      .sort((a, b) => order(a.item) - order(b.item) || a.index - b.index)
      .map(({ item }) => item);
    let group = null;
    for (const item of grouped.slice(
      state.page * PAGE_SIZE,
      (state.page + 1) * PAGE_SIZE,
    )) {
      if (item.domain !== group) {
        group = item.domain;
        body.createEl("tr", { cls: "pr-group" }).createEl("th", {
          text: `${DOMAIN_LABELS[group] ?? group} · ${rows.filter((p) => p.domain === group).length}`,
          attr: { scope: "colgroup", colspan: "4" },
        });
      }
      const row = body.createEl("tr");
      const identity = row.createEl("td");
      link(identity, item.path, item.title, "pr-item-link");
      const redoText = item.redo
        ? `redo ${plural(item.redo.points, "point")} · ${item.redo.minutes} minutes`
        : item.redoFirst
          ? `${plural(item.redoFirst, "point")} to redo first`
          : "";
      if (redoText)
        identity.createEl("span", { cls: "pr-redo", text: redoText });
      identity.createEl("small", { text: item.id });
      const date = row.createEl("td");
      date.createEl("span", {
        text:
          item.nextReview ??
          (item.bucket === "attention" ? "Needs attention" : "Not scheduled"),
      });
      if (item.bucket === "overdue" || item.bucket === "today")
        date.createEl("small", {
          cls: "pr-" + item.bucket,
          text: item.bucket === "overdue" ? "Overdue" : "Today",
        });
      if (item.issues.length)
        identity.createEl("small", {
          cls: "pr-issue",
          text: item.issues.join(" · "),
        });
      const stageCell = row.createEl("td", { cls: "pr-stage-cell" });
      const result = row.createEl("td");
      if (item.redo) {
        // A redo changes neither the stage nor the attempts of its item.
        stageCell.createEl("span", {
          cls: "pr-none",
          text: "-",
          attr: { "aria-label": "No stage" },
        });
        result.createEl("span", { cls: "pr-result wrong", text: "Wrong" });
        if (item.lastReview)
          result.createEl("small", { text: item.lastReview });
        continue;
      }
      stageCell.createEl("span", {
        text:
          item.stage === null
            ? "Needs attention"
            : `${item.stage} of ${intervals.length}`,
      });
      if (item.attempts !== null)
        stageCell.createEl("small", {
          text: `${item.attempts} attempt${item.attempts === 1 ? "" : "s"}`,
        });
      result.createEl("span", {
        cls: "pr-result" + (item.result ? " " + item.result : ""),
        text: item.result ? RESULT_LABELS[item.result] : "No recorded result",
      });
      if (item.result === "failed" && item.unmet.length)
        result.createEl("small", {
          cls: "pr-unmet",
          text: `Not met: ${item.unmet.map(criterionLabel).join(", ")}`,
        });
      if (item.unfinishedOn)
        result.createEl("small", {
          text: `Not finished on ${item.unfinishedOn}`,
        });
      if (item.lastReview) result.createEl("small", { text: item.lastReview });
    }
    if (rows.length > PAGE_SIZE) {
      const previous = pager.createEl("button", {
        text: "Previous",
        attr: { type: "button" },
      });
      previous.disabled = state.page === 0;
      previous.addEventListener("click", () => {
        state.page--;
        renderList();
      });
      pager.createEl("span", {
        text: `Page ${state.page + 1} of ${Math.ceil(rows.length / PAGE_SIZE)}`,
      });
      const next = pager.createEl("button", {
        text: "Next",
        attr: { type: "button" },
      });
      next.disabled = (state.page + 1) * PAGE_SIZE >= rows.length;
      next.addEventListener("click", () => {
        state.page++;
        renderList();
      });
    }
  }
  renderList();
  root.createEl("p", {
    cls: "pr-footnote",
    text: "Opening an item or changing a filter does not record an attempt. Review dates and reflections are saved through the existing practice workflow.",
  });
  let current = today,
    timer;
  const refreshDay = () => {
    const day = dateKey(now());
    if (day !== current) {
      current = day;
      app.workspace.trigger("dataview:refresh-views");
    }
  };
  const midnight = () => {
    const clock = now();
    timer = setTimeout(
      () => {
        refreshDay();
        midnight();
      },
      new Date(
        clock.getFullYear(),
        clock.getMonth(),
        clock.getDate() + 1,
        0,
        0,
        1,
      ) - clock,
    );
  };
  const visible = () => {
    if (!page.hidden) refreshDay();
  };
  midnight();
  win?.addEventListener("focus", refreshDay);
  page?.addEventListener("visibilitychange", visible);
  dv.component.register(() => {
    clearTimeout(timer);
    win?.removeEventListener("focus", refreshDay);
    page?.removeEventListener("visibilitychange", visible);
  });
  return root;
}
if (typeof dv === "undefined")
  module.exports = {
    dateKey,
    shiftDay,
    buildSnapshot,
    selectItems,
    renderDashboard,
  };
else
  return (async () => {
    const shared = {};
    await dv.view("scripts/dashboard/practice-review/redo", shared);
    ({ dateKey, openRedos, redoEntry, redoSetting, shiftDay } = shared.redo);
    renderDashboard(dv, input.app, { container: input.container });
  })().catch((error) =>
    dv.paragraph(`Practice Review could not load: ${error.message}`),
  );
