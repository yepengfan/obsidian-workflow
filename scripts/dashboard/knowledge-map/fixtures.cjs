// Invented practice records for the Knowledge Map tests. Nothing here comes
// from a real vault.
const HEADINGS = {
  submission: "Submission",
  criteria: "Pass criteria",
  points: "Points",
  redo: "Redo result",
  mistakes: "Mistakes",
  reflection: "My reflection",
  feedback: "Feedback",
};

/** One round as the practice server writes it. */
const round = (date, n, result, sections) =>
  entry(
    `${date} · Round ${n}`,
    `**${result}** · Next review 2026-12-31`,
    sections,
  );

/** One redo of a single point as the practice server writes it. */
const redo = (date, id, result, sections) =>
  entry(
    `${date} · Redo ${id}`,
    `**${result}** · 4 min · stage and next review unchanged`,
    sections,
  );

/** A mistake note. `next` is "redo 2026-03-05" or "first next time". */
const mistakeNote = (id, state, next, lines = {}) =>
  [
    `##### \`${id}\` · ${state} · ${next}`,
    "",
    ...Object.entries(lines).map(([name, text]) => `- ${name}: ${text}`),
  ].join("\n");

function entry(heading, result, sections = {}) {
  return [
    `### ${heading}`,
    "",
    result,
    "",
    ...Object.entries(sections).flatMap(([name, text]) => [
      `#### ${HEADINGS[name] ?? name}`,
      "",
      text,
      "",
    ]),
  ].join("\n");
}

