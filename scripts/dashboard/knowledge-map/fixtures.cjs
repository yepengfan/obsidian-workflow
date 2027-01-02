// Invented practice records for the Knowledge Map tests. Nothing here comes
// from a real vault.
const HEADINGS = {
  submission: "Submission",
  criteria: "Pass criteria",
  points: "Points",
  reflection: "My reflection",
  feedback: "Feedback",
};

/** One round as the practice server writes it. */
function round(date, n, result, sections = {}) {
  return [
    `### ${date} · Round ${n}`,
    "",
    `**${result}** · Next review 2026-12-31`,
    "",
    ...Object.entries(sections).flatMap(([name, text]) => [
      `#### ${HEADINGS[name] ?? name}`,
      "",
      text,
      "",
    ]),
  ].join("\n");
}

function item(id, domain, title, rounds, extra = {}) {
  return {
    path: `Learning/Practice/Review/Items/${id}.md`,
    name: id,
    frontmatter: { id, domain, title, review_count: rounds.length, ...extra },
    text: [`# ${title}`, "", "## Attempts", "", ...rounds].join("\n"),
  };
}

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
  SWITCHES,
  blocks,
  fakeApp,
  input,
  item,
  items,
  modules,
  notes,
  pattern,
  round,
};
