import test from "node:test";
import assert from "node:assert/strict";
import { pageFor, pathFor, routeEntries, workspaceGroups } from "../src/workspaceRoutes.js";

test("workspace destinations have unique ids and paths", () => {
  assert.equal(new Set(routeEntries.map(e => e[0])).size, routeEntries.length);
  assert.equal(new Set(routeEntries.map(e => e[3])).size, routeEntries.length);
  for (const [id, title, , path] of routeEntries) {
    assert.ok(title);
    assert.equal(pathFor(id), path);
    assert.equal(pageFor(path), id);
    assert.equal(pageFor(path + "/"), id);
  }
});

test("all grouped navigation entries resolve to routes", () => {
  for (const entries of Object.values(workspaceGroups)) {
    for (const [id, , , path] of entries) assert.equal(pageFor(path), id);
  }
});
