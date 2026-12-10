# Portfolio website

Run `npm ci`, then `npm run dev` for a local preview. `npm run build` produces the GitHub Pages site in `dist`. The existing workflow publishes pushes to `main`.

## Themis

Themis is the second featured project and is playable at `/#/work/themis`. The page uses the existing portfolio layout, with an embedded Unity player, fullscreen mode and touch controls. A larger browser menu provides save slots and learning settings on small screens.

The compiled game is under `public/themis/game`. Rebuild it from the Unity project with `Tools/BuildWeb.ps1`, then build this website. WebGL gzip fallback is enabled because GitHub Pages does not provide custom content-encoding configuration. No desktop executable or user save file belongs in this folder.

Each browser has a stable player ID and an immutable public nickname. Unity saves, learning state and recordings are stored in that browser's IndexedDB, inside a player-specific directory. Clearing site data removes local progress and the credential used to update that player's leaderboard entry. Data does not transfer between devices automatically.

The public leaderboard stores names, ranking totals and the identifiers needed to prevent duplicate credit. It uses a separate hosted Worker and D1 database; its source and schema are in the adjacent `LeaderboardService` project. There are no server credentials in the website bundle. Each player has a randomly generated credential, stored locally, which can update only their own entry.

Rank order is highest normal level reached, then score. Normal levels retain the best win score rather than adding repeated wins of the same level. Half the 1,000-point maximum comes from remaining health; the time portion is full up to 60 active seconds and decreases to zero at 180 seconds. A Grim Reaper victory adds 1,000,000 once. The server calculates points, checks progression and deduplicates episodes. This is a casual leaderboard based on client-reported outcomes, not an authoritative server simulation.

The React code is in `src/components/themis`. Its progress tests and the service's SQLite-backed tests cover persistence, identity separation, scoring, duplicate results and ranking order. The rest of the site's existing tests are unchanged.
