const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildMap, load, memory, timelineOf } = require("./model.js");
const {
  NOTE,
  REVIEW,
  RIGHT_REDO,
  STOPPED_MUSEUM,
  STOPPED_TRAM,
  SWITCHES,
  WRONG_REDO,
  archive,
  blocks,
  fakeApp,
  input,
  item,
  items,
  lamps,
  lines,
  mistakeNote,
  modules,
  museum,
  notedShop,
  notes,
  pattern,
  recorded,
  redo,
  round,
  tram,
  unfinished,
  workers,
} = require("./fixtures.cjs");

const domainOf = (map, id) => map.domains.find((domain) => domain.id === id);
const groupOf = (map, id, title) =>
  domainOf(map, id).groups.find((group) => group.title === title);
const reasons = (domain) => domain.issues.map(({ reason }) => reason);
const mistake = (map, id, name) =>
  domainOf(map, id).mistakes.find(({ subject }) => subject.name === name);
/** One algorithm round that was not solved alone, and the line to remember. */
const remembered = (sections) =>
  buildMap(
    input({
      items: [
        item("lc-1", "algorithm", "LC 1 - Sample", [
          round("2026-02-01", 1, "Failed", sections),
        ]),
      ],
      notes: [pattern("Sample Pattern", "Samples", [1])],
    }),
  ).domains.at(-1).mistakes[0].missed[0].mistake.key;
/** One block round with these sections. */
const block = (sections, title = "Tea Shop", id = "sdb-tea-shop") =>
  buildMap(
    input({
      items: [
        item(id, "sd-blocks", title, [
          round("2026-03-01", 1, "Needs work", sections),
        ]),
      ],
    }),
  ).domains[0];

test("System Design records become blocks, points and results", () => {
  const map = buildMap(input());
  const domain = domainOf(map, "system-design");
  assert.deepEqual(
    domain.groups.map(({ title, info, unasked }) => [title, ...info, unasked]),
    [
      ["Tea Shop", "2 rounds", "3 of 3 points asked", 0],
      ["Bakery", "1 round", "2 of 3 points asked", 1],
    ],
  );
  const [tea] = domain.groups;
  assert.deepEqual(
    tea.points.map(({ name, results }) => [
      name,
      results.map(({ round, outcome, word }) => [round, outcome, word]),
    ]),
    [
      [
        "Opening hours",
        [
          [1, "wrong", "weak"],
          [2, "right", "mastered"],
        ],
      ],
      [
        "Queue order",
        [
          [1, "partial", "partial"],
          [2, "partial", "partial"],
        ],
      ],
      ["Cup size", [[2, "right", "mastered"]]],
    ],
  );
  assert.equal(tea.points[1].meaning, "Serve FIFO and explain why");
  assert.equal(
    tea.points[0].results[0].record,
    "Learning/Practice/Review/Items/sdb-tea-shop.md#2026-03-01 · Round 1",
  );
  assert.deepEqual(domain.notes, ["1 block not studied yet"]);
  assert.deepEqual(domain.issues, []);
});

test("every Algorithm result word has an outcome, and an unknown one is reported", () => {
  const words = {
    Passed: "right",
    independent: "right",
    独立完成: "right",
    assisted: "hints",
    提示后完成: "hints",
    Failed: "wrong",
  };
  const unclear = ["completed", "incomplete"];
  const list = [...Object.keys(words), ...unclear];
  const map = buildMap(
    input({
      items: [
        item(
          "lc-1",
          "algorithm",
          "LC 1 - Sample",
          list.map((word, i) => round(`2026-02-0${i + 1}`, i + 1, word)),
        ),
      ],
      notes: [pattern("Sample Pattern", "Samples", [1])],
    }),
  );
  const domain = domainOf(map, "algorithm");
  assert.deepEqual(
    domain.groups[0].points[0].results.map(({ outcome }) => outcome),
    Object.values(words),
  );
  assert.equal(domain.issues.length, unclear.length);
  assert.match(domain.issues[0].reason, /Round 7 has the result "completed"/);
});

