const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const knowledge = require("./model.js");
const { ordinal, shortDate } = require("./view.js");
const {
  fakeApp,
  item,
  items,
  modules,
  notes,
  round,
} = require("./fixtures.cjs");

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

class Element {
  constructor(tag, { text = "", cls = "", attr = {} } = {}, parent = null) {
    Object.assign(this, { tag, cls, parent, attributes: { ...attr } });
    this.ownText = text;
    this.children = [];
    this.listeners = {};
    this.dataset = { key: attr["data-key"] };
    this.classList = { add() {} };
    this.style = { setProperty() {} };
  }
  createEl(tag, options) {
    const child = new Element(tag, options, this);
    this.children.push(child);
    return child;
  }
  get textContent() {
    return [this.ownText, ...this.children.map((c) => c.textContent)]
      .filter(Boolean)
      .join(" ")
      .replace(/ +/g, " ");
  }
  set textContent(text) {
    this.children = [];
    this.ownText = text;
  }
  setAttribute(name, value) {
    this.attributes[name] = value;
  }
  addEventListener(name, listener) {
    this.listeners[name] = listener;
  }
  empty() {
    this.children = [];
  }
  remove() {
    this.parent.children = this.parent.children.filter((c) => c !== this);
  }
  all() {
    return [this, ...this.children.flatMap((child) => child.all())];
  }
}

// The fixtures are from 2026; the page shows the year of any other year.
const YEAR = new Date().getFullYear() === 2026 ? "" : " 2026";

/** Runs the page the way Dataview does: every script in its own scope. */
async function openPage({
  app = fakeApp(),
  getModule = modules(),
  place,
} = {}) {
  if (place !== undefined) knowledge.memory.place = place;
  const roots = [];
  const run = (Kind, name, dv, input) =>
    new Kind(
      "dv",
      "input",
      fs.readFileSync(path.join(__dirname, name), "utf8"),
    )(dv, input);
  const dv = {
    el(tag, text, options) {
      const root = new Element(tag, { ...options, text });
      roots.push(root);
      return root;
    },
    paragraph: (text) => dv.el("p", text),
    page: (name) => getModule(name.match(/modules\/(.+)\/module/)[1]),
    async view(name, input) {
      run(
        Function,
        name.endsWith("/model") ? "model.js" : "../ui/view.js",
        dv,
        input,
      );
    },
  };
  await run(AsyncFunction, "view.js", dv, { app });
  const all = () => roots.flatMap((root) => root.all());
  const page = {
    app,
    all,
    text: () => all().find(({ cls }) => cls === "mdash-content").textContent,
    byClass: (cls) => all().filter((el) => el.cls.split(" ").includes(cls)),
    button: (label) =>
      all().find((el) => el.tag === "button" && el.textContent.includes(label)),
    link: (label) =>
      all().find((el) => el.tag === "a" && el.textContent === label),
    press(label) {
      const node = page.button(label);
      assert.ok(node, `no button "${label}"`);
      node.listeners.click({});
    },
  };
  return page;
}

test("the map lists missed points first and says what is always right", async () => {
  const page = await openPage({ place: null });
  const [tea] = page.byClass("km-card");
  assert.match(tea.textContent, /^Tea Shop 3 points/);
  assert.deepEqual(
    tea.children.slice(1).map((row) => row.textContent),
    [
      "Queue order coming up again right 0 of 2",
      "Opening hours right 1 of 2",
      "1 always right",
    ],
  );
  assert.match(page.text(), /Always right so far/);
  assert.match(
    page.byClass("km-clean")[0].textContent,
    /^Bakery 3 points · 1 not asked yet$/,
  );
  assert.match(page.text(), /1 block not studied yet · 1 full design left out/);
  page.press("Algorithm");
  assert.match(page.text(), /Counting 2 patterns Basket Scan alone 2 of 4/);
  assert.match(page.text(), /Marked Scan alone 1 of 3/);
});

test("a long card stops at four points and counts the rest", async () => {
  const names = ["one", "two", "three", "four", "five", "six"];
  const record = item("sdb-big", "sd-blocks", "Big", [
    round("2026-03-01", 1, "Needs work", {
      points: names.map((name) => `- weak \`${name}\`: No.`).join("\n"),
    }),
  ]);
  const page = await openPage({ app: fakeApp([record]), place: null });
  const [card] = page.byClass("km-card");
  assert.equal(card.children.filter(({ cls }) => cls === "km-row").length, 4);
  assert.equal(card.children.at(-1).textContent, "2 more");
});

test("the Mistakes tab filters by outcome and keeps its counts", async () => {
  const page = await openPage({ place: { view: "mistakes" } });
  assert.match(page.button("Wrong").textContent, /Wrong 1/);
  assert.match(page.button("Partly right").textContent, /Partly right 1/);
  assert.deepEqual(
    page.byClass("km-entry").map((entry) => entry.textContent),
    [
      `Queue order Partly right coming up again 2 times · 4 Mar${YEAR} one queue for everybody`,
      `Opening hours Wrong 1 Mar${YEAR} Name the opening hours before anything else.`,
    ],
  );
  page.press("Wrong");
  assert.equal(page.button("Wrong").attributes["aria-pressed"], "false");
  assert.equal(page.byClass("km-entry").length, 1);
  page.press("Partly right");
  assert.match(page.text(), /No mistakes of the selected types\./);
});

