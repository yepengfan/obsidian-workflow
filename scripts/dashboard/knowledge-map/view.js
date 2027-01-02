// Knowledge Map page. model.js reads the records; this file only shows them.
const SYMBOLS = {
  open: '<circle cx="6" cy="6" r="3.4"></circle>',
  wrong: '<path d="M3 3l6 6M9 3l-6 6"/>',
  partial: '<path d="M2.5 6h7"/>',
  hints: '<path d="M4 4.3a2 2 0 1 1 2.8 1.9c-.6.3-.8.6-.8 1.1M6 9.8v.01"/>',
  right: '<path d="M2.5 6.3l2.3 2.3 4.7-5"/>',
};
const OUTCOME_LABELS = {
  open: "Not finished",
  wrong: "Wrong",
  partial: "Partly right",
  hints: "With hints",
  right: "Right",
};
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
// A topic card lists at most this many points; a longer list ends with "3 more".
const CARD_ROWS = 5;

/** "19 Dec", with the year when it is not the current one. */
function shortDate(day, today = new Date()) {
  const [year, month, date] = day.split("-").map(Number);
  const text = `${date} ${MONTHS[month - 1]}`;
  return year === today.getFullYear() ? text : `${text} ${year}`;
}

function ordinal(n) {
  const teen = n % 100 > 10 && n % 100 < 14;
  return `${n}${(!teen && ["", "st", "nd", "rd"][n % 10]) || "th"}`;
}

