const { test } = require("node:test");
const assert = require("node:assert/strict");
const { redoDates, redoEntry, redoSetting } = require("./redo.js");

test("only an active module with the domain in its redo setting has redos", () => {
  const redo = { after_days: 3, minutes: 5, domains: ["sd-blocks"] };
  assert.deepEqual(redoSetting({ enabled: true, redo }, "sd-blocks"), {
    minutes: 5,
    afterDays: 3,
  });
  assert.equal(redoSetting({ enabled: true, redo }, "algorithm"), null);
  assert.equal(redoSetting({ enabled: false, redo }, "sd-blocks"), null);
  assert.equal(redoSetting({ enabled: true }, "sd-blocks"), null);
  assert.equal(redoSetting(undefined, "sd-blocks"), null);
});

test("only wrong points with a date are redos", () => {
  const open = [
    { id: "a", state: "wrong", due: "2026-03-05" },
    { id: "b", state: "partly right" },
    { id: "c", state: "wrong" },
    { id: "d", state: "wrong", due: { toISODate: () => "2026-03-06" } },
  ];
  assert.deepEqual(redoDates(open), ["2026-03-05", "2026-03-06"]);
  assert.deepEqual(redoDates(undefined), []);
  assert.equal(redoDates([{ state: "wrong", due: "2026-02-30" }]), null);
  assert.equal(redoDates(7), null);
});

test("several redos are one entry with the earliest date", () => {
  const entry = (today, nextReview = "2026-03-20") =>
    redoEntry({
      dates: ["2026-03-08", "2026-03-05", "2026-03-05"],
      nextReview,
      today,
      minutes: 5,
    });
  const early = { due: "2026-03-05", merged: false, points: 2, minutes: 10 };
  assert.deepEqual(entry("2026-03-02"), early);
  assert.deepEqual(entry("2026-03-08"), { ...early, points: 3, minutes: 15 });
  assert.deepEqual(entry("2026-03-02", "2026-03-06"), {
    ...early,
    merged: true,
    points: 3,
    minutes: 15,
  });
  assert.equal(
    redoEntry({ dates: [], nextReview: null, today: "2026-03-02", minutes: 5 }),
    null,
  );
});