test("a topic opens its timeline, then its points", async () => {
  const page = await openPage({ place: null });
  page.press("Tea Shop");
  assert.match(page.text(), /^‹ Map Tea Shop 2 rounds · 3 of 3 points asked/);
  const days = page.byClass("km-timeline")[0].children;
  assert.equal(days.length, 2);
  assert.match(days[0].textContent, /Opening hours Wrong · first time/);
  assert.match(days[1].textContent, /Round 2 · 1 other point right/);
  assert.match(days[1].textContent, /Queue order Partly right 2nd time/);
  assert.match(days[1].textContent, /Opening hours now right/);
  page.press("Points");
  assert.deepEqual(
    page.byClass("km-entry").map((entry) => entry.textContent),
    [
      "Queue order Partly right right 0 of 2 Serve FIFO and explain why",
      "Opening hours Wrong right 1 of 2 Say when the shop opens",
      "Cup size right 1 of 1 Pick a cup for each guest",
    ],
  );
  page.press("‹ Map");
  assert.ok(page.button("Tea Shop"));
});

test("one mistake shows what happened, what to remember and its record", async () => {
  const page = await openPage({ place: { view: "mistakes" } });
  page.press("Queue order");
  assert.match(
    page.text(),
    /You run a tea shop by the sea\. What you did Forgot the second queue\. Remember, in your words one queue for everybody/,
  );
  assert.match(page.text(), /1 of 2/);
  const pager = (label) =>
    page.all().find((el) => el.attributes["aria-label"] === label);
  assert.equal(pager("Newer").disabled, true);
  pager("Older").listeners.click({});
  assert.match(
    page.text(),
    /Remember Serve guests in the order of the queue\./,
  );
  assert.match(page.text(), /2 of 2/);
  assert.equal(pager("Older").disabled, true);
  await page.link("Open full record ↗").listeners.click({
    preventDefault() {},
    stopPropagation() {},
  });
  assert.deepEqual(page.app.opened, [
    "Learning/Practice/Review/Items/sdb-tea-shop.md#2026-03-01 · Round 1",
  ]);
  // The way back from the record leads to the same mistake.
  const again = await openPage();
  assert.match(again.text(), /2 of 2/);
  again.press("‹ Mistakes");
  assert.ok(again.button("Opening hours"));
});

test("a problem names all its patterns, and missing text is said", async () => {
  const page = await openPage({
    place: { view: "mistakes", domain: "algorithm" },
  });
  page.press("Count Apples");
  assert.match(page.text(), /Counting · Basket Scan, Marked Scan · 2 Feb/);
  assert.match(page.text(), /What you did Nothing was recorded\./);
});

test("outcomes are always named, not only colored", async () => {
  const page = await openPage({ place: null });
  const symbols = page.byClass("km-symbol");
  assert.ok(symbols.length);
  for (const { attributes } of symbols) {
    assert.equal(attributes.role, "img");
    assert.match(attributes["aria-label"], /Wrong|Partly right|Right/);
  }
});

test("problems in the records are listed with a link", async () => {
  const page = await openPage({
    app: fakeApp([...items(), ...notes().slice(1)]),
    place: null,
  });
  assert.match(
    page.byClass("km-issues")[0].textContent,
    /^1 problem found while reading the records Blocks The block map is missing/,
  );
});

test("a paused module or domain and an empty map say so", async () => {
  const paused = await openPage({ getModule: modules(["knowledge-map"]) });
  assert.equal(paused.text(), "Knowledge Map is paused.");
  assert.deepEqual(paused.app.reads, []);
  const off = await openPage({
    getModule: modules(["algorithm", "sd-blocks"]),
  });
  assert.match(off.text(), /No practice domain is turned on/);
  const one = await openPage({
    getModule: modules(["algorithm"]),
    place: { domain: "algorithm" },
  });
  assert.equal(one.button("Algorithm"), undefined);
  assert.ok(one.button("Tea Shop"), "the remaining domain is shown instead");
  const empty = await openPage({ app: fakeApp(notes()), place: null });
  assert.match(empty.text(), /No rounds are recorded yet\./);
});

test("a second copy of the page does not overwrite the place in use", async () => {
  const page = await openPage({ place: null });
  page.press("Tea Shop");
  await openPage({ place: undefined });
  assert.equal(knowledge.memory.place.topic, "sdb-tea-shop");
});

test("dates show another year and times read naturally", () => {
  const today = new Date(2026, 11, 31);
  assert.equal(shortDate("2026-02-09", today), "9 Feb");
  assert.equal(shortDate("2025-12-31", today), "31 Dec 2025");
  assert.deepEqual([2, 3, 4, 11, 12, 13, 21, 22, 111].map(ordinal), [
    "2nd",
    "3rd",
    "4th",
    "11th",
    "12th",
    "13th",
    "21st",
    "22nd",
    "111th",
  ]);
});
