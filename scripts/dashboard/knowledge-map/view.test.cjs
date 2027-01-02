const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const knowledge = require("./model.js");
const { ordinal, shortDate } = require("./view.js");
const {
  REVIEW,
  RIGHT_REDO,
  STOPPED_MUSEUM,
  SWITCHES,
  WRONG_REDO,
  archive,
  fakeApp,
  item,
  items,
  lamps,
  modules,
  museum,
  notedShop,
  notes,
  pattern,
  recorded,
  round,
  tram,
  workers,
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
      const file = {
        "scripts/dashboard/ui": "../ui/view.js",
        "scripts/dashboard/practice-review/redo": "../practice-review/redo.js",
        "scripts/dashboard/knowledge-map/model": "model.js",
      }[name];
      run(Function, file, dv, input);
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
  assert.match(page.text(), /1 block not studied yet$/);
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
    getModule: modules(["algorithm", "system-design"]),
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

/** The page for the tea shop with mistake notes, with redos turned on. */
const openNoted = (later, extra, review = REVIEW) =>
  openPage({
    app: fakeApp([notedShop(later, extra), ...notes()]),
    getModule: (id) => ({ ...modules()(id), ...review, domains: SWITCHES }),
    place: { view: "mistakes" },
  });

test("a mistake with a note shows the gap, what is right and its redo", async () => {
  const page = await openNoted();
  assert.match(
    page.button("Opening hours").textContent,
    new RegExp(`^Opening hours Wrong redo on 5 Mar${YEAR} 2 Mar`),
  );
  assert.match(
    page.button("Queue order").textContent,
    /Partly right asked first next time/,
  );
  assert.match(page.button("Cup size").textContent, /Wrong coming up again/);
  page.press("Opening hours");
  const notes = page.byClass("km-note").map(({ textContent }) => textContent);
  assert.deepEqual(notes, [
    "What you did The shop opens when I wake up. The gap Guests cannot know when that is.",
    "What is right The shop opens at nine and closes at five. Remember Put the hours on the door.",
  ]);
  assert.equal(
    page.byClass("km-keep")[0].textContent,
    "Put the hours on the door.",
  );
  assert.equal(
    page.byClass("km-under")[0].textContent,
    `Wrong Tea Shop · 2 Mar${YEAR} redo on 5 Mar${YEAR}`,
  );
  page.press("‹ Mistakes");
  page.press("Cup size");
  assert.equal(
    page.byClass("km-under")[0].textContent,
    `Wrong Tea Shop · 1 Mar${YEAR}`,
    "an older mistake looks as before",
  );
});

test("the map and its tooltips name redos", async () => {
  const page = await openNoted([WRONG_REDO]);
  page.press("Map");
  const row = page
    .byClass("km-row")
    .find(({ textContent }) => textContent.startsWith("Opening hours"));
  assert.match(
    row.textContent,
    new RegExp(`redo on 8 Mar${YEAR} right 0 of 2`),
  );
  assert.match(row.children.at(-1).title, /Redo · weak$/);
  const short = page
    .byClass("km-again")
    .find(({ textContent }) => textContent === "asked first");
  assert.equal(short.title, "asked first next time");
});

test("a corrected mistake names the day, also in the timeline", async () => {
  const page = await openNoted([WRONG_REDO, RIGHT_REDO]);
  page.press("Tea Shop");
  const days = page.byClass("km-timeline")[0].children;
  assert.deepEqual(
    days.slice(2).map(({ textContent }) => textContent),
    [
      `5 Mar${YEAR} Redo Opening hours Wrong 2nd time Say both hours.`,
      `8 Mar${YEAR} Redo Opening hours now right`,
    ],
  );
  page.press("2nd time");
  const under = () => page.byClass("km-under")[0].textContent;
  const corrected = `✓ corrected on 8 Mar${YEAR}`;
  assert.equal(under(), `Wrong Tea Shop · 5 Mar${YEAR} · Redo ${corrected}`);
  page
    .all()
    .find((el) => el.attributes["aria-label"] === "Older")
    .listeners.click({});
  assert.equal(under(), `Wrong Tea Shop · 2 Mar${YEAR} ${corrected}`);
});

test("an archived block says so wherever a mistake would come up again", async () => {
  const page = await openNoted([], { status: "archived" });
  const waiting = /coming up again|redo on|asked first/;
  const labels = () =>
    page.byClass("km-archived").map(({ textContent }) => textContent);
  const all = ["archived", "archived", "archived"];
  assert.deepEqual(labels(), all);
  assert.doesNotMatch(page.text(), waiting);
  assert.match(
    page.button("Opening hours").textContent,
    new RegExp(
      `^Opening hours Wrong archived 2 Mar${YEAR} Put the hours on the door\\.$`,
    ),
  );
  page.press("Opening hours");
  assert.equal(
    page.byClass("km-under")[0].textContent,
    `Wrong Tea Shop · 2 Mar${YEAR} archived`,
  );
  assert.match(page.text(), /The gap Guests cannot know/);
  page.press("‹ Mistakes");
  page.press("Map");
  assert.deepEqual(labels(), all);
  assert.doesNotMatch(page.text(), waiting);
  assert.match(
    page.byClass("km-row").at(-1).textContent,
    /^Queue order archived right 0 of 1$/,
  );
  page.press("Tea Shop");
  assert.equal(page.byClass("km-timeline")[0].children.length, 2);
});

test("an archived problem is labelled, but its pattern can still come up", async () => {
  const records = (...extra) => [
    ...archive("lc-9002"),
    ...notes().filter(({ name }) => name !== "Largest First"),
    pattern("Largest First", "Sorting", [9002, 9004]),
    ...extra,
  ];
  const row = (page) =>
    page
      .byClass("km-row")
      .find(({ textContent }) => textContent.startsWith("Largest First"));
  const place = { domain: "algorithm" };
  const alone = await openPage({ app: fakeApp(records()), place });
  assert.match(row(alone).textContent, /^Largest First archived alone 1 of 2$/);
  alone.press("Mistakes");
  assert.match(
    alone.button("Stack Plates").textContent,
    /^Stack Plates With hints archived LC 9002/,
  );
  const other = item("lc-9004", "algorithm", "LC 9004 - Sort Cups", [
    round("2026-02-07", 1, "Failed"),
  ]);
  const both = await openPage({ app: fakeApp(records(other)), place });
  assert.match(
    row(both).textContent,
    /^Largest First coming up again alone 1 of 3$/,
  );
});

test("without the redo setting a noted mistake is only coming up again", async () => {
  const page = await openNoted([], {}, {});
  assert.doesNotMatch(page.text(), /redo on|asked first/);
  page.press("Opening hours");
  assert.match(page.text(), /coming up again/);
  assert.match(page.text(), /The gap Guests cannot know/);
});

/** The page for problems and a design whose mistakes are only recorded. */
const openRecorded = (place, records) => {
  const { items, notes } = recorded(records);
  return openPage({ app: fakeApp([...items, ...notes]), place });
};
const texts = (page, cls) =>
  page.byClass(cls).map(({ textContent }) => textContent);

test("the Mistakes list names unfinished, noted and hinted problems", async () => {
  const page = await openRecorded({ view: "mistakes", domain: "algorithm" });
  assert.deepEqual(
    page.byClass("km-filters")[0].children.map((node) => node.textContent),
    ["Not finished 1", "Wrong 0", "Partly right 1", "With hints 1"],
  );
  assert.deepEqual(texts(page, "km-entry"), [
    `Longest Tram Ride Not finished still due LC 9012 · 14 Apr${YEAR} Keep the sum.`,
    `Street Lamps Partly right LC 9013 · 13 Apr${YEAR} Check what is left over when the loop ends.`,
    `Earliest Free Worker With hints LC 9011 · 14 Apr${YEAR} Update who is free before you choose.`,
  ]);
  page.press("Not finished");
  assert.equal(page.byClass("km-entry").length, 2);
  assert.equal(page.button("Longest Tram Ride"), undefined);
});

test("old records have the filters they had", async () => {
  const page = await openPage({
    place: { view: "mistakes", domain: "algorithm" },
  });
  assert.deepEqual(
    page.byClass("km-filters")[0].children.map((node) => node.textContent),
    ["Wrong 1", "With hints 1"],
  );
});

test("a solved problem shows all its notes and no next step", async () => {
  const page = await openRecorded({ view: "mistakes", domain: "algorithm" });
  page.press("Earliest Free Worker");
  assert.deepEqual(texts(page, "km-under"), [
    `With hints Heaps · Two Heaps · 14 Apr${YEAR}`,
  ]);
  const first = "Update who is free before you choose.";
  const second = "Use a heap for the smallest.";
  assert.deepEqual(
    texts(page, "km-note"),
    [first, second].flatMap((text) => [
      `What you did Did not think of this: ${text} The gap This was missing: ${text}`,
      `What is right This is right: ${text} Remember ${text}`,
    ]),
  );
  assert.deepEqual(texts(page, "km-keep"), [first, second]);
});

test("an unfinished problem is still due on every screen", async () => {
  const page = await openRecorded({ domain: "algorithm" });
  const rows = () => texts(page, "km-row");
  assert.deepEqual(rows(), [
    "Sliding Window still due alone 1 of 2",
    "Sweep from the Left alone 1 of 1",
    "Two Heaps alone 1 of 2",
  ]);
  const [row] = page.byClass("km-row");
  assert.equal(
    row.children.at(-1).title,
    `LC 9012 · 2 Apr${YEAR} · Round 1 · Passed\nLC 9012 · 14 Apr${YEAR} · Not finished`,
  );
  page.press("Ranges");
  assert.match(page.text(), /Longest Tram Ride Not finished · first time/);
  page.press("Longest Tram Ride");
  assert.deepEqual(texts(page, "km-under"), [
    `Not finished Ranges · Sliding Window · 14 Apr${YEAR} still due`,
  ]);

  const solved = await openRecorded({ view: "mistakes", domain: "algorithm" }, [
    tram([round("2026-04-16", 2, "Passed")]),
  ]);
  assert.doesNotMatch(solved.text(), /still due/);
  solved.press("Longest Tram Ride");
  assert.deepEqual(texts(solved, "km-under"), [
    `Not finished Ranges · Sliding Window · 14 Apr${YEAR} ✓ corrected on 16 Apr${YEAR}`,
  ]);

  const archived = await openRecorded(
    { view: "mistakes", domain: "algorithm" },
    [tram([], { status: "archived" })],
  );
  assert.doesNotMatch(archived.text(), /still due/);
  assert.deepEqual(texts(archived, "km-archived"), ["archived"]);
});

test("the newer and older buttons tell two attempts of one day apart", async () => {
  const again = tram().text.slice(tram().text.indexOf("### 2026-04-14"));
  const page = await openRecorded({ view: "mistakes", domain: "algorithm" }, [
    tram([again.replaceAll("Keep the sum.", "Move one end at a time.")]),
  ]);
  page.press("Longest Tram Ride");
  const step = (label) =>
    page
      .all()
      .find((el) => el.attributes["aria-label"] === label)
      .listeners.click({});
  const shown = () => [
    texts(page, "km-keep")[0],
    page.byClass("km-pager")[0].children[1].textContent,
  ];
  assert.deepEqual(shown(), ["Move one end at a time.", "1 of 2"]);
  step("Older");
  assert.deepEqual(shown(), ["Keep the sum.", "2 of 2"]);
  step("Newer");
  assert.deepEqual(shown(), ["Move one end at a time.", "1 of 2"]);
});

test("full designs have their own tab, timeline and mistakes", async () => {
  const page = await openRecorded({ domain: "full-designs" }, [
    museum([STOPPED_MUSEUM]),
  ]);
  assert.deepEqual(
    page.byClass("km-domains")[0].children.map((node) => node.textContent),
    ["System Design", "Full designs", "Algorithm"],
  );
  assert.deepEqual(texts(page, "km-card"), [
    [
      "Museum Audio Guide 5 points",
      "Offline copies still due right 0 of 2",
      "Data flow still due right 0 of 1",
      "Correct a recording right 1 of 2",
      "API right 0 of 1",
      "1 always right",
    ].join(" "),
  ]);
  page.press("Museum Audio Guide");
  assert.deepEqual(texts(page, "km-under"), ["2 rounds · 5 points asked"]);
  assert.deepEqual(
    page
      .byClass("km-timeline")[0]
      .children.map(({ children }) => children[0].textContent),
    [
      `10 Apr${YEAR} Round 1 · 1 point right`,
      `14 Apr${YEAR} Round 2 · 1 other point right`,
      `20 Apr${YEAR} Not finished`,
    ],
  );
  assert.match(page.text(), /Offline copies Not finished 2nd time/);
  assert.match(page.text(), /Correct a recording now right/);
  page.press("2nd time");
  const under = () => texts(page, "km-under")[0];
  assert.equal(
    under(),
    `Not finished Museum Audio Guide · 20 Apr${YEAR} still due`,
  );
  assert.match(page.text(), /Design an audio guide for a museum/);
  page.press("‹ Museum");
  page.press("Correct a recording");
  assert.equal(
    under(),
    `Partly right Museum Audio Guide · 14 Apr${YEAR} ✓ corrected on 20 Apr${YEAR}`,
  );
});

test("a design tab without results per point says so", async () => {
  const page = await openPage({ place: { domain: "full-designs" } });
  assert.deepEqual(texts(page, "mdash-empty"), [
    "No results per point yet. 1 earlier design was saved without them.",
  ]);
  assert.deepEqual(texts(page, "km-notes"), []);
});

test("the Mistakes tab opens where something is still due", async () => {
  const page = await openRecorded({ view: "mistakes" }, [
    lamps(),
    workers(),
    museum([STOPPED_MUSEUM]),
  ]);
  assert.ok(page.button("Offline copies"));
});

test("the timeline says solved alone only when it was not so before", async () => {
  const solved = (n) =>
    round(`2026-04-2${n}`, n, "Passed", {
      criteria: "- Met `no_substantive_help`: No help",
    });
  const noted = lamps().text.slice(lamps().text.indexOf("### 2026-04-13"));
  const failed = round("2026-04-12", 1, "Failed");
  const last = async (...entries) => {
    const page = await openRecorded({ domain: "algorithm", topic: "Ranges" }, [
      item("lc-9013", "algorithm", "LC 9013 - Street Lamps", entries),
    ]);
    return texts(page, "km-word").at(-1);
  };
  assert.equal(await last(noted, solved(2)), "now without a mistake");
  assert.equal(await last(failed, noted, solved(3)), "now without a mistake");
  assert.equal(await last(failed, solved(2)), "now solved alone");
  assert.equal(
    await last(
      noted,
      round("2026-04-14", 2, "Passed", {
        criteria: "- Recorded `no_substantive_help`: One hint",
      }),
      solved(3),
    ),
    "now solved alone",
  );
  const tramPage = await openRecorded(
    { domain: "algorithm", topic: "Ranges" },
    [tram([solved(2)])],
  );
  assert.equal(texts(tramPage, "km-word").at(-1), "now solved alone");
});
