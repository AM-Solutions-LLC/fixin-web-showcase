// Excerpt from fixin Web's private source, shown for illustration. Trimmed in places.
// © 2026 AM Solutions, LLC. All rights reserved; see LICENSE in the repository root.

import assert from "node:assert/strict";
import test from "node:test";
import {
  AnnouncementSession, dismissalKey, parseRecord, readTabId,
  STORAGE_KEY, trustedKeys, writeTabId,
} from "./announcement-session";

test("announcement identity includes the user and edited version", () => {
  assert.notEqual(dismissalKey(1, 5, "first"), dismissalKey(2, 5, "first"));
  assert.notEqual(dismissalKey(1, 5, "first"), dismissalKey(1, 5, "edited"));
  assert.equal(dismissalKey(1, 5, null), dismissalKey(1, 5, undefined));
});

test("corrupt storage and copied records are not trusted", () => {
  assert.equal(parseRecord("{broken"), null);
  assert.equal(parseRecord('{"tab":4,"keys":[]}'), null);
  assert.deepEqual(trustedKeys({ tab: "other", keys: ["1:5:"] }, "mine"), []);
  assert.deepEqual(trustedKeys(parseRecord('{"tab":"mine","keys":["1:5:",9]}'), "mine"), ["1:5:"]);
  assert.equal(readTabId(writeTabId("", "mine")), "mine");
  assert.equal(writeTabId("foreign-window-name", "mine"), "foreign-window-name");
});

test("dismissal persists on reload but resets in a fresh tab and after sign-out", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  const values = new Map<string, string>();
  const fakeWindow = {
    name: "",
    sessionStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    },
  };
  Object.defineProperty(globalThis, "window", { value: fakeWindow, configurable: true });
  try {
    const key = dismissalKey(1, 5, "first");
    const first = new AnnouncementSession();
    first.dismiss(key);
    assert.equal(new AnnouncementSession().isDismissed(key), true);
    assert.equal(new AnnouncementSession().isDismissed(dismissalKey(1, 5, "edited")), false);
    first.keepOnlyUser(2);
    assert.equal(first.isDismissed(key), false);
    first.dismiss(key);
    first.clear();
    assert.equal(new AnnouncementSession().isDismissed(key), false);
    first.dismiss(key);
    assert.ok(values.get(STORAGE_KEY));
    fakeWindow.name = ""; // New tab inherits storage, but not our tab name.
    assert.equal(new AnnouncementSession().isDismissed(key), false);
  } finally {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("blocked session storage keeps a working runtime memory", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    value: { name: "", get sessionStorage() { throw new Error("blocked"); } },
    configurable: true,
  });
  try {
    const session = new AnnouncementSession();
    session.dismiss("1:5:");
    assert.equal(session.isDismissed("1:5:"), true);
    session.clear();
    assert.equal(session.isDismissed("1:5:"), false);
  } finally {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
