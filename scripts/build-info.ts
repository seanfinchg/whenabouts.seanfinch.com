// Build info for the footer and /version.json: release version, commit, context, build time.
// Never fails the build: every git call is guarded, and missing values fall back to null.
//   version  the release tag (YYYY.MM.N) on HEAD, if any. This repo doesn't tag releases yet,
//            so it is null until it does; the footer then shows only the commit.
//   commit   COMMIT_REF (Netlify) or git rev-parse HEAD.
//   context  Netlify's CONTEXT, mapped to production | preview | <branch> | local.
import { spawnSync } from "node:child_process";

export interface BuildInfo {
  version: string | null;
  commit: string | null;
  context: string;
  branch: string | null;
  builtAt: string;
}

export type Git = (args: string[]) => string | null;

const RELEASE_TAG = /^[0-9]{4}\.[0-9]{2}\.[1-9][0-9]*$/;

const runGit: Git = (args) => {
  const result = spawnSync("git", args, {
    encoding: "utf8",
    timeout: 15_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  return result.status === 0 ? result.stdout.trim() : null;
};

export const contextLabel = (context: string | undefined, branch: string | null): string => {
  if (context === "production") return "production";
  if (context === "deploy-preview") return "preview";
  if (context === "branch-deploy") return branch ?? "branch";
  return context || "local";
};

// The newest release tag pointing at HEAD, from `git tag --points-at HEAD` output.
export const releaseTag = (pointsAt: string | null): string | null =>
  (pointsAt ?? "")
    .split(/\r?\n/)
    .filter((tag) => RELEASE_TAG.test(tag))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .pop() ?? null;

export const getBuildInfo = (
  options: { env?: NodeJS.ProcessEnv; git?: Git; now?: Date } = {},
): BuildInfo => {
  const { env = process.env, git = runGit, now = new Date() } = options;
  const commit = env["COMMIT_REF"] || git(["rev-parse", "HEAD"]) || null;
  const branch = env["BRANCH"] || git(["rev-parse", "--abbrev-ref", "HEAD"]) || null;
  return {
    version: releaseTag(git(["tag", "--points-at", "HEAD"])),
    commit,
    context: contextLabel(env["CONTEXT"], branch),
    branch,
    builtAt: now.toISOString(),
  };
};