/** A review item. `rounds` are its rounds and redos in time order. */
function item(id, domain, title, rounds, extra = {}) {
  const redos = rounds.filter((text) => /^### .* · Redo /.test(text)).length;
  return {
    path: `Learning/Practice/Review/Items/${id}.md`,
    name: id,
    frontmatter: {
      id,
      domain,
      title,
      review_count: rounds.length - redos,
      ...(redos && { redo_ids: Array.from({ length: redos }, String) }),
      ...extra,
    },
    text: [`# ${title}`, "", "## Attempts", "", ...rounds].join("\n"),
  };
}

const NOTE = {
  You: "The shop opens when I wake up.",
  Right: "The shop opens at nine and closes at five.",
  Gap: "Guests cannot know when that is.",
  Remember: "Put the hours on the door.",
};
/** The tea shop after the mistake notes came in, with the given later entries. */
const notedShop = (later = [], extra = {}) =>
  item(
    "sdb-tea-shop",
    "sd-blocks",
    "Tea Shop",
    [
      round("2026-03-01", 1, "Needs work", {
        points: "- weak `cup-size`: Took the biggest cup.",
        reflection: "small cups first",
      }),
      round("2026-03-02", 2, "Passed", {
        points: [
          "- weak `opening-hours`: 0 of 2 fixed checks met",
          "- partial `queue-order`: 1 of 2 fixed checks met",
        ].join("\n"),
        mistakes: [
          mistakeNote("opening-hours", "wrong", "redo 2026-03-05", NOTE),
          mistakeNote("queue-order", "partly right", "first next time"),
        ].join("\n\n"),
        submission:
          "Canvas: [[tea.excalidraw]]\n\nScenario\n\nYou run a tea shop. It is noon. Ten guests wait at the door.\n\nMy drawing\n\nA door.",
      }),
      ...later,
    ],
    {
      status: "active",
      next_review: "2099-01-01",
      open_points: [
        ...(later.includes(RIGHT_REDO)
          ? []
          : [
              {
                id: "opening-hours",
                state: "wrong",
                ...(later.includes(WRONG_REDO)
                  ? { date: "2026-03-05", due: "2026-03-08" }
                  : { date: "2026-03-02", due: "2026-03-05" }),
              },
            ]),
        { id: "queue-order", state: "partly right", date: "2026-03-02" },
      ],
      ...extra,
    },
  );
const WRONG_REDO = redo("2026-03-05", "opening-hours", "Wrong", {
  redo: "- weak `opening-hours`: 0 of 2 fixed checks met",
  mistakes: mistakeNote("opening-hours", "wrong", "redo 2026-03-08", {
    ...NOTE,
    Remember: "Say both hours.",
  }),
  submission: "Scenario: You open a second tea shop. It has no door yet.",
});
const RIGHT_REDO = redo("2026-03-08", "opening-hours", "Right", {
  redo: "- mastered `opening-hours`: 2 of 2 fixed checks met",
});
/** The redo setting of the practice-review module. */
const REVIEW = {
  enabled: true,
  redo: { after_days: 3, minutes: 5, domains: ["sd-blocks"] },
};

const blocks = (text) => ({
  path: "Learning/Practice/System-Design/Blocks.md",
  name: "Blocks",
  frontmatter: {},
  text,
});

const pattern = (name, category, problems, text = "") => ({
  path: `Learning/Practice/Algorithm/Patterns/${name}.md`,
  name,
  frontmatter: { title: name, category, problems },
  text,
});

const SWITCHES = {
  "system-design": {
    enabled: true,
    module: "system-design",
    source: "sd-blocks",
  },
  algorithm: { enabled: true, module: "algorithm", source: "algorithm" },
};

const BLOCKS = blocks(`# Blocks

## tea-shop

- opening-hours: Say when the shop opens
- queue-order: Serve FIFO and explain why
- cup-size: Pick a cup for each guest

## bakery

- oven-heat: Set the oven for bread
- flour-stock: Keep enough flour
- price-list: Show the price of a loaf

## garden

- watering: Water the plants
`);

const items = () => [
  item("sdb-tea-shop", "sd-blocks", "Tea Shop", [
    round("2026-03-01", 1, "Needs work", {
      submission: "Scenario: You run a tea shop. It is busy at noon.",
      points: [
        "- weak `opening-hours`: Said the shop never closes.",
        "- partial `queue-order`: Served the loudest guest first.",
      ].join("\n"),
      feedback:
        "Missed / to review next time:\n- Name the opening hours before anything else.\n- Serve guests in the order of the queue.",
    }),
    round("2026-03-04", 2, "Needs work", {
      submission: "Scenario: You run a tea shop by the sea.",
      points: [
        "- mastered `opening-hours`: Gave both times.",
        "- partial `queue-order`: Forgot the second queue.",
        "- mastered `cup-size`: Chose by guest.",
      ].join("\n"),
      reflection: "one queue for everybody",
    }),
  ]),
  item("sdb-bakery", "sd-blocks", "Bakery", [
    round("2026-03-02", 1, "Passed", {
      points:
        "- mastered `oven-heat`: Right heat.\n- mastered `price-list`: Clear.",
    }),
  ]),
  item("system-design-picnic", "system-design", "Design a picnic", [
    round("2026-03-03", 1, "Passed"),
  ]),
  item(
    "lc-9001",
    "algorithm",
    "LC 9001 - Count Apples",
    [
      round("2026-02-01", 1, "Failed", {
        feedback: "Counted the same apple twice. Next time, mark each apple.",
      }),
      round("2026-02-02", 2, "提示后完成", {
        reflection: "mark before moving",
      }),
      round("2026-02-05", 3, "独立完成"),
    ],
    { prompt: "Count the apples in a basket. Each apple counts once." },
  ),
  item("lc-9002", "algorithm", "LC 9002 - Stack Plates", [
    round("2026-02-03", 1, "independent"),
    round("2026-02-06", 2, "assisted", {
      feedback: "Needed a hint about the biggest plate going first.",
    }),
  ]),
  item("lc-9003", "algorithm", "LC 9003 - Fold Napkins", [
    round("2026-02-04", 1, "Passed"),
  ]),
];
/** The same records with these ones archived. */
const archive = (...names) =>
  items().map((record) =>
    names.includes(record.name)
      ? {
          ...record,
          frontmatter: { ...record.frontmatter, status: "archived" },
        }
      : record,
  );

const notes = () => [
  BLOCKS,
  pattern(
    "Basket Scan",
    "Counting",
    [9001, "LC9003"],
    "## Key Insight\n\nLook at each thing once. Then stop.\n",
  ),
  pattern("Marked Scan", "Counting", ["9001"]),
  pattern("Largest First", "Sorting", [9002]),
  pattern("Unused Idea", "Sorting", [9999]),
];

const input = (extra = {}) => ({
  items: items(),
  notes: notes(),
  switches: SWITCHES,
  isEnabled: () => true,
  ...extra,
});

/** The parts of Obsidian's app that the records are read through. */
function fakeApp(list = [...items(), ...notes()]) {
  const files = list.map((note) => ({
    ...note,
    basename: note.name,
    stat: { mtime: 1, size: note.text.length },
  }));
  const app = {
    reads: [],
    opened: [],
    files,
    vault: {
      getMarkdownFiles: () => files,
      getAbstractFileByPath: (path) => ({ path }),
      cachedRead: async (file) => {
        app.reads.push(file.path);
        return file.text;
      },
    },
    metadataCache: {
      getFileCache: ({ frontmatter }) => ({ frontmatter, headings: [] }),
    },
    workspace: {
      openLinkText: async (path) => app.opened.push(path),
      trigger() {},
    },
  };
  return app;
}

/** A module's properties: every module is on, except the given ones. */
const modules =
  (off = [], domains = SWITCHES) =>
  (id) => ({ enabled: !off.includes(id), domains });

module.exports = {
  BLOCKS,
  NOTE,
  REVIEW,
  RIGHT_REDO,
  WRONG_REDO,
  SWITCHES,
  archive,
  blocks,
  fakeApp,
  input,
  item,
  items,
  mistakeNote,
  modules,
  notedShop,
  notes,
  pattern,
  redo,
  round,
};
