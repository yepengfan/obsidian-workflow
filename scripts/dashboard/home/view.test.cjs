const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  dayKey,
  shiftDay,
  reviewCounts,
  taskCounts,
  weeklyCounts,
} = require("./view.js");
const { memory } = require("../knowledge-map/model.js");
const {
  archive,
  fakeApp,
  modules,
  notes,
} = require("../knowledge-map/fixtures.cjs");
test("review counts validate dates, distinguish unscheduled items and retain archived history", () => {
  const items = [
    { status: "active", next_review: null, review_count: 0 },
    { status: "active", next_review: "2026-11-17", review_count: 2 },
    { status: "active", next_review: "2026-11-16", review_count: 3 },
    { status: "active", next_review: "2026-11-18" },
    { status: "active", next_review: "2026-02-30" },
    { status: "archived", next_review: "2020-01-01", review_count: 7 },
  ];
  assert.deepEqual(reviewCounts(items, "2026-11-17"), {
    today: 1,
    redos: 0,
    overdue: 1,
    unstarted: 1,
    invalid: 1,
    rounds: 12,
  });
});
test("task summary only counts the real Tasks section and keeps unclassified work separate", () => {
  const h = (heading, line) => ({
    level: 2,
    heading,
    position: { start: { line } },
  });
  const t = (line, text, due, tags = ["#task/work"], status = " ") => ({
    line,
    text,
    due,
    tags,
    status,
  });
  const tasks = [
    t(1, "before"),
    t(6, "⭐", "2026-11-24"),
    t(7, "⭐", "2026-11-25"),
    t(8, "plain", "2020-01-01"),
    t(9, "plain"),
    t(10, "⭐", null, []),
    t(11, "finished", null, undefined, "x"),
    t(15, "other section"),
    t(22, "done section"),
  ];
  const result = taskCounts(
    tasks,
    [h("Tasks", 5), h("Notes", 14), h("Done", 20)],
    "2026-11-17",
  );
  assert.equal(result.open.length, 5);
  assert.deepEqual(result.quadrants, [1, 1, 1, 1]);
  assert.equal(result.unclassified, 1);
  assert.equal(result.important, 2);
  assert.equal(taskCounts(tasks, [], "2026-11-17").open.length, 0);
});
test("weekly activity uses calendar weeks and excludes future/invalid records", () => {
  const logs = [
    { date: "2026-11-15", problems_solved: [1, 2] },
    { date: "2026-11-16", problems_solved: [3] },
    { date: "2026-11-17", problems_solved: [4] },
    { date: "2026-11-18", problems_solved: [5] },
    { date: "bad", problems_solved: [6] },
  ];
  assert.deepEqual(
    weeklyCounts(logs, "problems_solved", "2026-11-17", 2),
    [2, 2],
  );
  assert.equal(shiftDay("2026-10-03", 1), "2026-10-04");
  assert.equal(dayKey("2026-02-30"), null);
  assert.equal(dayKey({ toISODate: () => "2024-02-29" }), "2024-02-29");
});

