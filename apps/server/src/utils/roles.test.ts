import { test } from "node:test";
import assert from "node:assert/strict";

import { canChangeRole, canCreateProject, canDeleteProject } from "./roles.js";

test("студент не может создавать проекты, автор и куратор могут", () => {
  assert.equal(canCreateProject("student"), false);
  assert.equal(canCreateProject("author"), true);
  assert.equal(canCreateProject("curator"), true);
});

test("удалить проект может создатель, но не чужой автор", () => {
  const project = { creator_id: "u1" };

  assert.equal(canDeleteProject({ id: "u1", role: "author" }, project), true);
  assert.equal(canDeleteProject({ id: "u2", role: "author" }, project), false);
});

test("куратор может удалить любой проект", () => {
  assert.equal(
    canDeleteProject({ id: "c1", role: "curator" }, { creator_id: "u1" }),
    true
  );
});

test("куратор не может изменить роль самому себе", () => {
  assert.equal(canChangeRole("c1", "c1"), false);
  assert.equal(canChangeRole("c1", "u1"), true);
});
