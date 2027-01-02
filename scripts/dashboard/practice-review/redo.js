// Redos of single wrong points: the one rule that the review page, Home and the
// Knowledge Map share. dv.view runs this file synchronously and returns the
// functions in input.redo.
//
// A review item keeps its open points in `open_points`. A wrong point has a
// redo date. A point without a date is only asked first in the next normal round.

function dateKey(value) {
  if (value?.isValid === false) return null;
  const raw =
    value?.toISODate?.() ??
    (value instanceof Date
      ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`
      : value);
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const parsed = new Date(`${raw}T12:00:00Z`);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === raw
    ? raw
    : null;
}
function shiftDay(day, offset) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

const MINUTES = 5;

/**
 * The redo setting for one kind of practice, or null when it has no redos.
 * `review` holds the properties of the practice-review module.
 */
function redoSetting(review, domain) {
  const redo = review?.enabled === true ? review.redo : null;
  if (!Array.from(redo?.domains ?? []).includes(domain)) return null;
  const { minutes } = redo;
  return {
    minutes: Number.isInteger(minutes) && minutes > 0 ? minutes : MINUTES,
  };
}

/**
 * The redos in an item's `open_points`, or null when they cannot be read:
 * `due` is the redo date and `date` the day of the wrong answer. Without a
 * readable `date` it is null, since nothing else tells that day.
 */
function openRedos(openPoints) {
  if (openPoints == null) return [];
  if (typeof openPoints[Symbol.iterator] !== "function") return null;
  const redos = Array.from(openPoints)
    .filter((point) => point?.state === "wrong" && point.due != null)
    .map((point) => ({ due: dateKey(point.due), date: dateKey(point.date) }));
  return redos.some(({ due }) => due === null) ? null : redos;
}

/**
 * All open redos of one item as one entry, or null without any. The redo is
 * `merged` into the normal round when that round is due now, or no later than
 * one day after the redo. Then every open point is asked first there.
 * Otherwise the entry counts the points that are due by its date, or by today.
 * `answered` is the latest day on which one of the counted points was missed.
 */
function redoEntry({ redos, nextReview, today, minutes }) {
  if (!redos.length) return null;
  const [due] = redos.map((redo) => redo.due).sort();
  const merged =
    nextReview != null &&
    (nextReview <= today || nextReview <= shiftDay(due, 1));
  const until = due > today ? due : today;
  const counted = merged ? redos : redos.filter((redo) => redo.due <= until);
  const days = counted.flatMap(({ date }) => date ?? []).sort();
  return {
    due,
    merged,
    answered: days.at(-1) ?? null,
    points: counted.length,
    minutes: counted.length * minutes,
  };
}

const redo = { dateKey, openRedos, redoEntry, redoSetting, shiftDay };
if (typeof dv === "undefined") module.exports = redo;
else input.redo = redo;
