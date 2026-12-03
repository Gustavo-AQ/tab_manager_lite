import { test } from "node:test";
import assert from "node:assert/strict";
import { formatElapsed, getTabTiming, recordTabTiming, clearTabTiming } from "./tabTiming.js";

test("uses suspension, loading, then browser access timestamps in order", () => {
  const tab = { id: 7, discarded: true, lastAccessed: 100 };
  const times = { "tabTime:7:suspended": 300, "tabTime:7:loaded": 200 };

  assert.deepEqual(getTabTiming(tab, times), {
    timestamp: 300, label: "Suspensa desde", prefix: "Susp. ",
  });
  assert.equal(getTabTiming({ ...tab, discarded: false }, times).timestamp, 200);
  assert.equal(getTabTiming(tab, { "tabTime:7:loaded": 200 }).label, "Último carregamento");
  assert.deepEqual(getTabTiming(tab, {}), {
    timestamp: 100, label: "Último acesso", prefix: "",
  });
  assert.equal(getTabTiming({ ...tab, lastAccessed: null }, {}), null);
});

test("formats approximate elapsed times without negative values", () => {
  assert.equal(formatElapsed(100, 0), "<1 min");
  assert.equal(formatElapsed(0, 60_000), "1 min");
  assert.equal(formatElapsed(0, 3_600_000), "1 h");
  assert.equal(formatElapsed(0, 86_400_000), "1 d");
});

test("tracks relevant events and removes timestamps when needed", async () => {
  const times = {};
  globalThis.chrome = { storage: { session: {
    set: async (changes) => Object.assign(times, changes),
    remove: async (keys) => {
      for (const key of [keys].flat()) delete times[key];
    },
  } } };

  await recordTabTiming(7, { status: "loading" }, { discarded: false });
  await recordTabTiming(7, { status: "complete" }, { discarded: true });
  assert.deepEqual(times, {});
  await recordTabTiming(7, { status: "complete" }, { discarded: false });
  assert.equal(typeof times["tabTime:7:loaded"], "number");
  await recordTabTiming(7, { discarded: true }, { discarded: true });
  assert.equal(typeof times["tabTime:7:suspended"], "number");
  await recordTabTiming(7, { discarded: false }, { discarded: false });
  assert.equal(times["tabTime:7:suspended"], undefined);
  await clearTabTiming(7);
  assert.deepEqual(times, {});
});
