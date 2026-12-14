import { test } from "node:test";
import assert from "node:assert/strict";

import { keepsVerification, levelNumToText } from "./skillLevels.js";

test("уровень 1–5 переводится в текстовое поле level", () => {
  assert.equal(levelNumToText(1), "beginner");
  assert.equal(levelNumToText(2), "beginner");
  assert.equal(levelNumToText(3), "intermediate");
  assert.equal(levelNumToText(4), "advanced");
  assert.equal(levelNumToText(5), "advanced");
});

test("новый навык добавляется неподтверждённым", () => {
  assert.equal(keepsVerification(undefined, 3), false);
});

test("подтверждение сохраняется, если уровень не повышали", () => {
  const verifiedAt4 = { level_num: 4, verified: true };

  assert.equal(keepsVerification(verifiedAt4, 4), true);
  assert.equal(keepsVerification(verifiedAt4, 2), true);
});

test("повышение уровня снимает подтверждение", () => {
  assert.equal(keepsVerification({ level_num: 3, verified: true }, 5), false);
});

test("неподтверждённый навык не становится подтверждённым при редактировании", () => {
  assert.equal(keepsVerification({ level_num: 3, verified: false }, 3), false);
});
