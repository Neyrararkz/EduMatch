import { test } from "node:test";
import assert from "node:assert/strict";

import {
  escapeHtml,
  inviteCallbackData,
  parseCommand,
  parseInviteCallback,
} from "./telegram.parse.js";

test("бот: /start с кодом привязки", () => {
  assert.deepEqual(parseCommand("/start abc123"), { command: "start", arg: "abc123" });
});

test("бот: команда с именем бота и обычный текст", () => {
  assert.deepEqual(parseCommand("/Projects@EduMatchTeamBot"), { command: "projects", arg: "" });
  assert.equal(parseCommand("привет"), null);
  assert.equal(parseCommand(undefined), null);
});

test("бот: кнопка приглашения кодируется и разбирается обратно", () => {
  const id = "00000000-0000-4000-8000-000000000801";
  const data = inviteCallbackData("accept", id);

  assert.ok(Buffer.byteLength(data) <= 64, "callback_data не длиннее 64 байт");
  assert.deepEqual(parseInviteCallback(data), { action: "accept", inviteId: id });
  assert.equal(parseInviteCallback("inv:delete:" + id), null);
  assert.equal(parseInviteCallback("inv:accept:1; DROP TABLE"), null);
});

test("бот: HTML в именах экранируется", () => {
  assert.equal(escapeHtml("<b>Tom & Jerry</b>"), "&lt;b&gt;Tom &amp; Jerry&lt;/b&gt;");
});
