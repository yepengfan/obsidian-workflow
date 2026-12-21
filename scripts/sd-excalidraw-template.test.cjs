const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

test("a new System Design canvas opens on Excalidraw light gray", () => {
  const note = execFileSync(
    process.execPath,
    [path.join(__dirname, "sd-excalidraw-template.js"), "URL Shortener"],
    { encoding: "utf8" },
  );
  const drawing = JSON.parse(note.match(/```json\n(.*)\n```/)[1]);

  assert.equal(drawing.elements[0].text, "Design: URL Shortener");
  // The second Canvas background swatch, matching canvases created by the practice MCP.
  assert.equal(drawing.appState.viewBackgroundColor, "#f8f9fa");
});
