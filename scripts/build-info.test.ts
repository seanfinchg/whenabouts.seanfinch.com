import assert from "node:assert/strict";
import { test } from "node:test";

import { contextLabel, getBuildInfo, releaseTag } from "./build-info.ts";

const NOW = new Date("2026-12-17T18:00:00Z");
const SHA = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";

void test("contextLabel maps Netlify contexts", () => {
  assert.equal(contextLabel("production", "prod"), "production");
  assert.equal(contextLabel("deploy-preview", "feat/x"), "preview");
  assert.equal(contextLabel("branch-deploy", "dev"), "dev");
  assert.equal(contextLabel(undefined, null), "local");
});

void test("releaseTag picks the newest release tag and ignores others", () => {
  assert.equal(releaseTag("v1\n2026.12.2\n2026.12.10"), "2026.12.10");
  assert.equal(releaseTag("v1.0"), null);
  assert.equal(releaseTag(null), null);
});

void test("getBuildInfo reads Netlify env and survives missing git", () => {
  const info = getBuildInfo({
    env: { COMMIT_REF: SHA, CONTEXT: "branch-deploy", BRANCH: "dev" },
    git: () => null,
    now: NOW,
  });
  assert.deepEqual(info, {
    version: null,
    commit: SHA,
    context: "dev",
    branch: "dev",
    builtAt: NOW.toISOString(),
  });
});
