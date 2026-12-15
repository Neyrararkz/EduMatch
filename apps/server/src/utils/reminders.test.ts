import { test } from "node:test";
import assert from "node:assert/strict";

import { deadlineReminderText, pluralDays, shouldAutoRetry } from "./reminders.js";
import { isValidSecret } from "./request.js";

test("напоминания: склонение «день»", () => {
  assert.equal(pluralDays(1), "1 день");
  assert.equal(pluralDays(2), "2 дня");
  assert.equal(pluralDays(5), "5 дней");
  assert.equal(pluralDays(11), "11 дней");
  assert.equal(pluralDays(21), "21 день");
  assert.equal(pluralDays(22), "22 дня");
});

test("напоминания: текст о дедлайне сегодня и через несколько дней", () => {
  assert.equal(deadlineReminderText("CRM", 0), "⏰ Дедлайн проекта <b>CRM</b> сегодня.");
  assert.equal(deadlineReminderText("A<B", 3), "⏰ Дедлайн проекта <b>A&lt;B</b> через 3 дня.");
});

test("retry: повторяем только failed и не больше 3 попыток", () => {
  assert.equal(shouldAutoRetry({ status: "failed", attempts: 1 }), true);
  assert.equal(shouldAutoRetry({ status: "failed", attempts: 3 }), false);
  assert.equal(shouldAutoRetry({ status: "sent", attempts: 1 }), false);
  assert.equal(shouldAutoRetry({ status: "skipped", attempts: 0 }), false);
});

test("секрет cron/webhook: пустой ожидаемый секрет всегда отклоняется", () => {
  assert.equal(isValidSecret("abc", "abc"), true);
  assert.equal(isValidSecret("abd", "abc"), false);
  assert.equal(isValidSecret(undefined, "abc"), false);
  assert.equal(isValidSecret("", ""), false);
});
