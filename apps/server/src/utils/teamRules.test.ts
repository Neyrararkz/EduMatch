import { test } from "node:test";
import assert from "node:assert/strict";

import { averageReviewScore, getReviewError, skillAfterReview } from "./teamRules.js";

const team = ["a", "b", "c"];

test("peer review: нельзя оценить себя", () => {
  assert.equal(
    getReviewError({ projectStatus: "completed", authorId: "a", targetId: "a", memberIds: team }),
    "Нельзя оценить самого себя"
  );
});

test("peer review: нельзя оценить чужую команду", () => {
  // автор не из команды
  assert.notEqual(
    getReviewError({ projectStatus: "completed", authorId: "x", targetId: "a", memberIds: team }),
    null
  );
  // цель не из команды
  assert.notEqual(
    getReviewError({ projectStatus: "completed", authorId: "a", targetId: "x", memberIds: team }),
    null
  );
});

test("peer review: только после завершения проекта, внутри команды можно", () => {
  assert.notEqual(
    getReviewError({ projectStatus: "in_progress", authorId: "a", targetId: "b", memberIds: team }),
    null
  );
  assert.equal(
    getReviewError({ projectStatus: "completed", authorId: "a", targetId: "b", memberIds: team }),
    null
  );
});

test("средний балл отзыва — среднее четырёх критериев", () => {
  assert.equal(
    averageReviewScore({ contribution: 5, deadlines: 4, communication: 3, quality: 4 }),
    4
  );
});

test("после хорошей первой оценки навык подтверждён и вырос на 1", () => {
  assert.deepEqual(
    skillAfterReview({ levelNum: 3 }, { roleMinLevel: 3, reviewAverage: 4.5, isFirstReview: true }),
    { levelNum: 4, verified: true }
  );
});

test("повторная оценка подтверждает, но уровень больше не поднимает; максимум 5", () => {
  assert.deepEqual(
    skillAfterReview({ levelNum: 4 }, { roleMinLevel: 3, reviewAverage: 5, isFirstReview: false }),
    { levelNum: 4, verified: true }
  );
  assert.deepEqual(
    skillAfterReview({ levelNum: 5 }, { roleMinLevel: 3, reviewAverage: 5, isFirstReview: true }),
    { levelNum: 5, verified: true }
  );
});

test("если навыка не было, он появляется на минимальном уровне роли", () => {
  assert.deepEqual(
    skillAfterReview(undefined, { roleMinLevel: 2, reviewAverage: 3, isFirstReview: true }),
    { levelNum: 2, verified: true }
  );
});
