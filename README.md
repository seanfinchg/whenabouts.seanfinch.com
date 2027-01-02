# Whenabouts

A web app for business trips that cross time zones: give it an itinerary and it shows the local
time in every zone along the way. Live at <https://whenabouts.seanfinch.com>.

Status: work in progress. `dev` holds the site shell (nav, theme toggle, footer with build info)
and a placeholder home page. The itinerary planner itself is in review as a proposal (PR #52).

[![Netlify Status](https://api.netlify.com/api/v1/badges/f2964b9e-b9d4-4df0-a8bf-ac851001ebb2/deploy-status)](https://app.netlify.com/sites/seanfinch/deploys)

## Stack

- React 19, React Router and TypeScript, built with Vite
- Tailwind CSS 4; light and dark themes follow the system and can be toggled
- Tests with `node --test` (no test framework dependency)
- Hosted on Netlify as a static site; no backend

## Run it

Tools (Node and pnpm) are pinned in `mise.toml`.

```sh
mise install
mise exec -- pnpm install
mise exec -- pnpm dev        # http://localhost:5173
```

| Command                            | What it does                                 |
| ---------------------------------- | -------------------------------------------- |
| `mise exec -- pnpm build`          | Typecheck, then build into `dist/`           |
| `mise exec -- pnpm preview`        | Serve the production build                   |
| `mise exec -- pnpm test`           | Unit tests in `scripts/*.test.ts`            |
| `mise exec -- pnpm lint`           | ESLint, no warnings allowed                  |
| `mise exec -- pnpm format:check`   | oxfmt formatting check                       |
| `mise exec -- pnpm check:versions` | Node and pnpm pins agree across config files |

## Layout

```
src/
  pages/        Home and NotFound
  components/   Navbar, Footer
  layouts/      Page frame (nav, main, footer)
  contexts/     Theme state; sets .dark or .light on <html>
scripts/
  build-info.ts         Writes /version.json and the footer build label
  netlify-noindex.mjs   Keeps preview and branch deploys out of search engines
  check-versions.mjs    Fails if the Node or pnpm pins drift
```

## Branches and deploys

Work goes to `dev` through pull requests, then is promoted `dev` → `stage` → `prod`. Netlify
builds `prod` as the live site; previews and branch deploys get `noindex`. Each build publishes
`/version.json` with the commit, branch and build time.