function renderPage({ app, ui, knowledge, map, now = new Date() }) {
  const { count, isMistake, memory, severity, timelineOf, worst } = knowledge;
  const { el, link } = ui;
  const root = el(ui.content, "div", "", "km");
  const date = (day) => shortDate(day, now);

  // ── Place: what is shown. It survives refreshes and the way back from a record.
  // Obsidian renders a note twice, also in its hidden editor, so only the copy
  // in use remembers its place. ──
  const place = {
    view: "map", // map | mistakes
    domain: null,
    topic: null, // group id
    tab: "timeline", // timeline | points
    mistake: null, // { topic, subject, order }
    hidden: [], // outcomes filtered out of Mistakes
    scroll: 0,
    back: [], // scroll position and focus of the screens below this one
    ...memory.place,
  };
  const remember = () => {
    memory.place = place;
  };
  if (!map.domains.some(({ id }) => id === place.domain)) {
    const first =
      place.view === "mistakes" &&
      map.domains.find(({ groups }) => groups.some(({ waiting }) => waiting));
    place.domain = (first || map.domains[0]).id;
  }
  const domain = () => map.domains.find(({ id }) => id === place.domain);
  const groupById = (id) => domain().groups.find((group) => group.id === id);

  const scroller = root.closest?.(".markdown-preview-view, .cm-scroller");
  const keepScroll = () => {
    if (!root.isConnected) {
      scroller.removeEventListener("scroll", keepScroll);
      return;
    }
    place.scroll = scroller.scrollTop;
    remember();
  };
  const focusKey = () =>
    root.contains?.(document.activeElement)
      ? document.activeElement.dataset.key
      : undefined;
  const byKey = (key) =>
    key && root.querySelector(`[data-key="${CSS.escape(key)}"]`);

  /** Changes what is shown on the same screen and keeps the keyboard focus. */
  function update(change) {
    const key = focusKey();
    Object.assign(place, change);
    remember();
    render();
    byKey(key)?.focus({ preventScroll: true });
  }
  /** Opens a screen on top of this one. */
  function open(change) {
    place.back.push({ scroll: scroller?.scrollTop ?? 0, key: focusKey() });
    Object.assign(place, change);
    remember();
    render();
    if (scroller) scroller.scrollTop = 0;
    root.querySelector?.("h1")?.focus({ preventScroll: true });
  }
  function goBack() {
    const { scroll = 0, key } = place.back.pop() ?? {};
    if (place.mistake) place.mistake = null;
    else place.topic = null;
    remember();
    render();
    if (scroller) scroller.scrollTop = scroll;
    byKey(key)?.focus({ preventScroll: true });
  }

  // ── Parts ──
  function button(parent, cls, key, action, pressed) {
    const node = parent.createEl("button", {
      cls,
      attr: { type: "button", "data-key": key },
    });
    if (pressed !== undefined)
      node.setAttribute("aria-pressed", String(pressed));
    node.addEventListener("click", action);
    return node;
  }
  function symbol(parent, outcome) {
    const node = parent.createEl("span", {
      cls: `km-symbol km-${outcome}`,
      attr: { role: "img", "aria-label": OUTCOME_LABELS[outcome] },
    });
    node.innerHTML = `<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYMBOLS[outcome]}</svg>`;
  }
  /** A name behind its symbol; they stay together when a long name wraps. */
  function named(parent, outcome, name) {
    const title = el(parent, "span", "", "km-title");
    symbol(title, outcome);
    el(title, "b", name);
  }
  const pill = (parent, outcome, text = OUTCOME_LABELS[outcome]) =>
    el(parent, "span", text, `km-pill km-${outcome}`);
  /** When an open mistake is asked again. Older records only say that it is. */
  const comingUp = (parent, outcome, state) =>
    el(
      parent,
      "span",
      !state
        ? "coming up again"
        : state.redo
          ? `redo on ${date(state.redo)}`
          : "asked first next time",
      `km-again km-${outcome}`,
    );
  /** An open mistake that is not asked again, because its item is archived. */
  const archivedLabel = (parent) =>
    el(parent, "span", "archived", "km-archived");
  /** An attempt that was not finished leaves its whole item due. */
  const stillDue = (parent) =>
    el(parent, "span", "still due", "km-again km-open");
  /** What happens next with a mistake; nothing when it is only recorded. */
  function stateOf(parent, entry, outcome) {
    if (entry.due) stillDue(parent);
    else if (entry.again) comingUp(parent, outcome, entry.state);
    else if (entry.archived) archivedLabel(parent);
  }
  const attempt = ({ redo, unfinished, round }) =>
    redo ? "Redo" : unfinished ? "Not finished" : `Round ${round}`;
  const muted = (parent, text) => el(parent, "span", text, "km-muted");
  const joined = (parts) => parts.filter(Boolean).join(" · ");
  function choices(parent, cls, label, options, selected, action) {
    const group = parent.createEl("div", {
      cls,
      attr: { role: "group", "aria-label": label },
    });
    for (const [id, text] of options)
      button(
        group,
        "",
        `${label} ${id}`,
        () => action(id),
        id === selected,
      ).textContent = text;
  }
  /** "right 2 of 3"; its tooltip names every round behind the numbers. */
  function score(parent, point) {
    const { words } = domain();
    const right = point.results.filter(
      (result) => result.alone || !isMistake(result),
    ).length;
    muted(parent, `${words.right} ${right} of ${point.results.length}`).title =
      point.results
        .map((result) =>
          joined([
            result.subject.label,
            date(result.date),
            result.unfinished ? "" : attempt(result),
            result.word,
          ]),
        )
        .join("\n");
  }
  function keyLine(parent, { mistake }) {
    el(
      parent,
      "span",
      mistake.key?.text ?? "No lesson was recorded.",
      mistake.key ? "km-key" : "km-key km-missing",
    );
  }
  const openMistake = (group, entry, result = entry.missed[0]) =>
    open({
      mistake: {
        topic: group.id,
        subject: entry.subject.id,
        order: result.order,
      },
    });
  const openTopic = (group) => open({ topic: group.id, tab: "timeline" });

  // ── Map ──
  const missedPoints = (group) =>
    group.points
      .filter((point) => point.results.some(isMistake))
      .map((point) => {
        const entries = group.mistakes.filter(({ points }) =>
          points.includes(point),
        );
        const open = entries.filter(({ again }) => again);
        return {
          point,
          outcome: worst(point.results),
          missed: point.results.filter(isMistake).length,
          due: entries.some(({ due }) => due),
          again: open.length > 0,
          archived: entries.some(({ archived }) => archived),
          state: open[0]?.state,
        };
      })
      .sort(
        (a, b) =>
          (b.again || b.due) - (a.again || a.due) ||
          severity(b.outcome) - severity(a.outcome) ||
          b.missed - a.missed,
      );

  function renderMap() {
    const { groups, words } = domain();
    const size = (group) =>
      count(group.points.length + group.unasked, words.point);
    const unasked = (group) =>
      group.unasked ? `${group.unasked} not asked yet` : "";
    const cards = el(root, "div", "", "km-cards");
    for (const group of groups.filter(({ mistakes }) => mistakes.length)) {
      const card = button(cards, "km-card", `topic ${group.id}`, () =>
        openTopic(group),
      );
      const head = el(card, "span", "", "km-card-head");
      el(head, "b", group.title);
      muted(head, size(group));
      const missed = missedPoints(group);
      const rows = missed.slice(
        0,
        missed.length > CARD_ROWS ? CARD_ROWS - 1 : CARD_ROWS,
      );
      for (const { point, outcome, due, again, state, archived } of rows) {
        const row = el(card, "span", "", "km-row");
        symbol(row, outcome);
        if (due || state) {
          // The state moves below a long name, so neither is cut.
          const both = el(row, "span", "", "km-both");
          el(both, "span", point.name);
          const note = due ? stillDue(both) : comingUp(both, outcome, state);
          if (!due && !state.redo) {
            note.title = note.textContent;
            note.textContent = "asked first";
          }
        } else {
          el(row, "span", point.name, "km-name").title = point.name;
          if (again) comingUp(row, outcome);
          else if (archived) archivedLabel(row);
        }
        score(row, point);
      }
      const more = missed.length - rows.length;
      const always = group.points.length - missed.length;
      el(
        card,
        "span",
        joined([
          more ? `${more} more` : "",
          always ? `${always} always ${words.always}` : "",
          unasked(group),
        ]),
        "km-card-foot",
      );
    }
    const clean = groups.filter(({ mistakes }) => !mistakes.length);
    if (clean.length) {
      el(root, "h2", `Always ${words.always} so far`);
      const list = el(root, "div", "", "km-clean");
      for (const group of clean) {
        const row = button(list, "", `topic ${group.id}`, () =>
          openTopic(group),
        );
        symbol(row, "right");
        el(row, "b", group.title);
        muted(row, joined([size(group), unasked(group)]));
      }
    }
    if (!groups.length) el(root, "p", domain().empty, "mdash-empty");
    if (domain().notes.length)
      el(root, "p", joined(domain().notes), "km-notes");
  }

  // ── Mistakes ──
  function renderMistakes() {
    const { groups, mistakes, outcomes } = domain();
    const filters = root.createEl("div", {
      cls: "km-filters",
      attr: { role: "group", "aria-label": "Show" },
    });
    for (const outcome of outcomes) {
      const shown = !place.hidden.includes(outcome);
      const filter = button(
        filters,
        "",
        `filter ${outcome}`,
        () =>
          update({
            hidden: shown
              ? [...place.hidden, outcome]
              : place.hidden.filter((id) => id !== outcome),
          }),
        shown,
      );
      symbol(filter, outcome);
      el(filter, "span", OUTCOME_LABELS[outcome]);
      el(
        filter,
        "b",
        String(mistakes.filter((entry) => entry.outcome === outcome).length),
      );
    }
    let empty = true;
    for (const group of groups) {
      const entries = group.mistakes.filter(
        ({ outcome }) => !place.hidden.includes(outcome),
      );
      if (!entries.length) continue;
      empty = false;
      const block = el(root, "section", "", "km-group");
      const topic = button(el(block, "h2"), "", `topic ${group.id}`, () =>
        openTopic(group),
      );
      el(topic, "span", group.title);
      el(topic, "small", "Timeline ›");
      const list = el(block, "div");
      for (const entry of entries) {
        const [last] = entry.missed;
        const node = button(
          list,
          "km-entry",
          `mistake ${group.id} ${entry.subject.id}`,
          () => openMistake(group, entry),
        );
        const line = el(node, "span", "", "km-line");
        el(line, "b", entry.subject.name);
        pill(line, entry.outcome);
        stateOf(line, entry, entry.outcome);
        muted(
          line,
          joined([
            entry.missed.length > 1 ? `${entry.missed.length} times` : "",
            entry.subject.label,
            date(last.date),
          ]),
        );
        keyLine(node, last);
      }
    }
    if (empty)
      el(
        root,
        "p",
        mistakes.length
          ? "No mistakes of the selected types."
          : "No mistakes are recorded.",
        "mdash-empty",
      );
  }

  // ── Topic ──
  function renderTimeline(group) {
    const list = el(root, "ol", "", "km-timeline");
    for (const entry of timelineOf(group)) {
      const item = el(list, "li");
      const head = el(item, "div", "", "km-day");
      el(head, "b", date(entry.date));
      const detail = muted(head, "");
      if (entry.record) link(detail, entry.record, attempt(entry));
      // A redo is about one point, so there are no others to count.
      if (entry.right && !entry.redo)
        el(
          detail,
          "span",
          ` · ${entry.right} ${entry.events.length ? "other " : ""}${entry.right === 1 ? "point" : "points"} right`,
        );
      for (const { result, mistake, times, after } of entry.events) {
        const { subject } = mistake;
        const node = times
          ? button(
              item,
              "km-entry",
              `event ${subject.id} ${result.order}`,
              () => openMistake(group, mistake, result),
            )
          : el(item, "div", "", "km-entry");
        const line = el(node, "span", "", "km-line");
        named(line, result.outcome, subject.name);
        const label = times
          ? OUTCOME_LABELS[result.outcome] + (times > 1 ? "" : " · first time")
          : // A problem solved alone with a mistake was solved alone before.
            after.alone
            ? "now without a mistake"
            : `now ${domain().words.always}`;
        el(line, "span", label, `km-word km-${result.outcome}`);
        if (times > 1) pill(line, result.outcome, `${ordinal(times)} time`);
        if (subject.label) {
          const source = muted(line, times ? subject.label : "");
          if (!times) link(source, result.record, subject.label);
        }
        if (times) keyLine(node, result);
      }
    }
  }
  function renderPoints(group) {
    const list = el(root, "div", "", "km-points");
    const missed = missedPoints(group);
    const rest = group.points.filter((point) =>
      missed.every((entry) => entry.point !== point),
    );
    for (const { point, outcome } of [
      ...missed,
      ...rest.map((point) => ({ point, outcome: "right" })),
    ]) {
      const entry = group.mistakes.find(({ points }) => points.includes(point));
      const node = entry
        ? button(list, "km-entry", `point ${point.id}`, () =>
            openMistake(group, entry),
          )
        : el(list, "div", "", "km-entry");
      const line = el(node, "span", "", "km-line");
      named(line, outcome, point.name);
      if (entry) pill(line, outcome);
      score(line, point);
      if (point.meaning) el(node, "span", point.meaning, "km-key");
    }
  }
  function renderTopic(group) {
    heading(group.title, place.view === "mistakes" ? "Mistakes" : "Map");
    const info = muted(el(root, "div", "", "km-under"), "");
    const [first, ...others] = group.info;
    if (group.record) link(info, group.record, first);
    else el(info, "span", first);
    el(info, "span", ` · ${others.join(" · ")}`);
    if (!group.mistakes.length) return renderPoints(group);
    choices(
      root,
      "km-subtabs",
      `${group.title} view`,
      [
        ["timeline", "Timeline"],
        ["points", domain().words.points],
      ],
      place.tab,
      (tab) => update({ tab }),
    );
    if (place.tab === "points") renderPoints(group);
    else renderTimeline(group);
  }

  // ── One mistake ──
  function renderMistake(group, entry) {
    const index = entry.missed.findIndex(
      ({ order }) => order === place.mistake.order,
    );
    const result = entry.missed[Math.max(index, 0)];
    const { scene, did, key, notes = [] } = result.mistake;
    const { subject } = entry;
    heading(subject.name, place.topic ? group.title : "Mistakes");
    const under = el(root, "div", "", "km-under km-line");
    pill(under, result.outcome);
    muted(
      under,
      joined([
        group.title,
        // A problem is named by its patterns; a point is already the title.
        ...(subject.label ? [entry.points.map((p) => p.name).join(", ")] : []),
        date(result.date),
        result.redo ? "Redo" : "",
      ]),
    );
    const corrected = entry.history
      .slice(entry.history.indexOf(result))
      .find((later) => !isMistake(later));
    if (notes.length && corrected)
      el(
        under,
        "span",
        `✓ corrected on ${date(corrected.date)}`,
        "km-again km-right",
      );
    else if (notes.length || (entry.due && !corrected))
      stateOf(under, entry, result.outcome);
    el(
      root,
      "p",
      scene ?? "No scenario was recorded.",
      scene ? "km-scene" : "km-scene km-missing",
    );
    const note = (outcome, parts) => {
      const block = el(root, "section", "", `km-note km-${outcome}`);
      for (const [title, text, cls = ""] of parts) {
        el(block, "h2", title);
        el(
          block,
          "p",
          text ?? "Nothing was recorded.",
          text ? cls : "km-missing",
        );
      }
    };
    // The first note is also the line in the lists; a round can have several.
    const [written, ...others] = notes;
    for (const part of [
      { ...written, you: did, remember: key?.text },
      ...others,
    ]) {
      note(result.outcome, [
        ["What you did", part.you, "km-clamp"],
        ...(part.gap ? [["The gap", part.gap]] : []),
      ]);
      note("right", [
        ...(part.right ? [["What is right", part.right]] : []),
        [
          key?.from === "reflection" ? "Remember, in your words" : "Remember",
          part.remember,
          key?.from === "note" ? "km-keep" : "",
        ],
      ]);
    }
    const foot = el(root, "div", "", "km-foot");
    link(foot, result.record, "Open full record ↗");
    if (entry.missed.length < 2) return;
    const pager = el(foot, "span", "", "km-pager");
    const step = (text, label, to) => {
      const target = entry.missed[to];
      const node = button(pager, "", label, () =>
        update({ mistake: { ...place.mistake, order: target.order } }),
      );
      node.textContent = text;
      node.setAttribute("aria-label", label);
      node.disabled = !target;
    };
    const at = Math.max(index, 0);
    step("‹", "Newer", at - 1);
    el(pager, "span", `${at + 1} of ${entry.missed.length}`);
    step("›", "Older", at + 1);
  }

  // ── Page ──
  function heading(title, backTo) {
    button(root, "km-back", "back", goBack).textContent = `‹ ${backTo}`;
    root.createEl("h1", { text: title, attr: { tabindex: "-1" } });
  }
  function renderIssues() {
    const issues = [...map.issues, ...domain().issues];
    if (!issues.length) return;
    const details = el(root, "details", "", "km-issues");
    el(
      details,
      "summary",
      `${count(issues.length, "problem")} found while reading the records`,
    );
    const list = el(details, "ul");
    for (const { path, name, reason } of issues) {
      const item = el(list, "li");
      link(item, path, name);
      el(item, "span", ` ${reason}`);
    }
  }
  function render() {
    root.empty();
    const topic = place.topic && groupById(place.topic);
    const from = place.mistake && groupById(place.mistake.topic);
    const entry = from?.mistakes.find(
      ({ subject }) => subject.id === place.mistake.subject,
    );
    if (entry) return renderMistake(from, entry);
    place.mistake = null;
    if (topic) return renderTopic(topic);
    place.topic = null;
    place.back = [];
    const top = el(root, "div", "", "km-top");
    choices(
      top,
      "km-tabs",
      "View",
      [
        ["map", "Map"],
        ["mistakes", "Mistakes"],
      ],
      place.view,
      (view) => update({ view }),
    );
    choices(
      top,
      "km-domains",
      "Practice",
      map.domains.map(({ id, label }) => [id, label]),
      place.domain,
      (id) => update({ domain: id }),
    );
    renderIssues();
    if (place.view === "mistakes") renderMistakes();
    else renderMap();
  }

  render();
  if (scroller) {
    scroller.scrollTop = place.scroll;
    scroller.addEventListener("scroll", keepScroll, { passive: true });
  }
  return root;
}

