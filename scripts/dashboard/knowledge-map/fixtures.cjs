// Invented practice records for the Knowledge Map tests. Nothing here comes
// from a real vault.
const HEADINGS = {
  submission: "Submission",
  criteria: "Pass criteria",
  dives: "Deep dives",
  cores: "Core blocks",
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

/** One attempt that was not finished as the practice server writes it. */
const unfinished = (date, sections) =>
  entry(
    `${date} · Not finished`,
    "**Not finished** · stage and next review unchanged",
    sections,
  );

/**
 * A mistake note. In SD Blocks `next` is "redo 2026-03-05" or "first next
 * time"; the other kinds of practice leave it out, and a note about something
 * without a result has no `state` either.
 */
const mistakeNote = (id, state, next, lines = {}) =>
  [
    ["#####", [`\`${id}\``, state, next].filter(Boolean).join(" · ")].join(" "),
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

/** A review item. `entries` are its rounds, redos and attempts in time order. */
function item(id, domain, title, entries, extra = {}) {
  const ids = (heading) => {
    const { length } = entries.filter((text) => heading.test(text));
    return length ? Array.from({ length }, String) : undefined;
  };
  const redo_ids = ids(/^### .* · Redo /);
  const unfinished_ids = ids(/^### .* · Not finished\n/);
  return {
    path: `Learning/Practice/Review/Items/${id}.md`,
    name: id,
    frontmatter: {
      id,
      domain,
      title,
      review_count:
        entries.length -
        (redo_ids?.length ?? 0) -
        (unfinished_ids?.length ?? 0),
      ...(redo_ids && { redo_ids }),
      ...(unfinished_ids && { unfinished_ids }),
      ...extra,
    },
    text: [`# ${title}`, "", "## Attempts", "", ...entries].join("\n"),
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
/** The four lines of a note whose line to remember is `remember`. */
const lines = (remember) => ({
  You: `Did not think of this: ${remember}`,
  Right: `This is right: ${remember}`,
  Gap: `This was missing: ${remember}`,
  Remember: remember,
});
const ALONE = "- Met `no_substantive_help`: No help";
const HELPED = "- Recorded `no_substantive_help`: One hint";
/**
 * Problems whose mistakes are only recorded: solved with a hint and two notes,
 * not solved on the last attempt, and solved alone with a note.
 */
const workers = (later = [], extra = {}) =>
  item(
    "lc-9011",
    "algorithm",
    "LC 9011 - Earliest Free Worker",
    [
      round("2026-04-01", 1, "Passed"),
      round("2026-04-14", 2, "Passed", {
        criteria: `${HELPED}\n- Met \`tests_pass\`: 52 of 52 tests`,
        mistakes: [
          mistakeNote(
            "free-workers-first",
            "",
            "",
            lines("Update who is free before you choose."),
          ),
          mistakeNote(
            "search-again",
            "",
            "",
            lines("Use a heap for the smallest."),
          ),
        ].join("\n\n"),
      }),
      ...later,
    ],
    {
      prompt: "Give each job to a free worker. Jobs arrive in order.",
      ...extra,
    },
  );
const STOPPED_TRAM = unfinished("2026-04-14", {
  criteria: `${ALONE}\n- Not met \`tests_pass\`: Stopped after 30 minutes`,
  mistakes: mistakeNote("sum-again", "", "", lines("Keep the sum.")),
});
const tram = (later = [], extra = {}) =>
  item(
    "lc-9012",
    "algorithm",
    "LC 9012 - Longest Tram Ride",
    [round("2026-04-02", 1, "Passed"), STOPPED_TRAM, ...later],
    { status: "active", ...extra },
  );
const lamps = (later = []) =>
  item("lc-9013", "algorithm", "LC 9013 - Street Lamps", [
    round("2026-04-13", 1, "Passed", {
      criteria: ALONE,
      mistakes: mistakeNote(
        "last-gap",
        "",
        "",
        lines("Check what is left over when the loop ends."),
      ),
    }),
    ...later,
  ]);
/** A full design with an old round, a finished one and the given later ones. */
const museum = (later = [], extra = {}) =>
  item(
    "museum-audio-guide",
    "system-design",
    "Museum Audio Guide",
    [
      round("2026-04-10", 1, "Needs work", {
        "Deep Dives": "- mastered `many-visitors`: Served copies from a cache",
      }),
      round("2026-04-14", 2, "Passed", {
        criteria: `${HELPED}\n- Recorded \`core_blocks_partial\`: One is weak`,
        dives: [
          "- partial `correct-a-recording`: Replaced the file in place",
          "- mastered `many-visitors`: Served copies from a cache",
        ].join("\n"),
        cores: "- weak `offline-copies`: Streams every stop",
        mistakes: [
          mistakeNote(
            "correct-a-recording",
            "partly right",
            "",
            lines("Never change a stored file."),
          ),
          mistakeNote(
            "offline-copies",
            "wrong",
            "",
            lines("Load it while there is a signal."),
          ),
          mistakeNote("api", "", "", lines("Name who calls it.")),
        ].join("\n\n"),
        submission: "Canvas: [[museum.excalidraw]]",
      }),
      ...later,
    ],
    {
      status: "active",
      prompt: "Design an audio guide for a museum without a signal. Go.",
      ...extra,
    },
  );
const STOPPED_MUSEUM = unfinished("2026-04-20", {
  criteria: `${ALONE}\n- Not met \`all_steps_done\`: Stopped at the API`,
  dives: "- mastered `correct-a-recording`: Gave the new file a new name",
  cores: "- partial `offline-copies`: No way to see that a copy is old",
  mistakes: [
    mistakeNote(
      "offline-copies",
      "partly right",
      "",
      lines("A copy must know that it is old."),
    ),
    mistakeNote("data-flow", "", "", lines("Follow one request.")),
  ].join("\n\n"),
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
  "full-designs": {
    enabled: true,
    module: "system-design",
    source: "system-design",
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

/** The input for the problems and the design whose mistakes are recorded. */
const recorded = (records = [workers(), tram(), lamps(), museum()]) =>
  input({
    items: records,
    notes: [
      BLOCKS,
      pattern("Two Heaps", "Heaps", [9011]),
      pattern("Sliding Window", "Ranges", [9012]),
      pattern("Sweep from the Left", "Ranges", [9013]),
    ],
  });

/** A module's properties: every module is on, except the given ones. */
const modules =
  (off = [], domains = SWITCHES) =>
  (id) => ({ enabled: !off.includes(id), domains });

module.exports = {
  BLOCKS,
  NOTE,
  REVIEW,
  RIGHT_REDO,
  STOPPED_MUSEUM,
  STOPPED_TRAM,
  WRONG_REDO,
  SWITCHES,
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
};
