import { test } from "node:test";
import assert from "node:assert/strict";

import { canChangeRole, canCreateProject, canManageProject } from "./roles.js";

test("студент не может создавать проекты, автор и куратор могут", () => {
  assert.equal(canCreateProject("student"), false);
  assert.equal(canCreateProject("author"), true);
  assert.equal(canCreateProject("curator"), true);
});

test("управлять проектом может создатель, но не чужой автор", () => {
  const project = { creator_id: "u1" };

  assert.equal(canManageProject({ id: "u1", role: "author" }, project), true);
  assert.equal(canManageProject({ id: "u2", role: "author" }, project), false);
});

test("куратор может управлять любым проектом", () => {
  assert.equal(
    canManageProject({ id: "c1", role: "curator" }, { creator_id: "u1" }),
    true
  );
});

test("куратор не может изменить роль самому себе", () => {
  assert.equal(canChangeRole("c1", "c1"), false);
  assert.equal(canChangeRole("c1", "u1"), true);
});
