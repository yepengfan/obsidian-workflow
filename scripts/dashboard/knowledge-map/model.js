// Knowledge Map data: reads practice records into one shape for every domain.
// The Home card and the page both load this file through dv.view, which runs it
// synchronously, and then call input.knowledge.load().
//
// domain -> groups -> points -> results. A result is one recorded answer:
//   { date, round, outcome, word, subject, record, mistake }
// A redo of a single wrong point and an unfinished attempt are results too; they
// have redo: true or unfinished: true instead of a round number. `settled` means
// that nothing asks this mistake again, and `alone` that the problem was still
// solved without help. `order` is the place of the entry in its record.
// `subject` is what was answered: the point itself, or the algorithm problem
// that practises the point. Mistakes, "coming up again" and totals follow the
// subject, so a problem that belongs to several points is counted once.

// The caller loads practice-review/redo.js first and passes input.redo.
const { dateKey, openRedos, redoEntry, redoSetting } =
  typeof dv === "undefined"
    ? require("../practice-review/redo.js")
    : input.redo;

const ITEMS = "Learning/Practice/Review/Items/";
const MODULE = "knowledge-map";

// Worst first. `right` is the only outcome that is not a mistake, and `open` is
// an attempt that was not finished.
const OUTCOMES = ["open", "wrong", "partial", "hints", "right"];
const isMistake = (result) => result.outcome !== "right";
const severity = (outcome) => OUTCOMES.length - OUTCOMES.indexOf(outcome);
const worst = (results) =>
  results.reduce(
    (found, { outcome }) =>
      severity(outcome) > severity(found) ? outcome : found,
    "right",
  );

// ── Record text ──

// A round, a redo or an unfinished attempt is a dated heading followed by its
// bold result line. Other lines that look like a heading are learner text. The
// MCP server reads them the same way.
const ROUND =
  /^### ((\d{4}-\d{2}-\d{2}) · (?:Round (\d+)|第 (\d+) 轮))[ \t]*\r?\n\s*\*\*([^*\n]+)\*\* · /gmu;
const REDO =
  /^### ((\d{4}-\d{2}-\d{2}) · Redo ([a-z0-9-]+))[ \t]*\r?\n\s*\*\*(?:Right|Partly right|Wrong)\*\* · \d+ min · /gmu;
const UNFINISHED =
  /^### ((\d{4}-\d{2}-\d{2}) · Not finished)[ \t]*\r?\n\s*\*\*(Not finished)\*\* · /gmu;
const SECTIONS = {
  criteria: ["Pass criteria"],
  // The server writes the first form of each.
  dives: ["Deep Dives", "Deep dives"],
  cores: ["Core blocks", "Core Blocks"],
  points: ["Points"],
  redo: ["Redo result"],
  mistakes: ["Mistakes"],
  reflection: ["My reflection", "本人心得"],
  submission: ["Submission", "本次作答"],
  feedback: ["Feedback", "练习反馈"],
};
const SECTION_HEADING = new RegExp(
  `^#### (${Object.values(SECTIONS).flat().join("|")})[ \\t]*$`,
  "gmu",
);

// Sections with the learner's or the coach's free text. They come last.
const FREE_TEXT = ["reflection", "submission", "feedback"].flatMap(
  (name) => SECTIONS[name],
);
// Newer sections, so an older text may contain such a line by chance.
const BEFORE_FREE_TEXT = ["dives", "cores", "redo", "mistakes"].flatMap(
  (name) => SECTIONS[name],
);

/**
 * Every round, redo and unfinished attempt in the order of the record. `redo`
 * is the redone point. `redos` and `unfinished` are how many of each the
 * properties name, and only the last ones are read: once an item can have them,
 * the server escapes learner text that looks like one, so an older one is text.
 */
function parseEntries(text, { redos, unfinished }) {
  const last = (pattern, n) => (n ? [...text.matchAll(pattern)].slice(-n) : []);
  const found = [
    ...[...text.matchAll(ROUND)].map((match) => [
      match,
      { round: Number(match[3] ?? match[4]), word: match[5].trim() },
    ]),
    ...last(REDO, redos).map((match) => [match, { redo: match[3] }]),
    ...last(UNFINISHED, unfinished).map((match) => [
      match,
      { unfinished: true, word: match[3] },
    ]),
  ].sort(([a], [b]) => a.index - b.index);
  return found.map(([match, entry], order) => ({
    heading: match[1],
    date: match[2],
    ...entry,
    order,
    last: order === found.length - 1,
    text: text.slice(match.index, found[order + 1]?.[0].index ?? text.length),
  }));
}

/** The text below one of the entry's own headings, or null when it has none. */
function section(round, name) {
  const all = [...round.text.matchAll(SECTION_HEADING)];
  const free = all.findIndex((h) => FREE_TEXT.includes(h[1]));
  const headings = all.filter(
    (h, index) => free < 0 || index < free || !BEFORE_FREE_TEXT.includes(h[1]),
  );
  const index = headings.findIndex((h) => SECTIONS[name].includes(h[1]));
  if (index < 0) return null;
  const start = headings[index].index + headings[index][0].length;
  return round.text.slice(start, headings[index + 1]?.index).trim();
}