/** Renders Home in the isolated scope that dv.view uses. */
async function renderHome(t, { app, getModule, missing = [], reviews = [] }) {
  const fs = require("node:fs"),
    vm = require("node:vm");
  const roots = [],
    cleanup = [];
  class Element {
    constructor(tag, options = {}) {
      this.tag = tag;
      this.textContent = options.text ?? "";
      this.cls = options.cls ?? "";
      this.children = [];
      this.listeners = {};
      this.classList = { add: () => {} };
    }
    createEl(tag, options) {
      const child = new Element(tag, options);
      this.children.push(child);
      return child;
    }
    setAttribute(name, value) {
      this[name] = value;
    }
    addEventListener(name, fn) {
      this.listeners[name] = fn;
    }
    remove() {}
    all() {
      return [this, ...this.children.flatMap((c) => c.all())];
    }
  }
  const dv = {
    el(tag, text, options) {
      const el = new Element(tag, options);
      roots.push(el);
      return el;
    },
    page(path) {
      const id = path.match(/^system\/modules\/(.+)\/module$/)?.[1];
      return id ? getModule(id) : null;
    },
    pages(scope) {
      if (scope === '"Learning/Practice/System-Design/Solutions"')
        return [
          // Retired coverage checkpoints must not inflate the resumable WIP count.
          { file: { name: "progress", tags: ["#system-design/retired"] } },
          { file: { name: "progress", tags: ["#system-design/wip"] } },
          {
            file: { name: "progress", tags: ["#system-design/wip"] },
            round_completed_on: "2026-11-21",
          },
        ];
      if (scope === '"Learning/Practice/Review/Items"') return reviews;
      return [];
    },
    view: async (name, input) => {
      const file = {
        "scripts/dashboard/ui": "/../ui/view.js",
        "scripts/dashboard/practice-review/redo": "/../practice-review/redo.js",
        "scripts/dashboard/knowledge-map/model": "/../knowledge-map/model.js",
      }[name];
      // Dataview reports a view it cannot run in place and does not throw.
      if (file && !missing.includes(name))
        new Function("dv", "input", fs.readFileSync(__dirname + file, "utf8"))(
          dv,
          input,
        );
    },
    paragraph(text) {
      roots.push(new Element("p", { text }));
    },
    component: {
      register(fn) {
        cleanup.push(fn);
      },
    },
  };
  t.after(() => cleanup.forEach((fn) => fn()));
  const source = fs.readFileSync(__dirname + "/view.js", "utf8");
  // dv.view uses a separate Function scope: plugin-local require is unavailable there.
  await vm.runInNewContext(
    "(async function(dv,input){" + source + "})(dv,input)",
    { dv, input: { app, Notice: class {} }, setTimeout, clearTimeout, Date },
  );
  // The Knowledge Map card is filled after Home is shown.
  await new Promise(setImmediate);
  return roots.flatMap((r) => r.all());
}
const click = (link) =>
  link.listeners.click({ preventDefault() {}, stopPropagation() {} });

test("the isolated Dataview custom view renders every module and handles internal links once", async (t) => {
  const app = fakeApp();
  const all = await renderHome(t, { app, getModule: modules() });
  assert.equal(all.filter((el) => el.tag === "h3").length, 14);
  assert.equal(
    all.some((el) => el.textContent.startsWith("Home could not refresh")),
    false,
  );
  assert.ok(all.some((el) => el.textContent === "In progress 2"));
  const link = all.find(
    (el) => el.tag === "a" && el.textContent === "Dashboard ↗",
  );
  let prevented = false,
    stopped = false;
  await link.listeners.click({
    preventDefault() {
      prevented = true;
    },
    stopPropagation() {
      stopped = true;
    },
  });
  assert.equal(prevented, true);
  assert.equal(stopped, true);
  assert.deepEqual(app.opened, ["Learning/Practice/Review/00_index.md"]);
});