test("the Chinese round headings and sections are read too", () => {
  const record = item("lc-1", "algorithm", "LC 1 - Sample", [
    "### 2026-02-01 · 第 1 轮\r\n\r\n**提示后完成** · 下次复习 2026-02-02\r\n\r\n#### 本人心得\r\n\r\n先想清楚边界\r\n\r\n#### 本次作答\r\n\r\ncode\r\n",
  ]);
  const map = buildMap(
    input({ items: [record], notes: [pattern("P", "Samples", [1])] }),
  );
  const [entry] = domainOf(map, "algorithm").mistakes;
  assert.deepEqual(entry.missed[0].mistake.key, {
    text: "先想清楚边界",
    from: "reflection",
  });
  assert.match(entry.missed[0].record, /#2026-02-01 · 第 1 轮$/);
});

test("a problem in two patterns appears in both and counts once", () => {
  const map = buildMap(input());
  const counting = groupOf(map, "algorithm", "Counting");
  assert.deepEqual(
    counting.points.map(({ name, results }) => [name, results.length]),
    [
      ["Basket Scan", 4],
      ["Marked Scan", 3],
    ],
  );
  assert.deepEqual(counting.info, ["2 problems", "2 patterns"]);
  assert.equal(
    counting.points[0].meaning,
    "Look at each thing once. Then stop.",
  );
  const entry = mistake(map, "algorithm", "Count Apples");
  assert.equal(entry.points.length, 2);
  assert.deepEqual(
    entry.missed.map(({ date, outcome }) => [date, outcome]),
    [
      ["2026-02-02", "hints"],
      ["2026-02-01", "wrong"],
    ],
  );
  assert.deepEqual(map.totals, { wrong: 2, partial: 1, hints: 1, again: 2 });
  assert.deepEqual(domainOf(map, "algorithm").notes, [
    "1 pattern without a recorded round",
  ]);
});

test("coming up again follows the latest result only", () => {
  const map = buildMap(input());
  assert.equal(mistake(map, "system-design", "Opening hours").again, false);
  assert.equal(mistake(map, "system-design", "Queue order").again, true);
  assert.equal(mistake(map, "algorithm", "Count Apples").again, false);
  assert.equal(mistake(map, "algorithm", "Stack Plates").again, true);
  // A topic with something coming up again is listed first.
  assert.equal(domainOf(map, "algorithm").groups[0].title, "Sorting");
});

test("an open mistake of an archived item is not coming up again", () => {
  const before = buildMap(input());
  const map = buildMap(
    input({ items: archive("sdb-tea-shop", "lc-9001", "lc-9002") }),
  );
  const flags = (id, name) => {
    const { again, archived } = mistake(map, id, name);
    return { again, archived };
  };
  const shelved = { again: false, archived: true };
  assert.deepEqual(flags("system-design", "Queue order"), shelved);
  assert.deepEqual(flags("algorithm", "Stack Plates"), shelved);
  // Corrected mistakes need no label.
  const corrected = { again: false, archived: false };
  assert.deepEqual(flags("system-design", "Opening hours"), corrected);
  assert.deepEqual(flags("algorithm", "Count Apples"), corrected);
  // The mistakes still count; only what is coming up changes.
  assert.deepEqual(map.totals, { ...before.totals, again: 0 });
  for (const [index, domain] of map.domains.entries()) {
    const old = before.domains[index];
    assert.equal(domain.mistakes.length, old.mistakes.length);
    for (const group of domain.groups)
      assert.deepEqual(
        timelineOf(group).map(({ date, events }) => [date, events.length]),
        timelineOf(groupOf(before, domain.id, group.title)).map(
          ({ date, events }) => [date, events.length],
        ),
      );
  }
});

test("archived blocks and problems come after what is coming up again", () => {
  const bakery = item("sdb-bakery", "sd-blocks", "Bakery", [
    round("2026-03-02", 1, "Passed", {
      points: "- partial `price-list`: No price for one loaf.",
    }),
  ]);
  const order = (list, id) =>
    domainOf(buildMap(input({ items: list })), id).groups.map(
      ({ title }) => title,
    );
  const swap = (list) =>
    list.map((record) => (record.name === bakery.name ? bakery : record));
  // More mistakes come first, as long as both blocks are in review.
  assert.deepEqual(order(swap(items()), "system-design"), [
    "Tea Shop",
    "Bakery",
  ]);
  assert.deepEqual(order(swap(archive("sdb-tea-shop")), "system-design"), [
    "Bakery",
    "Tea Shop",
  ]);
  const fold = item("lc-9003", "algorithm", "LC 9003 - Fold Napkins", [
    round("2026-02-04", 1, "Failed"),
  ]);
  assert.deepEqual(
    order([...archive("lc-9002").slice(0, -1), fold], "algorithm"),
    ["Counting", "Sorting"],
  );
});

test("a problem without a pattern note stays visible and is reported", () => {
  const map = buildMap(
    input({ notes: notes().filter(({ name }) => name !== "Largest First") }),
  );
  const group = groupOf(map, "algorithm", "No matching pattern");
  assert.equal(group.points[0].name, "LC 9002 · Stack Plates");
  assert.ok(
    reasons(domainOf(map, "algorithm")).includes(
      "No pattern note lists this problem.",
    ),
  );
});

test("a pattern without a category or properties is reported", () => {
  const broken = { ...pattern("Broken", "", []), frontmatter: null };
  const map = buildMap(
    input({
      notes: [...notes(), pattern("No Home", undefined, [9003]), broken],
    }),
  );
  const domain = domainOf(map, "algorithm");
  assert.ok(groupOf(map, "algorithm", "No category"));
  assert.deepEqual(reasons(domain), [
    "This pattern has no category.",
    "The properties of this pattern cannot be read.",
  ]);
});

test("missing and unreadable Points are reported, never guessed", () => {
  assert.deepEqual(reasons(block({ feedback: "No points here." })), [
    "2026-03-01 · Round 1 has no Points section.",
  ]);
  assert.deepEqual(reasons(block({ points: "All good." })), [
    "2026-03-01 · Round 1 has a point that cannot be read.",
    "2026-03-01 · Round 1 has no readable points.",
  ]);
  const odd = block({
    points:
      "- mastered `cup-size`: Fine.\n- great `opening-hours`: ?\n- weak `cup-size`: Twice.",
  });
  assert.equal(odd.issues.length, 2);
  assert.deepEqual(
    odd.groups[0].points.map(({ name }) => name),
    ["Cup size"],
  );
});

test("unknown blocks and points are shown and reported", () => {
  const points = "- mastered `tea-leaves`: Fine.";
  const unknownPoint = block({ points });
  assert.deepEqual(reasons(unknownPoint), [
    "The point tea-leaves is not in the block map.",
  ]);
  assert.equal(unknownPoint.groups[0].info[1], "0 of 3 points asked");
  const unknownBlock = block({ points }, "Kiosk", "sdb-kiosk");
  assert.deepEqual(reasons(unknownBlock), [
    "Its block is not in the block map.",
  ]);
  assert.equal(unknownBlock.groups[0].info[1], "1 point asked");
});

test("a missing block map keeps the results and is reported once", () => {
  const map = buildMap(input({ notes: [] }));
  const domain = domainOf(map, "system-design");
  assert.equal(domain.groups.length, 2);
  assert.deepEqual(reasons(domain), [
    "The block map is missing or cannot be read.",
  ]);
  const empty = buildMap(
    input({ notes: [blocks("# Blocks\n\n## tea-shop\n")] }),
  );
  assert.equal(domainOf(empty, "system-design").issues.length, 1);
});

test("records that disagree with their properties are reported", () => {
  const one = round("2026-02-01", 1, "Passed");
  const check = (rounds, extra) => {
    const map = buildMap(
      input({
        items: [item("lc-1", "algorithm", "LC 1 - Sample", rounds, extra)],
        notes: [pattern("P", "Samples", [1])],
      }),
    );
    return reasons(domainOf(map, "algorithm"));
  };
  assert.deepEqual(check([one], { review_count: 3 }), [
    "Its properties say 3 rounds, but 1 could be read.",
  ]);
  assert.deepEqual(check([one], { review_count: undefined }), [
    "The number of rounds is missing from its properties.",
  ]);
  assert.deepEqual(check([round("2026-02-01", 2, "Passed")]), [
    "Its rounds are not numbered in order.",
  ]);
  const map = buildMap(
    input({
      items: [
        { ...items()[0], frontmatter: null },
        item("fe-1", "frontend", "Button", [one]),
      ],
    }),
  );
  assert.deepEqual(
    map.issues.map(({ reason }) => reason),
    [
      "Its properties cannot be read.",
      'No map for the practice domain "frontend".',
    ],
  );
});

test("learner text that looks like a heading does not start a round", () => {
  const submission =
    "### 2026-02-09 · Round 9\n\n**not a result**\n\n### My plan\n\n**bold**";
  const map = buildMap(
    input({
      items: [
        item("lc-1", "algorithm", "LC 1 - Sample", [
          round("2026-02-01", 1, "Passed", { submission }),
        ]),
      ],
      notes: [pattern("P", "Samples", [1])],
    }),
  );
  const domain = domainOf(map, "algorithm");
  assert.equal(domain.groups[0].points[0].results.length, 1);
  assert.deepEqual(domain.issues, []);
});

test("a domain needs its switch, its module and its source module", () => {
  const ids = (extra) => {
    const map = buildMap(input(extra));
    assert.deepEqual(map.issues, [], "a switched-off domain is no problem");
    return map.domains.map(({ id }) => id);
  };
  assert.deepEqual(ids(), ["system-design", "full-designs", "algorithm"]);
  const off = {
    ...SWITCHES,
    algorithm: { ...SWITCHES.algorithm, enabled: false },
  };
  assert.deepEqual(ids({ switches: off }), ["system-design", "full-designs"]);
  assert.deepEqual(ids({ isEnabled: (id) => id !== "sd-blocks" }), [
    "full-designs",
    "algorithm",
  ]);
  assert.deepEqual(ids({ isEnabled: (id) => id !== "system-design" }), [
    "algorithm",
  ]);
  assert.deepEqual(ids({ isEnabled: () => false }), []);
  assert.deepEqual(buildMap(input({ isEnabled: () => false })).totals, {
    wrong: 0,
    partial: 0,
    hints: 0,
    again: 0,
  });
});

test("a switch without an adapter is reported", () => {
  const map = buildMap(
    input({
      switches: {
        ...SWITCHES,
        piano: { enabled: true, module: "piano", source: "piano" },
      },
    }),
  );
  assert.equal(map.domains.length, 3);
  assert.deepEqual(
    map.issues.map(({ name, reason }) => [name, reason]),
    [["piano", "This kind of practice has no adapter."]],
  );
});

test("the line to remember is quoted: reflection, advice, then evidence", () => {
  const feedback =
    "Forgot the empty basket. Next time, check the empty basket first.";
  assert.deepEqual(
    remembered({ reflection: "check `empty` first", feedback }),
    {
      text: "check empty first",
      from: "reflection",
    },
  );
  assert.deepEqual(remembered({ feedback }), {
    text: "Check the empty basket first.",
    from: "feedback",
  });
  assert.deepEqual(
    remembered({
      reflection: "Reflection explicitly skipped.",
      feedback:
        "20 minutes (learner-reported). Reflection explicitly skipped. The loop stopped too early.\n\n**Best solution**\n\nNext time, read this answer.",
    }),
    { text: "The loop stopped too early.", from: "evidence" },
  );
  assert.equal(
    remembered({ feedback: "12 minutes (learner-reported)." }),
    null,
  );
  assert.equal(remembered({}), null);
});

test("each missed point gets the advice and the remark about it", () => {
  const points =
    "- weak `opening-hours`: Said it never closes.\n- partial `queue-order`: Served the loudest guest.";
  const keys = (sections) =>
    Object.fromEntries(
      block({ points, ...sections }).mistakes.map(({ subject, missed }) => [
        subject.name,
        missed[0].mistake.key?.text ?? null,
      ]),
    );
  assert.deepEqual(
    keys({
      feedback:
        "Missed / to review next time:\n- Serve the queue in order. Extra: smile.\n- Write the opening hours on the door.",
    }),
    {
      "Opening hours": "Write the opening hours on the door.",
      "Queue order": "Serve the queue in order.",
    },
  );
  assert.deepEqual(
    keys({
      reflection: "1 - the queue has one end\n2 - hours are on the door",
    }),
    {
      "Opening hours": "hours are on the door",
      "Queue order": "the queue has one end",
    },
  );
  // A remark that fits no point in particular stays with each of them.
  assert.deepEqual(keys({ reflection: "slow down" }), {
    "Opening hours": "slow down",
    "Queue order": "slow down",
  });
});

test("what happened is quoted, and missing text stays missing", () => {
  const map = buildMap(input());
  const [second, first] = mistake(
    map,
    "system-design",
    "Queue order",
  ).missed.map((result) => result.mistake);
  assert.equal(first.did, "Served the loudest guest first.");
  assert.equal(first.scene, "You run a tea shop.");
  assert.equal(second.scene, "You run a tea shop by the sea.");
  const apples = mistake(map, "algorithm", "Count Apples");
  assert.equal(apples.missed[0].mistake.scene, "Count the apples in a basket.");
  assert.equal(apples.missed[0].mistake.did, null);
  const [bare] = block({ points: "- weak `cup-size`:" }).mistakes;
  assert.deepEqual(bare.missed[0].mistake, {
    scene: null,
    did: null,
    key: null,
  });
});

test("the timeline tells rounds for blocks and eventful days for patterns", () => {
  const map = buildMap(input());
  const story = (group) =>
    timelineOf(group).map(({ date, round, right, events }) => [
      date,
      round,
      right,
      events.map(({ mistake, result, times }) => [
        mistake.subject.name,
        result.outcome,
        times,
      ]),
    ]);
  assert.deepEqual(story(groupOf(map, "system-design", "Tea Shop")), [
    [
      "2026-03-01",
      1,
      0,
      [
        ["Opening hours", "wrong", 1],
        ["Queue order", "partial", 1],
      ],
    ],
    [
      "2026-03-04",
      2,
      1,
      [
        ["Queue order", "partial", 2],
        ["Opening hours", "right", 0],
      ],
    ],
  ]);
  assert.deepEqual(story(groupOf(map, "algorithm", "Counting")), [
    ["2026-02-01", undefined, 0, [["Count Apples", "wrong", 1]]],
    ["2026-02-02", undefined, 0, [["Count Apples", "hints", 2]]],
    ["2026-02-05", undefined, 0, [["Count Apples", "right", 0]]],
  ]);
});

test("the timeline and the lists show the same mistakes", () => {
  for (const { groups } of buildMap(input()).domains)
    for (const group of groups) {
      const listed = group.mistakes.flatMap(({ missed }) => missed);
      const told = timelineOf(group)
        .flatMap(({ events }) => events)
        .filter(({ times }) => times);
      assert.equal(told.length, listed.length);
      assert.ok(told.every(({ result }) => listed.includes(result)));
    }
});

test("loading reads only what is switched on and reads changed files again", async () => {
  memory.files.clear();
  const app = fakeApp([
    ...items(),
    ...notes(),
    { path: "Journal/Private.md", name: "Private", text: "", frontmatter: {} },
  ]);
  const getModule = modules(["algorithm"]);
  const first = await load(app, getModule);
  assert.deepEqual(
    first.domains.map(({ id }) => id),
    ["system-design", "full-designs"],
  );
  assert.ok(!app.reads.some((path) => /Patterns|Journal/.test(path)));
  const count = app.reads.length;
  await load(app, getModule);
  assert.equal(app.reads.length, count, "unchanged files are not read again");
  app.files[0].stat = { mtime: 2, size: 1 };
  await load(app, getModule);
  assert.deepEqual(app.reads.slice(count), [app.files[0].path]);

  memory.files.clear();
  app.reads.length = 0;
  const none = await load(app, () => ({ enabled: false }));
  assert.deepEqual([none.domains, app.reads], [[], []]);
});

/** The tea shop with mistake notes, read on 3 March 2026. */
const noted = (later, extra, options = {}) =>
  domainOf(
    buildMap(
      input({
        items: [notedShop(later, extra)],
        review: REVIEW,
        today: "2026-03-03",
        ...options,
      }),
    ),
    "system-design",
  );
const named = ({ mistakes }, name) =>
  mistakes.find(({ subject }) => subject.name === name);

test("a mistake note is shown as written, and older rounds as before", () => {
  const domain = noted();
  assert.deepEqual(domain.issues, []);
  const hours = named(domain, "Opening hours").missed[0].mistake;
  assert.equal(hours.did, NOTE.You);
  assert.equal(hours.notes.length, 1);
  assert.equal(hours.notes[0].right, NOTE.Right);
  assert.equal(hours.notes[0].gap, NOTE.Gap);
  assert.deepEqual(hours.key, { text: NOTE.Remember, from: "note" });
  assert.equal(
    hours.scene,
    "You run a tea shop. It is noon. Ten guests wait at the door.",
  );
  const order = named(domain, "Queue order").missed[0].mistake;
  assert.equal(order.did, "1 of 2 fixed checks met", "no note was written");
  assert.equal(order.notes[0].gap, undefined);
  const cup = named(domain, "Cup size");
  assert.equal(cup.missed[0].mistake.notes, undefined);
  assert.equal(cup.missed[0].mistake.key.from, "reflection");
  assert.equal(cup.state, null);
});

test("an open mistake says when it is asked again", () => {
  const states = (later, extra, options) => {
    const domain = noted(later, extra, options);
    return ["Opening hours", "Queue order", "Cup size"].map(
      (name) => named(domain, name).state,
    );
  };
  const first = { redo: null };
  assert.deepEqual(states(), [{ redo: "2026-03-05" }, first, null]);
  assert.deepEqual(states([WRONG_REDO]), [{ redo: "2026-03-08" }, first, null]);
  assert.deepEqual(states([WRONG_REDO, RIGHT_REDO]), [null, first, null]);
  // The normal round comes first when it is due now or a day after the redo.
  for (const next_review of ["2026-03-03", "2026-03-06"])
    assert.deepEqual(states([], { next_review }), [first, first, null]);
  assert.deepEqual(states([], { next_review: "2026-03-07" })[0], {
    redo: "2026-03-05",
  });
  // Nothing is asked again in an archived block or without the redo setting.
  const unknown = [null, null, null];
  assert.deepEqual(states([], { status: "archived" }), unknown);
  assert.deepEqual(states([], {}, { review: { enabled: true } }), unknown);
  assert.deepEqual(
    states([], {}, { review: { ...REVIEW, enabled: false } }),
    unknown,
  );
});

test("redos are results of their point, but not rounds", () => {
  const domain = noted([WRONG_REDO, RIGHT_REDO]);
  assert.deepEqual(domain.issues, []);
  const [shop] = domain.groups;
  assert.deepEqual(shop.info, ["2 rounds", "3 of 3 points asked"]);
  const hours = named(domain, "Opening hours");
  assert.equal(hours.again, false);
  assert.deepEqual(
    hours.history.map(({ round, redo, outcome }) => [round, redo, outcome]),
    [
      [2, undefined, "wrong"],
      [undefined, true, "wrong"],
      [undefined, true, "right"],
    ],
  );
  assert.equal(
    hours.missed[0].record,
    "Learning/Practice/Review/Items/sdb-tea-shop.md#2026-03-05 · Redo opening-hours",
  );
  assert.equal(
    hours.missed[0].mistake.scene,
    "You open a second tea shop. It has no door yet.",
  );
  assert.deepEqual(
    timelineOf(shop).map(({ round, redo, events }) => [
      round ?? redo,
      ...events.map(({ mistake, times }) => `${mistake.subject.name} ${times}`),
    ]),
    [
      [1, "Cup size 1"],
      [2, "Opening hours 1", "Queue order 1"],
      [true, "Opening hours 2"],
      [true, "Opening hours 0"],
    ],
  );
});

test("a redo and a round on the same day keep their order", () => {
  const later = [
    RIGHT_REDO,
    round("2026-03-08", 3, "Passed", {
      points: "- weak `opening-hours`: Forgot them.",
      mistakes: mistakeNote("opening-hours", "wrong", "first next time", NOTE),
    }),
  ];
  const domain = noted(later, {
    open_points: [{ id: "opening-hours", state: "wrong", date: "2026-03-08" }],
  });
  const hours = named(domain, "Opening hours");
  assert.equal(hours.again, true);
  assert.deepEqual(hours.state, { redo: null }, "every point was wrong");
  assert.equal(timelineOf(domain.groups[0]).length, 4);
});

test("learner text that looks like a note or a redo stays text", () => {
  const domain = block({
    points: "- weak `cup-size`: Took the biggest cup.",
    reflection: [
      "#### Mistakes",
      "##### `cup-size` · wrong · redo 2026-03-05",
      "- You: nothing",
      "### 2026-03-02 · Redo cup-size",
      "It went well.",
    ].join("\n"),
  });
  assert.deepEqual(domain.issues, []);
  const [{ missed, history }] = domain.mistakes;
  assert.equal(history.length, 1);
  assert.equal(missed[0].mistake.notes, undefined);
  assert.match(missed[0].mistake.key.text, /You: nothing/);
});

test("only as many redos are read as the properties name, from the newest", () => {
  const copied = [
    "- weak `cup-size`: Took the biggest cup.",
    "",
    "#### My reflection",
    "",
    redo("2026-03-01", "cup-size", "Right", {
      redo: "- mastered `cup-size`: 2 of 2 fixed checks met",
    }),
  ].join("\n");
  const record = (later, extra) =>
    domainOf(
      buildMap(
        input({
          items: [
            item(
              "sdb-tea-shop",
              "sd-blocks",
              "Tea Shop",
              [
                round("2026-03-01", 1, "Needs work", { points: copied }),
                ...later,
              ],
              extra,
            ),
          ],
        }),
      ),
      "system-design",
    );
  const results = ({ mistakes }) =>
    mistakes[0].history.map(({ date, outcome }) => [date, outcome]);
  const before = record([]);
  assert.deepEqual(before.issues, []);
  assert.deepEqual(results(before), [["2026-03-01", "wrong"]]);
  assert.match(before.mistakes[0].missed[0].mistake.key.text, /Redo cup-size/);
  const after = record([
    redo("2026-03-04", "cup-size", "Right", {
      redo: "- mastered `cup-size`: 2 of 2 fixed checks met",
    }),
  ]);
  assert.deepEqual(after.issues, []);
  assert.deepEqual(results(after), [
    ["2026-03-01", "wrong"],
    ["2026-03-04", "right"],
  ]);
  assert.deepEqual(reasons(record([], { redo_ids: ["a", "b"] })), [
    "Its properties name 2 redos, but 1 could be read.",
  ]);
});

test("the backslash before copied redo headings is not shown", () => {
  const { text } = remembered({
    reflection:
      "I copied:\n\\### 2026-03-01 · Redo cup-size\n\n**Right** · 4 min · done",
  });
  assert.match(text, /^I copied:\n2026-03-01 · Redo cup-size/);
});

test("a point the server no longer lists has no state", () => {
  const open_points = [
    { id: "queue-order", state: "partly right", date: "2026-03-02" },
  ];
  const domain = noted([], { open_points });
  assert.equal(named(domain, "Opening hours").state, null);
  assert.deepEqual(named(domain, "Queue order").state, { redo: null });
  assert.equal(
    named(noted([], { open_points: undefined }), "Queue order").state,
    null,
  );
  assert.deepEqual(reasons(noted([], { open_points: 7 })), [
    "Its open points cannot be read.",
  ]);
});

test("notes and redos that cannot be read are reported", () => {
  const points = "- weak `cup-size`: Took the biggest cup.";
  assert.deepEqual(
    reasons(block({ points, mistakes: "##### cup-size\n\n- You: a cup" })),
    ["2026-03-01 · Round 1 has a mistake note that cannot be read."],
  );
  const other = redo("2026-03-05", "opening-hours", "Right", {
    redo: "- mastered `cup-size`: 2 of 2 fixed checks met",
  });
  assert.deepEqual(reasons(noted([other])), [
    "2026-03-05 · Redo opening-hours has a point that cannot be read.",
    "2026-03-05 · Redo opening-hours has no readable points.",
  ]);
  const empty = redo("2026-03-05", "opening-hours", "Right");
  assert.deepEqual(reasons(noted([empty])), [
    "2026-03-05 · Redo opening-hours has no Redo result section.",
  ]);
});

/** The mistakes of one domain as [name, outcome, what happens next]. */
const overview = (map, id) =>
  domainOf(map, id).mistakes.map(({ subject, outcome, ...entry }) => [
    subject.name,
    outcome,
    ["due", "again", "archived"].filter((state) => entry[state]).join(),
  ]);
const times = (group) =>
  timelineOf(group).map(({ round, unfinished, right, events }) => [
    round ?? (unfinished && "not finished"),
    right,
    ...events.map(({ mistake, times }) => `${mistake.subject.name} ${times}`),
  ]);

test("a solved problem only records its hint and its notes", () => {
  const map = buildMap(recorded());
  const algorithm = domainOf(map, "algorithm");
  assert.deepEqual(algorithm.issues, []);
  assert.deepEqual(overview(map, "algorithm"), [
    ["Longest Tram Ride", "open", "due"],
    ["Street Lamps", "partial", ""],
    ["Earliest Free Worker", "hints", ""],
  ]);
  const [hint] = mistake(map, "algorithm", "Earliest Free Worker").missed;
  assert.deepEqual(
    hint.mistake.notes.map(({ remember }) => remember),
    ["Update who is free before you choose.", "Use a heap for the smallest."],
  );
  assert.deepEqual(hint.mistake.key, {
    text: "Update who is free before you choose.",
    from: "note",
  });
  assert.equal(hint.mistake.scene, "Give each job to a free worker.");
  const [alone] = mistake(map, "algorithm", "Street Lamps").missed;
  assert.equal(alone.alone, true, "it counts as solved alone");
  assert.equal(hint.alone, undefined);
  assert.deepEqual(algorithm.outcomes, ["open", "wrong", "partial", "hints"]);
});

test("a hint or a note without the other, and old rounds, read as they are", () => {
  const entries = [
    round("2026-04-01", 1, "assisted"),
    round("2026-04-02", 2, "Passed", {
      criteria: "- Recorded `no_substantive_help`: One hint",
      feedback: "Next time, draw the ranges first.",
    }),
    round("2026-04-03", 3, "Passed", {
      criteria: "- Met `no_substantive_help`: No help",
    }),
    round("2026-04-04", 4, "Failed", {
      criteria: "- Not met `no_substantive_help`: One hint",
    }),
  ];
  const read = (count) =>
    domainOf(
      buildMap(
        recorded([
          item("lc-9011", "algorithm", "LC 9011 - A", entries.slice(0, count)),
        ]),
      ),
      "algorithm",
    ).mistakes[0];
  assert.deepEqual(
    read(4).history.map(({ outcome }) => outcome),
    ["hints", "hints", "right", "wrong"],
  );
  assert.deepEqual(
    [1, 2, 3, 4].map((count) => read(count).again),
    [true, false, false, true],
    "only the old result words ask a problem again",
  );
  assert.equal(read(2).missed[0].mistake.key.text, "Draw the ranges first.");
});

test("an unfinished problem is still due until its next entry", () => {
  const tramOf = (later, extra) =>
    overview(buildMap(recorded([tram(later, extra)])), "algorithm")[0].at(-1);
  assert.equal(tramOf(), "due");
  assert.equal(tramOf([unfinished("2026-04-15")]), "due");
  assert.equal(tramOf([round("2026-04-15", 2, "Passed")]), "");
  assert.equal(tramOf([round("2026-04-15", 2, "Failed")]), "again");
  assert.equal(tramOf([], { status: "archived" }), "archived");
  const unclear = buildMap(
    recorded([tram([round("2026-04-15", 2, "completed")])]),
  );
  assert.deepEqual(overview(unclear, "algorithm"), [
    ["Longest Tram Ride", "open", ""],
  ]);
});

test("two unfinished attempts and a round on one day keep their order", () => {
  const map = buildMap(
    recorded([
      tram([
        unfinished("2026-04-14", { feedback: "Next time, start smaller." }),
        round("2026-04-14", 2, "Passed"),
      ]),
    ]),
  );
  const entry = mistake(map, "algorithm", "Longest Tram Ride");
  assert.deepEqual(
    entry.history.map(({ order, outcome }) => [order, outcome]),
    [
      [0, "right"],
      [1, "open"],
      [2, "open"],
      [3, "right"],
    ],
  );
  const [, ...attempts] = times(domainOf(map, "algorithm").groups[0])[0];
  assert.deepEqual(attempts, [
    0,
    "Longest Tram Ride 1",
    "Longest Tram Ride 2",
    "Longest Tram Ride 0",
  ]);
});

test("a new problem can have only an unfinished attempt", () => {
  const records = [
    item("lc-9012", "algorithm", "LC 9012 - Longest Tram Ride", [STOPPED_TRAM]),
    item("picnic", "system-design", "Picnic", [STOPPED_MUSEUM]),
  ];
  const map = buildMap(recorded(records));
  assert.deepEqual(overview(map, "algorithm"), [
    ["Longest Tram Ride", "open", "due"],
  ]);
  const [picnic] = domainOf(map, "full-designs").groups;
  assert.deepEqual(picnic.info, ["0 rounds", "3 points asked"]);
  assert.deepEqual(times(picnic), [
    ["not finished", 1, "Offline copies 1", "Data flow 1"],
  ]);
  assert.deepEqual(
    map.domains.flatMap((domain) => domain.issues),
    [],
  );
});

test("a full design has its deep dives, core blocks and noted steps as points", () => {
  const map = buildMap(recorded());
  const { label, groups, issues, notes, outcomes } = domainOf(
    map,
    "full-designs",
  );
  assert.equal(label, "Full designs");
  assert.deepEqual([issues, notes], [[], []]);
  assert.deepEqual(outcomes, ["open", "wrong", "partial"]);
  const [museumGuide] = groups;
  assert.deepEqual(museumGuide.info, ["2 rounds", "4 points asked"]);
  assert.deepEqual(
    museumGuide.points.map(({ name, results }) => [
      name,
      results.map(({ round, word, outcome }) => [round, word, outcome]),
    ]),
    [
      [
        "Many visitors",
        [
          [1, "mastered", "right"],
          [2, "mastered", "right"],
        ],
      ],
      ["Correct a recording", [[2, "partial", "partial"]]],
      ["Offline copies", [[2, "weak", "wrong"]]],
      ["API", [[2, "partial", "partial"]]],
    ],
  );
  assert.deepEqual(overview(map, "full-designs"), [
    ["Offline copies", "wrong", ""],
    ["Correct a recording", "partial", ""],
    ["API", "partial", ""],
  ]);
  const [copies] = mistake(map, "full-designs", "Offline copies").missed;
  assert.equal(
    copies.mistake.scene,
    "Design an audio guide for a museum without a signal.",
  );
  assert.equal(copies.mistake.key.text, "Load it while there is a signal.");
});

test("an unfinished design leaves what is not right still due", () => {
  const map = (later, extra) =>
    buildMap(recorded([museum([STOPPED_MUSEUM, ...(later ?? [])], extra)]));
  const stopped = map();
  assert.deepEqual(overview(stopped, "full-designs"), [
    ["Offline copies", "open", "due"],
    ["Data flow", "open", "due"],
    ["Correct a recording", "partial", ""],
    ["API", "partial", ""],
  ]);
  const [guide] = domainOf(stopped, "full-designs").groups;
  assert.deepEqual(guide.info, ["2 rounds", "5 points asked"]);
  assert.deepEqual(times(guide).at(-1), [
    "not finished",
    0,
    "Offline copies 2",
    "Data flow 1",
    "Correct a recording 0",
  ]);
  const next = (later, extra) =>
    overview(map(later, extra), "full-designs").map((entry) => entry.at(-1));
  assert.deepEqual(next([], { status: "archived" }), [
    "archived",
    "archived",
    "",
    "",
  ]);
  const wrong = { cores: "- weak `offline-copies`: Forgot them" };
  assert.deepEqual(next([round("2026-04-21", 3, "Passed", wrong)]), [
    "",
    "",
    "",
    "",
  ]);
});

test("a point in both sections of a design counts once, with the worse result", () => {
  const map = buildMap(
    recorded([
      item("museum", "system-design", "Museum", [
        round("2026-04-01", 1, "Passed", {
          dives: "- mastered `offline-copies`: Good",
          cores: "- partial `offline-copies`: Too late",
        }),
      ]),
    ]),
  );
  const [{ points }] = domainOf(map, "full-designs").groups;
  assert.deepEqual(
    points.map(({ results }) => results.map(({ outcome }) => outcome)),
    [["partial"]],
  );
});

test("designs without a result per point are counted, not shown", () => {
  const old = (id) =>
    item(id, "system-design", id, [round("2026-03-03", 1, "Passed")]);
  const read = (...records) => {
    const map = buildMap(recorded(records));
    const { groups, notes, empty } = domainOf(map, "full-designs");
    return [groups.length, groups.length ? notes : [empty, ...notes]];
  };
  assert.deepEqual(read(), [0, ["No results per point yet."]]);
  assert.deepEqual(read(old("picnic")), [
    0,
    ["No results per point yet. 1 earlier design was saved without them."],
  ]);
  assert.deepEqual(read(old("picnic"), old("market")), [
    0,
    ["No results per point yet. 2 earlier designs were saved without them."],
  ]);
  // A new design that was stopped before its first point is not an earlier one.
  const early = item("fair", "system-design", "Fair", [
    unfinished("2026-04-20", {
      criteria: "- Not met `all_steps_done`: Stopped at the API",
    }),
  ]);
  assert.deepEqual(read(early), [0, ["No results per point yet."]]);
  assert.deepEqual(read(early, museum()), [1, []]);
  assert.deepEqual(read(old("picnic"), museum()), [
    1,
    ["1 full design left out: no result per point is recorded"],
  ]);
});

test("Home counts an unfinished item by its other mistakes only", () => {
  assert.deepEqual(buildMap(recorded()).totals, {
    wrong: 1,
    partial: 3,
    hints: 1,
    again: 0,
  });
  const failed = tram([round("2026-04-15", 2, "Failed")]);
  assert.deepEqual(buildMap(recorded([tram()])).totals, {
    wrong: 0,
    partial: 0,
    hints: 0,
    again: 0,
  });
  assert.deepEqual(buildMap(recorded([failed])).totals, {
    wrong: 1,
    partial: 0,
    hints: 0,
    again: 1,
  });
});

test("learner text that looks like an unfinished attempt or a note stays text", () => {
  const copied = [
    "### 2026-04-01 · Not finished",
    "",
    "**Not finished** · stage and next review unchanged",
    "",
    "#### Core blocks",
    "- weak `cup-size`: nothing",
    "#### Mistakes",
    "##### `cup-size`",
    "- You: nothing",
  ].join("\n");
  const old = item("lc-9012", "algorithm", "LC 9012 - Longest Tram Ride", [
    round("2026-03-31", 1, "Passed", { feedback: copied }),
  ]);
  const map = buildMap(recorded([old]));
  assert.deepEqual(overview(map, "algorithm"), []);
  // Only as many are read as the properties name, from the newest.
  const mixed = tram([unfinished("2026-04-16")]);
  mixed.text = mixed.text.replace("**Passed**", `**Passed**\n\n${copied}\n`);
  const entry = mistake(
    buildMap(recorded([mixed])),
    "algorithm",
    "Longest Tram Ride",
  );
  assert.deepEqual(
    entry.missed.map(({ date }) => date),
    ["2026-04-16", "2026-04-14"],
  );
});

test("unfinished attempts and recorded notes that cannot be read are reported", () => {
  const lost = tram();
  lost.frontmatter.unfinished_ids.push("2");
  assert.deepEqual(reasons(domainOf(buildMap(recorded([lost])), "algorithm")), [
    "Its properties name 2 unfinished attempts, but 1 could be read.",
  ]);
  const { Gap, ...short } = lines("Keep it.");
  for (const note of [
    mistakeNote("last-gap", "", "", short),
    mistakeNote("last-gap", "wrong", "redo 2026-04-20", lines("Keep it.")),
  ])
    assert.match(
      reasons(
        domainOf(
          buildMap(
            recorded([
              lamps([round("2026-04-14", 2, "Passed", { mistakes: note })]),
            ]),
          ),
          "algorithm",
        ),
      ).join(),
      /2026-04-14 · Round 2 has a mistake note/,
    );
});

test("the headings of a design are read as the server writes them, in any case", () => {
  const written = museum();
  assert.match(written.text, /^#### Deep Dives$/m);
  assert.match(written.text, /^#### Core blocks$/m);
  const names = (text) =>
    domainOf(
      buildMap(recorded([{ ...written, text }])),
      "full-designs",
    ).groups[0].points.map(({ name }) => name);
  const expected = [
    "Many visitors",
    "Correct a recording",
    "Offline copies",
    "API",
  ];
  assert.deepEqual(names(written.text), expected);
  assert.deepEqual(
    names(
      written.text
        .replaceAll("#### Deep Dives", "#### Deep dives")
        .replaceAll("#### Core blocks", "#### Core Blocks"),
    ),
    expected,
  );
});

test("a design stopped before any point was missed has no point still due", () => {
  const early = unfinished("2026-04-20", {
    criteria: "- Not met `all_steps_done`: Stopped at the API",
  });
  const domain = domainOf(
    buildMap(recorded([museum([early])])),
    "full-designs",
  );
  const [guide] = domain.groups;
  assert.deepEqual(domain.issues, []);
  assert.ok(!guide.mistakes.some(({ due }) => due));
  assert.deepEqual(times(guide).at(-1), ["not finished", 0]);
});