/** Markdown as plain text. The words stay exactly as recorded. */
function plain(text) {
  return String(text ?? "")
    .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^(?:#+|\\###) /gm, "")
    .replace(/^> ?/gm, "")
    .replace(/\*\*|`/g, "")
    .replace(/\u2014/g, "-")
    .replace(/\\([_*])/g, "$1")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

const SENTENCE_END = /(?<=[.。!?])\s+(?=[A-Z\u4e00-\u9fff"(-])|\n/u;
const MIN_SENTENCE = 12;
function sentences(text) {
  return text
    .split(SENTENCE_END)
    .map((part) => part.replace(/^[ -]+|[ -]+$/g, ""))
    .filter((part) => part.length > MIN_SENTENCE);
}

const COMMON_WORDS = new Set(
  "the and for with from your you when next time use that this not each its one first only".split(
    " ",
  ),
);
/** Word stems, to compare which text talks about the same thing. */
function stems(text) {
  return new Set(
    (text.toLowerCase().match(/[a-z0-9]{2,}/g) ?? [])
      .filter((word) => /[a-z]/.test(word) && !COMMON_WORDS.has(word))
      .map((word) => word.slice(0, 6)),
  );
}
const shared = (a, b) => [...a].filter((word) => b.has(word)).length;
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** The candidate that shares most with the context; the first one wins a tie. */
function closest(candidates, context) {
  const wanted = stems(context);
  let best = null;
  for (const candidate of candidates) {
    const score = shared(stems(candidate.about), wanted);
    if (!best || score > best.score) best = { ...candidate, score };
  }
  return best;
}

// ── What to remember from a mistake ──

const NEXT_TIME_LIST = /^\W*Missed \/ to review next time\W*/i;
const BEST_SOLUTION = /^\W*best solution/im;
const SIDE_NOTE = /^(?:extra\b|advice\b|not graded\b)/i;
// Notes about the session itself, which say nothing about the mistake.
const SESSION_NOTE =
  /\bminutes\b|learner-reported|^Pattern\b|Daily log|^Assisted\b|\bO\(|reflection|skipped/i;
const LIST_ITEM = /\n(?=\s*(?:-|\d+[.)])\s)/;

/** The round's feedback without the model answer, and whether it is a next-time list. */
function readFeedback(round) {
  const raw = (section(round, "feedback") ?? "").split(BEST_SOLUTION)[0];
  return {
    isList: NEXT_TIME_LIST.test(raw),
    text: plain(raw.replace(NEXT_TIME_LIST, "")),
  };
}

function readReflection(round) {
  const text = plain(section(round, "reflection"));
  return /explicitly skipped/i.test(text) ? "" : text;
}

/** A numbered reflection as its separate remarks, otherwise one remark. */
function remarks(reflection) {
  const lines = reflection.split("\n").filter((line) => line.trim());
  if (lines.length < 2 || !/^\s*\d+\s*[-.)]/.test(lines[0]))
    return reflection ? [reflection] : [];
  return lines.map((line) => line.replace(/^\s*\d+\s*[-.)]\s*/, "").trim());
}

/**
 * Gives each remark of a reflection to the missed point it is about: the first
 * word that belongs to only one of the points decides. A remark without such a
 * word stays with every missed point.
 */
function shareReflection(reflection, contexts) {
  const words = contexts.map(stems);
  const owner = (remark) => {
    for (const word of stems(remark)) {
      const points = words.filter((set) => set.has(word));
      if (points.length === 1) return words.indexOf(points[0]);
    }
    return null;
  };
  const parts = remarks(reflection).map((text) => ({
    text,
    owner: contexts.length > 1 ? owner(text) : null,
  }));
  return contexts.map((_, index) =>
    parts
      .filter((part) => part.owner === null || part.owner === index)
      .map((part) => part.text),
  );
}

/**
 * The line to remember, always quoted from the record: the reflection, else the
 * "next time" advice that fits, else the first useful sentence of the evidence.
 * Returns null when the record has none of these.
 */
function keyLine({ reflections, feedback, evidence, context, alone }) {
  if (reflections.length) {
    const text =
      reflections.length === 1
        ? reflections[0]
        : closest(
            reflections.map((text) => ({ text, about: text })),
            context,
          ).text;
    return { text, from: "reflection" };
  }
  const items = feedback.text.split(LIST_ITEM);
  const advice = items.flatMap((item) =>
    sentences(item)
      .filter((sentence) => /next time/i.test(sentence))
      .map((sentence) => ({
        about: item,
        text: sentence.replace(/^.*?next time[,:]? *(?:also )?/i, ""),
      })),
  );
  if (!advice.length && feedback.isList)
    for (const item of items) {
      const lines = sentences(item.replace(/^\s*(?:-|\d+[.)])\s*/, ""));
      const end = lines.findIndex((line) => SIDE_NOTE.test(line));
      const text = lines
        .slice(0, end < 0 ? undefined : end)
        .join(" ")
        .replace(/^Missed \(graded\): */i, "");
      if (text) advice.push({ about: text, text });
    }
  const fitting = closest(advice, context);
  if (fitting && (alone || fitting.score > 0))
    return { text: capitalize(fitting.text), from: "feedback" };
  const useful = sentences(evidence).find((line) => !SESSION_NOTE.test(line));
  return useful ? { text: capitalize(useful), from: "evidence" } : null;
}

const SCENE_LENGTH = 150;
const shorten = (text) =>
  text.length <= SCENE_LENGTH
    ? text
    : text.slice(0, SCENE_LENGTH).replace(/\W*\s\S*$/, "") + "…";

/** The first sentence of the task, as a reminder of the situation. */
function scene(text) {
  const task = plain(text).replace(
    /^(?:Primer drawing check\. )?Scenario: /,
    "",
  );
  if (!task || task.startsWith("Primer")) return null;
  return shorten(sentences(task)[0] ?? task);
}

const PARAGRAPH_LENGTH = 200;
/** The scenario's first paragraph in whole sentences, for a mistake with a note. */
function sceneParagraph(text) {
  const task = (text ?? "")
    .trim()
    .replace(/^Canvas:.*(?:\r?\n\s*)*/i, "")
    .replace(/^(?:#+ |\*\*)?Scenario:?(?:\*\*)?:?\s+/i, "");
  const [paragraph] = task.split(/\r?\n[ \t]*\r?\n/);
  const [first, ...rest] = plain(paragraph)
    .replace(/\n/g, " ")
    .split(SENTENCE_END);
  if (!first) return null;
  let shown = shorten(first);
  for (const sentence of rest) {
    if (shown.length + sentence.length >= PARAGRAPH_LENGTH) break;
    shown += ` ${sentence}`;
  }
  return shown;
}

// ── Mistake notes ──

// SD Blocks say when a missed point is asked again. The other kinds of practice
// ask no single mistake again, and their headings always have a written note.
const ASKED_AGAIN =
  /^##### `([a-z0-9-]+)` · (?:wrong|partly right) · (?:redo \d{4}-\d{2}-\d{2}|first next time)\s*$/;
const RECORDED_ONLY = /^##### `([a-z0-9-]+)`(?: · (?:wrong|partly right))?\s*$/;
const NOTE_LINE = /^- (You|Right|Gap|Remember): (.*\S)\s*$/;
const NOTE_LINES = ["you", "right", "gap", "remember"];

/**
 * The mistake notes of one entry by id: what was answered, what is right, the
 * gap and the line to remember. `pattern` is the form of their headings. A
 * point of an SD Block without a written note has only its heading. Entries
 * from before the notes have none.
 */
function readNotes(record, entry, pattern) {
  const notes = new Map();
  let note = null;
  let readable = true;
  for (const line of (section(entry, "mistakes") ?? "").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const heading = line.match(pattern);
    const text = line.match(NOTE_LINE);
    if (heading && !notes.has(heading[1])) {
      note = {};
      notes.set(heading[1], note);
    } else if (text && note) note[text[1].toLowerCase()] = plain(text[2]);
    else {
      readable = false;
      if (line.startsWith("#")) note = null;
    }
  }
  if (
    pattern === RECORDED_ONLY &&
    [...notes.values()].some((note) => NOTE_LINES.some((line) => !note[line]))
  )
    readable = false;
  if (!readable)
    record.report(`${entry.heading} has a mistake note that cannot be read.`);
  return notes;
}

// ── Records ──

// On the same day the order in the record decides.
const byTime = (a, b) =>
  a.date.localeCompare(b.date) || (a.order ?? 0) - (b.order ?? 0);

/** One review item with its history and everything about it that cannot be trusted. */
function readRecord({ path, name, frontmatter, text }) {
  const named = {
    redos: [frontmatter?.redo_ids ?? []].flat().length,
    unfinished: [frontmatter?.unfinished_ids ?? []].flat().length,
  };
  const entries = parseEntries(text, named);
  const rounds = entries.filter((entry) => !entry.redo && !entry.unfinished);
  const issues = [];
  const report = (reason) => issues.push({ path, name, reason });
  if (!frontmatter)
    return { path, name, domain: null, entries, rounds: [], issues, report };
  const expected = frontmatter.review_count;
  if (!Number.isInteger(expected) || expected < 0)
    report("The number of rounds is missing from its properties.");
  else if (expected !== rounds.length)
    report(
      `Its properties say ${expected} ${expected === 1 ? "round" : "rounds"}, but ${rounds.length} could be read.`,
    );
  const redone = entries.filter((entry) => entry.redo).length;
  if (redone !== named.redos)
    report(
      `Its properties name ${count(named.redos, "redo")}, but ${redone} could be read.`,
    );
  const unfinished = entries.filter((entry) => entry.unfinished).length;
  if (unfinished !== named.unfinished)
    report(
      `Its properties name ${count(named.unfinished, "unfinished attempt")}, but ${unfinished} could be read.`,
    );
  const openPoints = frontmatter.open_points ?? [];
  const redos = openRedos(openPoints);
  if (!redos) report("Its open points cannot be read.");
  if (rounds.some((round, index) => round.round !== index + 1))
    report("Its rounds are not numbered in order.");
  return {
    path,
    name,
    id: String(frontmatter.id ?? name),
    title: String(frontmatter.title ?? name),
    prompt: String(frontmatter.prompt ?? ""),
    domain: frontmatter.domain ?? null,
    active: frontmatter.status === "active",
    archived: frontmatter.status === "archived",
    nextReview: dateKey(frontmatter.next_review),
    // The missed points that the server will ask again, by point.
    open: new Map(
      redos && Array.from(openPoints, (point) => [point?.id, point]),
    ),
    openRedos: redos ?? [],
    entries,
    rounds,
    issues,
    report,
  };
}

/** What a result and a line of the timeline say about their entry. */
const entryOf = (record, { date, order, heading, ...entry }) => ({
  date,
  ...(entry.redo
    ? { redo: true }
    : entry.unfinished
      ? { unfinished: true }
      : { round: entry.round }),
  order,
  record: `${record.path}#${heading}`,
});

/** One recorded answer. */
const resultOf = (record, entry, { word, outcome, subject }) => ({
  ...entryOf(record, entry),
  word,
  outcome,
  subject,
  // An unfinished attempt leaves its item due until the next entry.
  ...(entry.unfinished && !entry.last && { settled: true }),
});

// ── Practice with a result per point ──

const BLOCKS = "Learning/Practice/System-Design/Blocks.md";
const POINT_OUTCOMES = { mastered: "right", partial: "partial", weak: "wrong" };

function parseBlocks(text) {
  const blocks = new Map();
  let block = null;
  for (const line of text.split(/\r?\n/)) {
    const heading = line.match(/^## (.+?)\s*$/);
    if (heading) {
      block = { id: heading[1], points: new Map() };
      blocks.set(block.id, block);
      continue;
    }
    if (!block) continue;
    const point = line.match(/^- ([a-z0-9-]+): (.*\S)/);
    if (point) block.points.set(point[1], point[2]);
  }
  for (const [id, { points }] of blocks) if (!points.size) blocks.delete(id);
  return blocks;
}

/** A point id as a name. Acronyms keep the spelling of the block map. */
function pointName(id, meaning) {
  const spelled = new Map(
    (meaning.match(/[A-Za-z0-9]+/g) ?? [])
      .filter((word) => /[A-Z].*[A-Z]/.test(word))
      .map((word) => [word.toLowerCase(), word]),
  );
  return capitalize(
    id
      .split("-")
      .map((word) => spelled.get(word) ?? word)
      .join(" "),
  );
}

/** The result lines of one section by id; `accepts` can refuse an id. */
function readResults(record, entry, text, accepts = () => true) {
  const found = new Map();
  for (const line of text.split(/\r?\n/).filter((line) => line.trim())) {
    const match = line.match(/^- (\S+) `([a-z0-9-]+)`:\s*(.*)$/);
    const outcome = match && POINT_OUTCOMES[match[1]];
    if (!outcome || found.has(match[2]) || !accepts(match[2]))
      record.report(`${entry.heading} has a point that cannot be read.`);
    else
      found.set(match[2], {
        id: match[2],
        word: match[1],
        outcome,
        evidence: plain(match[3]),
      });
  }
  if (!found.size) record.report(`${entry.heading} has no readable points.`);
  return found;
}

/**
 * The points of one record with their results. `answersOf(entry, notes)` gives
 * the answers of an entry, `describe(id)` names a point, and `sceneOf(entry,
 * note)` reminds of the situation. With `settled`, no mistake is asked again.
 */
function readPoints(
  record,
  { pattern, answersOf, describe, sceneOf, settled = false },
) {
  const points = new Map();
  for (const entry of record.entries) {
    const notes = readNotes(record, entry, pattern);
    const contexts = new Map();
    for (const { id, word, outcome, evidence } of answersOf(entry, notes)) {
      if (!points.has(id))
        points.set(id, {
          id: `${record.path}#${id}`,
          ...describe(id),
          results: [],
        });
      const point = points.get(id);
      const result = resultOf(record, entry, {
        word,
        outcome,
        subject: {
          id: point.id,
          name: point.name,
          label: "",
          archived: record.archived,
        },
      });
      if (settled && !entry.unfinished) result.settled = true;
      point.results.push(result);
      if (isMistake(result))
        contexts.set(result, {
          note: notes.get(id),
          evidence,
          text: `${point.name} ${point.meaning} ${evidence}`,
        });
    }
    const missed = [...contexts];
    if (!missed.length) continue;
    const feedback = readFeedback(entry);
    const reflections = shareReflection(
      readReflection(entry),
      missed.map(([, context]) => context.text),
    );
    missed.forEach(([result, { note, evidence, text }], index) => {
      result.mistake = {
        scene: sceneOf(entry, note),
        did: note?.you ?? (evidence || null),
        key: note?.remember
          ? { text: note.remember, from: "note" }
          : keyLine({
              reflections: reflections[index],
              feedback,
              evidence,
              context: text,
              alone: missed.length === 1,
            }),
        ...(note && { notes: [note] }),
      };
    });
  }
  return points;
}

// ── System Design: SD Blocks and their points ──

/** The point lines of one round, or the single one of a redo. */
function blockAnswers(record, entry) {
  const name = entry.redo ? "redo" : "points";
  const text = section(entry, name);
  if (text === null) {
    record.report(`${entry.heading} has no ${SECTIONS[name][0]} section.`);
    return [];
  }
  const accepts = (id) => !entry.redo || entry.redo === id;
  return [...readResults(record, entry, text, accepts).values()];
}

/**
 * Says when the open mistakes of a block are asked again: `state.redo` is the
 * date of a point's own redo, or null when the next normal round asks it first.
 * Only mistakes with a note have a state, and only while the block is practised
 * and the server still lists the point as open.
 */
function addStates(record, points, { redoing, today }) {
  if (!redoing || !record.active) return;
  const merged = redoEntry({
    redos: record.openRedos,
    nextReview: record.nextReview,
    today,
    minutes: redoing.minutes,
  })?.merged;
  for (const [id, point] of points) {
    const { mistake } = point.results.at(-1);
    const open = record.open.get(id);
    if (mistake?.notes && open)
      mistake.state = { redo: merged ? null : dateKey(open.due) };
  }
}

function readSystemDesign({ records, notes, redoing, today }) {
  const map = notes.find((note) => note.path === BLOCKS);
  const blocks = parseBlocks(map?.text ?? "");
  const issues = [];
  if (!blocks.size)
    issues.push({
      path: BLOCKS,
      name: "Blocks",
      reason: "The block map is missing or cannot be read.",
    });
  const groups = [];
  for (const record of records.filter((r) => r.entries.length)) {
    const block = blocks.get(record.id.replace(/^sdb-/, ""));
    if (!block && blocks.size)
      record.report("Its block is not in the block map.");
    const points = readPoints(record, {
      pattern: ASKED_AGAIN,
      answersOf: (entry) => blockAnswers(record, entry),
      describe: (id) => {
        const meaning = block?.points.get(id) ?? "";
        return { name: pointName(id, meaning), meaning };
      },
      sceneOf: (entry, note) => {
        const submission = section(entry, "submission");
        return note ? sceneParagraph(submission) : scene(submission);
      },
    });
    const unknown = block
      ? [...points.keys()].filter((id) => !block.points.has(id))
      : [];
    addStates(record, points, { redoing, today });
    for (const id of unknown)
      record.report(`The point ${id} is not in the block map.`);
    groups.push({
      id: record.id,
      title: record.title,
      entries: record.entries.map((entry) => entryOf(record, entry)),
      record: record.path,
      info: [
        count(record.rounds.length, "round"),
        block
          ? `${points.size - unknown.length} of ${block.points.size} points asked`
          : `${count(points.size, "point")} asked`,
      ],
      unasked: block
        ? [...block.points.keys()].filter((id) => !points.has(id)).length
        : 0,
      points: [...points.values()],
    });
  }
  const studied = new Set(groups.map((group) => group.id));
  const waiting = [...blocks.keys()].filter((id) => !studied.has(`sdb-${id}`));
  return {
    groups,
    issues,
    notes: waiting.length
      ? [`${count(waiting.length, "block")} not studied yet`]
      : [],
  };
}

// ── Full designs: one problem and what its rounds examined ──

/**
 * The deep dives and core blocks that one entry examined. A note about
 * something else, such as a step, is a point of its own. What is not right in
 * an unfinished attempt is not finished either.
 */
function designAnswers(record, entry, notes) {
  const answers = new Map();
  for (const name of ["dives", "cores"]) {
    const text = section(entry, name);
    if (text === null) continue;
    for (const [id, answer] of readResults(record, entry, text)) {
      const other = answers.get(id);
      if (!other || severity(answer.outcome) > severity(other.outcome))
        answers.set(id, answer);
    }
  }
  for (const id of notes.keys())
    if (!answers.has(id))
      answers.set(id, {
        id,
        word: "partial",
        outcome: "partial",
        evidence: "",
      });
  return [...answers.values()].map((answer) =>
    entry.unfinished && isMistake(answer)
      ? { ...answer, outcome: "open" }
      : answer,
  );
}

function readDesigns({ records }) {
  const groups = [];
  // Designs from before the results per point are only counted. A new one that
  // was stopped before its first point has nothing to show or count yet.
  let unread = 0;
  for (const record of records) {
    const points = readPoints(record, {
      pattern: RECORDED_ONLY,
      answersOf: (entry, notes) => designAnswers(record, entry, notes),
      describe: (id) => ({ name: pointName(id, "API"), meaning: "" }),
      sceneOf: () => scene(record.prompt),
      settled: true,
    });
    if (!points.size) {
      if (record.rounds.length) unread++;
      continue;
    }
    groups.push({
      id: record.id,
      title: record.title,
      entries: record.entries.map((entry) => entryOf(record, entry)),
      record: record.path,
      info: [
        count(record.rounds.length, "round"),
        `${count(points.size, "point")} asked`,
      ],
      unasked: 0,
      points: [...points.values()],
    });
  }
  const earlier =
    unread === 1 ? "1 earlier design was" : `${unread} earlier designs were`;
  return {
    groups,
    issues: [],
    empty: `No results per point yet.${unread ? ` ${earlier} saved without them.` : ""}`,
    notes:
      groups.length && unread
        ? [
            `${count(unread, "full design")} left out: no result per point is recorded`,
          ]
        : [],
  };
}

// ── Algorithm: pattern categories and their patterns ──

const PATTERNS = "Learning/Practice/Algorithm/Patterns/";
const ROUND_OUTCOMES = {
  Passed: "right",
  independent: "right",
  独立完成: "right",
  assisted: "hints",
  提示后完成: "hints",
  Failed: "wrong",
};
const UNMATCHED = "No matching pattern";
const HELPED = /^- Recorded `no_substantive_help`:/m;

/**
 * How a problem went in one entry, or undefined when the record does not say.
 * Help and mistakes on the way no longer fail a round; they are only recorded.
 */
function problemOutcome(entry, notes) {
  if (entry.unfinished) return "open";
  if (entry.word === "Passed") {
    if (HELPED.test(section(entry, "criteria") ?? "")) return "hints";
    if (notes.length) return "partial";
  }
  return ROUND_OUTCOMES[entry.word];
}

/** A problem's results, which are the same in every pattern it belongs to. */
function readProblem(record) {
  const title = record.title.match(/^(LC \d+) - (.+)$/);
  const subject = {
    id: record.path,
    name: title?.[2] ?? record.title,
    label: title?.[1] ?? "",
    archived: record.archived,
  };
  const results = [];
  for (const entry of record.entries.filter((entry) => !entry.redo)) {
    const notes = [...readNotes(record, entry, RECORDED_ONLY).values()];
    const outcome = problemOutcome(entry, notes);
    if (!outcome) {
      record.report(
        `${entry.heading} has the result "${entry.word}", which does not say how it was solved.`,
      );
      continue;
    }
    const result = resultOf(record, entry, {
      word: entry.word,
      outcome,
      subject,
    });
    // A solved problem is not asked again because of a mistake on the way.
    if (isMistake(result) && entry.word === "Passed") result.settled = true;
    if (outcome === "partial") result.alone = true;
    if (isMistake(result)) {
      const feedback = readFeedback(entry);
      const [first] = notes;
      result.mistake = {
        scene: scene(record.prompt),
        did: first?.you ?? (feedback.text || null),
        key: first?.remember
          ? { text: first.remember, from: "note" }
          : keyLine({
              reflections: remarks(readReflection(entry)),
              feedback,
              evidence: feedback.text,
              context: `${subject.name} ${feedback.text}`,
              alone: true,
            }),
        ...(first && { notes }),
      };
    }
    results.push(result);
  }
  return { key: record.id.replace(/^lc-/, ""), subject, results };
}

const INSIGHT_LENGTH = 230;
/** The first paragraph of a pattern's key insight, cut after a whole sentence. */
function insight(text) {
  const match = text.match(/^#+ .*Key Insight.*\n+(?!#|<!--)(.+)/m);
  const line = plain(match?.[1]);
  return line.length < INSIGHT_LENGTH
    ? line
    : (line.match(/^.{40,230}?(?:\.(?=\s|$)|。)/u)?.[0] ?? line);
}

function readAlgorithm({ records, notes }) {
  const problems = new Map();
  for (const record of records.filter((r) => r.entries.length)) {
    const problem = readProblem(record);
    if (problem.results.length) problems.set(problem.key, problem);
  }
  const categories = new Map();
  const add = (category, point) => {
    if (!categories.has(category)) categories.set(category, []);
    categories.get(category).push(point);
  };
  const placed = new Set();
  const issues = [];
  let unused = 0;
  for (const note of notes) {
    const listed = [note.frontmatter?.problems ?? []].flat();
    // `problems` holds LeetCode numbers, sometimes written as LC123.
    const keys = new Set(
      listed.flatMap((entry) => {
        const id = String(entry).trim();
        return [id, id.replace(/^lc[ -]?/i, "")].filter((key) =>
          problems.has(key),
        );
      }),
    );
    if (!note.frontmatter)
      issues.push({
        path: note.path,
        name: note.name,
        reason: "The properties of this pattern cannot be read.",
      });
    if (!keys.size) {
      unused++;
      continue;
    }
    const category = String(note.frontmatter.category ?? "").trim();
    if (!category)
      issues.push({
        path: note.path,
        name: note.name,
        reason: "This pattern has no category.",
      });
    for (const key of keys) placed.add(key);
    add(category || "No category", {
      id: note.path,
      name: String(note.frontmatter.title ?? note.name),
      meaning: insight(note.text),
      results: [...keys]
        .flatMap((key) => problems.get(key).results)
        .sort(byTime),
    });
  }
  for (const [key, { subject, results }] of problems) {
    if (placed.has(key)) continue;
    issues.push({
      path: subject.id,
      name: subject.name,
      reason: "No pattern note lists this problem.",
    });
    add(UNMATCHED, {
      id: subject.id,
      name: [subject.label, subject.name].filter(Boolean).join(" · "),
      meaning: "",
      results,
    });
  }
  const groups = [...categories].map(([title, points]) => {
    const solved = new Set(
      points.flatMap((point) => point.results.map((r) => r.subject.id)),
    );
    points.sort(
      (a, b) =>
        b.results.length - a.results.length || a.name.localeCompare(b.name),
    );
    return {
      id: title,
      title,
      entries: null,
      record: null,
      info: [count(solved.size, "problem"), count(points.length, "pattern")],
      unasked: 0,
      points,
    };
  });
  return {
    groups,
    issues,
    notes: unused
      ? [`${count(unused, "pattern")} without a recorded round`]
      : [],
  };
}

// ── Domains ──

// To add a kind of practice, add its adapter here and its switch to the
// module's `domains`. `notes` are the files it needs besides the review items,
// and `mistakes` the outcomes that are listed even when there are none.
const ADAPTERS = {
  "sd-blocks": {
    label: "System Design",
    mistakes: ["wrong", "partial"],
    words: {
      point: "point",
      points: "Points",
      right: "right",
      always: "right",
    },
    notes: [BLOCKS],
    read: readSystemDesign,
  },
  "system-design": {
    label: "Full designs",
    mistakes: ["open", "wrong", "partial"],
    words: {
      point: "point",
      points: "Points",
      right: "right",
      always: "right",
    },
    notes: [],
    read: readDesigns,
  },
  algorithm: {
    label: "Algorithm",
    mistakes: ["wrong", "hints"],
    words: {
      point: "pattern",
      points: "Patterns",
      right: "alone",
      always: "solved alone",
    },
    notes: [PATTERNS],
    read: readAlgorithm,
  },
};

function count(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** The mistakes of a list of results, one entry per subject. */
function mistakesOf(points) {
  const entries = new Map();
  for (const point of points)
    for (const result of point.results) {
      const { id } = result.subject;
      if (!entries.has(id))
        entries.set(id, { subject: result.subject, points: [], results: [] });
      const entry = entries.get(id);
      if (!entry.points.includes(point)) entry.points.push(point);
      if (!entry.results.includes(result)) entry.results.push(result);
    }
  return [...entries.values()]
    .map(({ subject, points, results }) => {
      const sorted = [...results].sort(byTime);
      const missed = sorted.filter(isMistake).reverse();
      const last = sorted.at(-1);
      const open = isMistake(last) && !last.settled;
      // Nothing asks an archived item again.
      const asked = open && !subject.archived;
      const again = asked && last.outcome !== "open";
      return {
        subject,
        points,
        history: sorted,
        missed,
        outcome: worst(missed),
        again,
        // An unfinished attempt: the whole item is still due.
        due: asked && !again,
        archived: open && !asked,
        // When it is asked again, if the record says so.
        state: (again && missed[0].mistake.state) || null,
      };
    })
    .filter((entry) => entry.missed.length)
    .sort(
      (a, b) =>
        (b.again || b.due) - (a.again || a.due) ||
        severity(b.outcome) - severity(a.outcome) ||
        b.missed.length - a.missed.length,
    );
}

/**
 * What happened in a group, oldest first: every mistake, and the first right
 * answer after one, with that mistake as `after`. A group with entries of its own shows each of them, and
 * only counts the other right points; otherwise there is one entry per eventful
 * day.
 */
function timelineOf(group) {
  const entries = new Map();
  const place = (item) => {
    const key = group.entries ? `${item.date} ${item.order}` : item.date;
    if (!entries.has(key))
      entries.set(key, {
        ...(group.entries ? item : { date: item.date }),
        right: 0,
        events: [],
      });
    return entries.get(key);
  };
  if (group.entries) {
    group.entries.forEach(place);
    for (const point of group.points)
      for (const result of point.results)
        if (!isMistake(result)) place(result).right++;
  }
  const position = ({ points }) => group.points.indexOf(points[0]);
  const mistakes = [...group.mistakes].sort(
    (a, b) => position(a) - position(b),
  );
  for (const mistake of mistakes) {
    let times = 0;
    let after = null;
    for (const result of mistake.history) {
      if (isMistake(result)) {
        times++;
        after = result;
        place(result).events.push({ result, mistake, times });
      } else if (after) {
        const at = place(result);
        at.events.push({ result, mistake, times: 0, after });
        after = null;
        if (group.entries) at.right--;
      }
    }
  }
  for (const { events } of entries.values()) {
    // Repeated mistakes first, but never before an earlier attempt of that day.
    const ranks = new Map();
    const reached = new Map();
    for (const event of events) {
      const rank = event.times > 1 ? 0 : event.times === 1 ? 1 : 2;
      const { mistake } = event;
      reached.set(mistake, Math.max(rank, reached.get(mistake) ?? 0));
      ranks.set(event, reached.get(mistake));
    }
    events.sort((a, b) => ranks.get(a) - ranks.get(b));
  }
  return [...entries.values()].sort(byTime);
}

/**
 * The numbers of the Home card. An unfinished attempt has no number of its own,
 * so its item counts by the worst of its other mistakes.
 */
function summarize(domains) {
  const totals = { wrong: 0, partial: 0, hints: 0, again: 0 };
  for (const { missed, again } of domains.flatMap(({ mistakes }) => mistakes)) {
    const outcome = worst(missed.filter(({ outcome }) => outcome !== "open"));
    if (outcome !== "right") totals[outcome]++;
    if (again) totals.again++;
  }
  return totals;
}

/**
 * Turns files into the map. `switches` is the module's `domains` setting and
 * `isEnabled(id)` tells whether another module is on. `review` holds the
 * properties of the practice-review module, for its redo setting.
 */
function buildMap({
  items,
  notes,
  switches,
  isEnabled,
  review = null,
  today = dateKey(new Date()),
}) {
  const records = items.map(readRecord);
  const domains = [];
  const issues = [];
  const used = new Set();
  for (const [id, setting] of Object.entries(switches ?? {})) {
    const adapter = ADAPTERS[setting?.source];
    if (!adapter) {
      issues.push({
        path: `system/modules/${MODULE}/module.md`,
        name: id,
        reason: "This kind of practice has no adapter.",
      });
      continue;
    }
    used.add(setting.source);
    if (!isDomainOn(setting, isEnabled)) continue;
    const own = records.filter((record) => record.domain === setting.source);
    const read = adapter.read({
      records: own,
      redoing: redoSetting(review, setting.source),
      today,
      notes: notes.filter((note) =>
        adapter.notes.some((place) => note.path.startsWith(place)),
      ),
    });
    for (const group of read.groups) {
      group.mistakes = mistakesOf(group.points);
      group.waiting = group.mistakes.some(({ again, due }) => again || due);
    }
    // Topics with something still to do come first, then most mistakes.
    read.groups.sort(
      (a, b) =>
        b.waiting - a.waiting ||
        b.mistakes.length - a.mistakes.length ||
        a.title.localeCompare(b.title),
    );
    // Counted over the whole domain, so a shared problem counts once.
    const mistakes = mistakesOf(read.groups.flatMap((group) => group.points));
    const occurs = new Set(
      mistakes.flatMap(({ missed }) => missed.map(({ outcome }) => outcome)),
    );
    domains.push({
      id,
      label: adapter.label,
      words: adapter.words,
      outcomes: OUTCOMES.filter(
        (outcome) => adapter.mistakes.includes(outcome) || occurs.has(outcome),
      ),
      groups: read.groups,
      mistakes,
      empty: read.empty ?? "No rounds are recorded yet.",
      notes: read.notes,
      issues: [...read.issues, ...own.flatMap((record) => record.issues)],
    });
  }
  // Records nobody claims are shown instead of silently left out.
  const known = new Set([...used, ...Object.keys(switches ?? {})]);
  for (const record of records)
    if (!known.has(record.domain))
      issues.push({
        path: record.path,
        name: record.name,
        reason: record.domain
          ? `No map for the practice domain "${record.domain}".`
          : "Its properties cannot be read.",
      });
  return { domains, issues, totals: summarize(domains) };
}

/** Both the domain's own module and the module that writes its records must be on. */
function isDomainOn(setting, isEnabled) {
  return (
    setting.enabled === true &&
    isEnabled(setting.module) &&
    isEnabled(setting.source)
  );
}

// ── Loading ──

// Kept for the session: file text by modification time, and the page's place.
const memory = ((globalThis.window ?? globalThis)[
  Symbol.for("vault.knowledge-map")
] ??= { files: new Map(), place: null });

async function readFile(app, file) {
  const stamp = `${file.stat.mtime}:${file.stat.size}`;
  const known = memory.files.get(file.path);
  const text =
    known?.stamp === stamp ? known.text : await app.vault.cachedRead(file);
  if (known?.stamp !== stamp) memory.files.set(file.path, { stamp, text });
  return {
    path: file.path,
    name: file.basename,
    frontmatter: app.metadataCache.getFileCache(file)?.frontmatter ?? null,
    text,
  };
}

/** Reads the switched-on domains. `getModule(id)` returns a module's properties. */
async function load(app, getModule) {
  const switches = getModule(MODULE)?.domains ?? {};
  const isEnabled = (id) => getModule(id)?.enabled === true;
  const on = Object.values(switches).filter((setting) =>
    isDomainOn(setting, isEnabled),
  );
  const wanted = on.flatMap(({ source }) => ADAPTERS[source]?.notes ?? []);
  const files = app.vault.getMarkdownFiles();
  const read = (places) =>
    Promise.all(
      files
        .filter((file) => places.some((place) => file.path.startsWith(place)))
        .map((file) => readFile(app, file)),
    );
  const [items, notes] = await Promise.all([
    read(on.length ? [ITEMS] : []),
    read(wanted),
  ]);
  const review = getModule("practice-review");
  return buildMap({ items, notes, switches, isEnabled, review });
}

const knowledge = {
  PAGE: "Learning/Practice/Knowledge Map.md",
  MODULE,
  buildMap,
  count,
  isMistake,
  load,
  memory,
  severity,
  timelineOf,
  worst,
};
if (typeof dv === "undefined") module.exports = knowledge;
else input.knowledge = knowledge;