test("the Knowledge Map card shows the totals and opens the page at the right tab", async (t) => {
  const app = fakeApp();
  const all = await renderHome(t, { app, getModule: modules() });
  const card = all.find(
    (el) =>
      el.cls === "home-card" &&
      el.all().some(({ textContent }) => textContent === "Knowledge Map"),
  );
  const texts = card.all().map(({ textContent }) => textContent);
  const shown = ["Wrong", "Partly right", "With hints"].map((label) => [
    texts[texts.indexOf(label) - 1],
    label,
  ]);
  assert.deepEqual(shown, [
    ["2", "Wrong"],
    ["1", "Partly right"],
    ["1", "With hints"],
  ]);
  const link = (label) =>
    card.all().find(({ textContent }) => textContent === label);
  await click(link("2 coming up again →"));
  assert.equal(memory.place.view, "mistakes");
  await click(link("Dashboard ↗"));
  assert.equal(memory.place.view, "map");
  assert.deepEqual(app.opened, [
    "Learning/Practice/Knowledge Map.md",
    "Learning/Practice/Knowledge Map.md",
  ]);
});
test("the Knowledge Map card does not count archived items as coming up again", async (t) => {
  const footer = async (...archived) => {
    const app = fakeApp([...archive(...archived), ...notes()]);
    const all = await renderHome(t, { app, getModule: modules() });
    const texts = all.map(({ textContent }) => textContent);
    assert.equal(texts[texts.indexOf("Partly right") - 1], "1");
    return texts.find((text) => /coming up again|Mistakes and map/.test(text));
  };
  assert.equal(await footer(), "2 coming up again →");
  assert.equal(await footer("sdb-tea-shop"), "1 coming up again →");
  assert.equal(await footer("sdb-tea-shop", "lc-9002"), "Mistakes and map →");
});
test("the Knowledge Map card follows the switches", async (t) => {
  const texts = async (off, records) => {
    const app = fakeApp(records);
    const all = await renderHome(t, { app, getModule: modules(off) });
    return { app, all: all.map(({ textContent }) => textContent) };
  };
  const one = await texts(["algorithm"]);
  assert.ok(one.all.includes("Partly right"));
  assert.ok(!one.all.includes("With hints"), "no domain can have this outcome");
  const none = await texts([], notes());
  assert.ok(none.all.includes("Mistakes and map →"));
  const off = await texts(["knowledge-map"]);
  assert.ok(!off.all.includes("Partly right"));
  assert.deepEqual(off.app.reads, [], "a paused module reads nothing");
  const problems = await texts([], notes().slice(1));
  assert.ok(problems.all.includes("1 problem in the records"));
});
test("a Knowledge Map that cannot load leaves the rest of Home intact", async (t) => {
  const all = await renderHome(t, {
    app: fakeApp(),
    getModule: modules(),
    missing: ["scripts/dashboard/knowledge-map/model"],
  });
  assert.equal(all.filter((el) => el.tag === "h3").length, 14);
  assert.ok(
    all.some((el) =>
      el.textContent.startsWith("The records could not be read"),
    ),
  );
});

test("the review card counts redos only when one is due", async (t) => {
  const today = dayKey(new Date());
  const block = (due, next_review = shiftDay(today, 9)) => ({
    status: "active",
    domain: "sd-blocks",
    review_count: 1,
    next_review,
    open_points: [
      { id: "cup-size", state: "wrong", date: shiftDay(due, -3), due },
    ],
  });
  const redo = { after_days: 3, minutes: 5, domains: ["sd-blocks"] };
  const numbers = async (reviews, { setting = redo, missing } = {}) => {
    const all = await renderHome(t, {
      app: fakeApp(),
      getModule: (id) => ({ ...modules()(id), redo: setting }),
      missing,
      reviews,
    });
    const texts = all.map(({ textContent }) => textContent);
    const start = texts.indexOf("Due today") - 1;
    const end = texts.indexOf("Not started") + 1;
    return texts.slice(start, end).filter(Boolean).join(" ");
  };
  const none = "0 Due today 0 Overdue 0 Not started";
  const due = [block(today), block(shiftDay(today, -2))];
  assert.equal(
    await numbers(due),
    "0 Due today 2 Redo 0 Overdue 0 Not started",
  );
  assert.equal(await numbers([block(shiftDay(today, 1))]), none);
  assert.equal(await numbers([{ ...block(today), status: "archived" }]), none);
  assert.equal(await numbers([{ ...block(today), open_points: 7 }]), none);
  assert.equal(
    await numbers([block(today, today)]),
    "1 Due today 0 Overdue 0 Not started",
    "the redo is part of the round",
  );
  assert.equal(await numbers(due, { setting: null }), none);
  const missing = ["scripts/dashboard/practice-review/redo"];
  assert.equal(await numbers(due, { missing }), none);
});
