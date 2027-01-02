const { test } = require("node:test");
const assert = require("node:assert/strict");
const { openRedos, redoEntry, redoSetting } = require("./redo.js");

test("only an active module with the domain in its redo setting has redos", () => {
  const redo = { after_days: 3, minutes: 5, domains: ["sd-blocks"] };
  assert.deepEqual(redoSetting({ enabled: true, redo }, "sd-blocks"), {
    minutes: 5,
  });
  assert.equal(redoSetting({ enabled: true, redo }, "algorithm"), null);
  assert.equal(redoSetting({ enabled: false, redo }, "sd-blocks"), null);
  assert.equal(redoSetting({ enabled: true }, "sd-blocks"), null);
  assert.equal(redoSetting(undefined, "sd-blocks"), null);
});

test("only wrong points with a redo date are redos", () => {
  const open = [
    { id: "a", state: "wrong", date: "2026-03-02", due: "2026-03-05" },
    { id: "b", state: "partly right", date: "2026-03-02" },
    { id: "c", state: "wrong", date: "2026-03-02" },
    {
      id: "d",
      state: "wrong",
      date: { toISODate: () => "2026-03-03" },
      due: { toISODate: () => "2026-03-06" },
    },
    { id: "e", state: "wrong", due: "2026-03-07" },
    { id: "f", state: "wrong", date: "2026-02-30", due: "2026-03-07" },
  ];
  assert.deepEqual(openRedos(open), [
    { due: "2026-03-05", date: "2026-03-02" },
    { due: "2026-03-06", date: "2026-03-03" },
    { due: "2026-03-07", date: null },
    { due: "2026-03-07", date: null },
  ]);
  assert.deepEqual(openRedos(undefined), []);
  assert.equal(openRedos([{ state: "wrong", due: "2026-02-30" }]), null);
  assert.equal(openRedos(7), null);
});

test("several redos are one entry with the earliest date", () => {
  const redos = [
    { due: "2026-03-08", date: "2026-03-05" },
    { due: "2026-03-05", date: "2026-03-01" },
    { due: "2026-03-05", date: "2026-03-02" },
  ];
  const entry = (today, nextReview = "2026-03-20", list = redos) =>
    redoEntry({ redos: list, nextReview, today, minutes: 5 });
  const early = {
    due: "2026-03-05",
    merged: false,
    answered: "2026-03-02",
    points: 2,
    minutes: 10,
  };
  const all = { answered: "2026-03-05", points: 3, minutes: 15 };
  assert.deepEqual(entry("2026-03-02"), early);
  assert.deepEqual(entry("2026-03-08"), { ...early, ...all });
  assert.deepEqual(entry("2026-03-02", "2026-03-06"), {
    ...early,
    ...all,
    merged: true,
  });
  const undated = [{ due: "2026-03-05", date: null }];
  assert.equal(entry("2026-03-05", "2026-03-20", undated).answered, null);
  assert.equal(entry("2026-03-02", null, []), null);
});
