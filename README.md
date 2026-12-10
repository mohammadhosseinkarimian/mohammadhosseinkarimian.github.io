# Portfolio website

Run `npm ci`, then `npm run dev` for a local preview. `npm run build` produces the GitHub Pages site in `dist`. The existing workflow publishes pushes to `main`.

## Themis

Themis is the second featured project and is playable at `/#/work/themis`. Play opens the original Unity menu in a full-viewport player. Exit, browser Back or leaving fullscreen pauses the fight and returns to the project page. The browser host handles only nickname setup and the public leaderboard; saves, learning settings, credits and gameplay menus stay in Unity. The phone version uses the full canvas, native pixel density, responsive Unity layouts and touch controls over the game.

The compiled game is under `public/themis/game`. Rebuild it from the Unity project with `Tools/BuildWeb.ps1`, then build this website. WebGL gzip fallback is enabled because GitHub Pages does not provide custom content-encoding configuration. No desktop executable or user save file belongs in this folder.

Each browser has a stable player ID and an immutable public nickname. Unity saves, learning state and recordings are stored in that browser's IndexedDB, inside a player-specific directory. Clearing site data removes local progress and the credential used to update that player's leaderboard entry. Data does not transfer between devices automatically.

The public leaderboard stores names, ranking totals and the identifiers needed to prevent duplicate credit. It uses a separate hosted Worker and D1 database; its source and schema are in the adjacent `LeaderboardService` project. There are no server credentials in the website bundle. Each player has a randomly generated credential, stored locally, which can update only their own entry.

Rank order is highest normal level reached, then score. Each normal level retains its best result rather than adding retries. Wins earn up to 1,000 points: half from remaining health and half from speed, with full time points up to 60 active seconds and none after 180 seconds. Defeats earn 1–200 points based on damage across the two phases, without unlocking the next level. Grim defeats retain a separate best-attempt score. Completed attempts appear on the board even at level 1. A Grim Reaper victory adds 1,000,000 once; Grim defeats do not earn that bonus. The server calculates points, checks progression and deduplicates episodes. This is a casual leaderboard based on client-reported outcomes, not an authoritative server simulation.

The React code is in `src/components/themis`. Its progress tests and the service's SQLite-backed tests cover persistence, identity separation, scoring, duplicate results and ranking order. The rest of the site's existing tests are unchanged.

## EscapeRoomVR

EscapeRoomVR is project 8 and is featured on the homepage. Its page at `/#/work/escape-room-vr` includes the provided gameplay recording and a description based on the public project scripts. The MP4 retains its original H.264 video and AAC audio, with metadata moved to the beginning for progressive playback. The responsive player supports inline playback and native fullscreen controls.