async function showPage(dv, app) {
  const shared = {
    app,
    title: "Knowledge Map",
    description: "What you practiced, and what to remember from your mistakes.",
  };
  await dv.view("scripts/dashboard/ui", shared);
  const say = (text) =>
    shared.ui.el(shared.ui.content, "p", text, "mdash-empty");
  const getModule = (id) => dv.page(`system/modules/${id}/module`);
  if (getModule("knowledge-map")?.enabled !== true) {
    say("Knowledge Map is paused.");
    return;
  }
  const loading = say("Reading your practice records…");
  await dv.view("scripts/dashboard/practice-review/redo", shared);
  await dv.view("scripts/dashboard/knowledge-map/model", shared);
  const { knowledge, ui } = shared;
  try {
    const map = await knowledge.load(app, getModule);
    loading.remove();
    if (map.domains.length) renderPage({ app, ui, knowledge, map });
    else say("No practice domain is turned on for Knowledge Map.");
  } catch (error) {
    loading.textContent = `Knowledge Map could not load: ${error.message}`;
  }
}

if (typeof dv === "undefined")
  module.exports = { ordinal, renderPage, shortDate };
else
  return showPage(dv, input.app).catch((error) =>
    dv.paragraph(`Knowledge Map could not load: ${error.message}`),
  );
