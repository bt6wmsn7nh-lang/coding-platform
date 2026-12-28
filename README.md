# Coding Platform

Learn to code step by step and reach Level 100: Websites (HTML/CSS/JavaScript), Python, Game Dev, Chess, and 3D Games — 400 lessons (80 per track: Beginner, Intermediate, Advanced, Expert, Master) with live code editors, runnable starter + solution code in every lesson, checks, quizzes, XP (1,000 XP per lesson, 30,000 XP per level), lesson search, a Playground, cheat sheets, and a VS Code-style Files workspace (Explorer tree, editor tabs, line numbers, syntax highlighting, quick open Ctrl+P, save Ctrl+S, create/upload/edit/rename/duplicate/download, export all as .zip).

**Projects:** tap the ★ Projects button at the top to see what people have made — search, filter, sort, open/run, copy code, remix into Files, like, report and copy its own link (`#/project/<id>` — opening a project updates the URL, links open straight to that project, browser Back/Forward work). Publish your own project from Projects, Files, Playground or any lesson. Published projects are hosted for everyone (Firestore) once project hosting is switched on; until then they are clearly labelled "On this device only". Example projects are labelled as examples.

**Fullscreen (projects only, v2.15.0):** open a project and tap ⛶ Fullscreen in the project player — no fullscreen button on the homepage/header, lessons, Playground or Files, and no auto-fullscreen setting. Real fullscreen (browser bars hidden, floating Exit, Esc exits, landscape lock for project games) on computer/Android/iPad; iPhone Safari fill-screens with the Add to Home Screen note.

Run it with `node index.js` (or `npm start`), or visit the GitHub Pages site: https://bt6wmsn7nh-lang.github.io/coding-platform/

**Free account + server save (v2.5.0):** tap Log in to sign up (username, email, password, agree to Terms + Privacy Policy) or log in. XP, lessons, code and files save on the server (Firebase) and follow you to any device; without an account they save in your browser. Everything is free — no subscription. **Status:** add `/status` to the link (or `#/status`) for real server numbers: registered users, projects hosted, lessons. Privacy Policy `#/privacy`, Terms `#/terms`. The 3D renderer is built in (no downloads/CDN), so it works offline too. BOTs are labelled computer opponents, not real players.

**Custom logo + project links (v2.4.0):** original logo — sky-blue `<`, gold `/`, green `>` code brackets on a dark rounded square (no gradient) — in the header, homepage, favicon/home-screen icon, and as a badge fixed at the bottom-left of every project player; clicking the badge (or header logo) goes to the homepage and clears the project link. Each project has its own link like `https://bt6wmsn7nh-lang.github.io/coding-platform/#/project/<id>` with a Copy link button on its card and player page.

**AI Support (v2.6.0):** tap 💬 AI Support (bottom-right) for the CodeQuest support helper — answers coding, lesson, error, account and site questions from knowledge built into the page, with lesson links. Honest label: it is a built-in helper, not a live person and not a hosted AI; nothing is sent anywhere. Optional: paste your own free API key (Gemini or OpenAI) in the ⚙ settings for smarter answers — the key is stored only in your browser and questions go straight to that provider. Human help: CodeQuest Discord (invite link appears in the panel once set in `SUPPORT_DISCORD_INVITE`).


**v2.7.0:** Hosting projects requires a free account — guests can learn/play/use Playground/Files and save locally, but Publish prompts sign up/log in (draft kept, returns to publish after login). Hosted author = username, `authorUid` must match the signed-in user in Firestore rules. CodeQuest Discord: https://discord.gg/VFmaDu8hnv (footer, homepage, AI Support).

**v2.8.0 compact mobile:** phones (≤700px) get a slim sticky header (logo + XP, top nav hidden) and a fixed bottom nav — Home, Lessons, ★ Projects, Play, Files, Account — with safe-area padding and active-tab highlighting. Smaller type/padding/cards, one-column grids, lesson/editor/preview stack, Files explorer starts collapsed (Show Explorer to open), Projects cards compact, AI Support button/panel sit above the bottom nav, no horizontal overflow, touch targets ≥44px, 16px inputs so iPhone Safari doesn't zoom. Desktop unchanged; bottom nav hides in fullscreen.

**v2.9.0 hints + solutions:** every lesson has 💡 Hint 1 (the idea) then Hint 2 (almost the code — what your code needs + how it starts), free, no XP penalty. Show solution reveals the full solution with a "Why it works" explanation, Copy solution, and Try it in editor — but viewing it before finishing earns half XP for that lesson (already-finished lessons cost nothing to look at). Hints/solution use is tracked per lesson and syncs with your account.

**v2.10.0 chess colors fix:** White's pieces were drawn with outline chess glyphs, which look black on phone fonts — so White's pawns looked like black pawns on White's side. Now both sides use filled glyphs colored for real (White = white pieces with dark outline on ranks 1–2 at the bottom, Black = black pieces with light outline on ranks 7–8 at the top), with a–h / 8–1 coordinate labels on the board.

**v2.11.0 verified email + profiles:** email required at signup, fake/disposable domains blocked, Firebase verification link sent — hosting projects requires a verified email (only clicking the link proves it works; resend + check-verified in Account/Projects). Everyone gets a public profile at `#/user/<username>` (avatar initial + color, editable bio/color, level/XP, lessons done, badges, joined date, hosted projects; never shows email). Clicking your username in header/bottom nav/account/project cards/player opens the profile.

**v2.13.0 moderation + bans + chess SVG:** built-in detection (honest: word lists + leetspeak/spacing normalization in the page, not a hosted AI, not perfect) blocks inappropriate usernames (incl. reserved team names), bios, and project titles/descriptions at signup/publish/profile-save, with a plain message. Blocked publish attempts while logged in add a strike — 3 strikes or serious rule-breaking = banned from hosting (lessons still work; banned banner in Account, Banned badge + hidden bio/projects on profile). Report buttons on projects and profiles create `codingReports` docs. Owner/admin ban/unban on `#/status` and profiles (needs a console-created `codingAdmins/{uid}` doc; nobody can self-admin). Terms now cover detection, strikes/bans, false positives and appeals via CodeQuest Discord support. Chess pieces are now original inline SVG paths drawn via Path2D — White white-fill/dark-stroke, Black black-fill/light-stroke — with no unicode chess glyphs anywhere (iPhone rendered glyphs all black).

**v2.13.0 account recovery:** signup requires full name + birthday — private information stored only in the private `codingUsers/{uid}` doc, never on profile/projects/status. Account page shows the account creation date. `#/recover` asks email + creation date + name + birthday; honest flow: Firebase password-reset email is the actual reset, always with a generic "If an account matches that email…" message (never reveals whether an account exists), 60s rate limit; details are for support verification (page cannot read others' private docs under rules; checked locally only when logged in as that account). Privacy/Terms updated.

**v2.14.0 impersonation ban + owner shield:** usernames cannot pretend to be staff/owner — admin/owner/moderator/staff/official/support/system/CodeQuest/CodingPlatform/Jeffery/Lucy lookalikes blocked incl. leetspeak, separators, spacing, prefixes/suffixes (codequest123, xXAdminXx, 0fficial, the.owner). Exact username **Codequest** is claimable by the owner and shows a gold SVG shield with `</>` inside next to the username (header, bottom nav, profile, project cards/player, Hosting as). Terms updated.

**v2.15.0 fullscreen projects only:** nav/homepage/lesson/Playground/Files fullscreen and auto-fullscreen removed; only the project player keeps ⛶ Fullscreen.

**v2.16.0 hamburger menu:** ☰ (3 lines) in the header opens a drawer with your username (Codequest gets the gold `</>` shield), Profile, Settings, Status, Terms, Privacy Policy, CodeQuest Discord, AI Support, and Log in / Sign up or Log out. Closes on backdrop tap, Esc, or picking an item.

**v2.17.0 goal form + Glitch + level-up:** homepage goal form (what you want to create, site kind, experience, goal in your words) builds a personal lesson path toward publishing your project. Each lesson is **80 XP** (40 if you peek at the solution), each level is **30,000 XP**, progress shows /30,000, and every level up shows an animation (confetti/badge/XP bar, reduced-motion respected). After **Level 100** (2,970,000 XP) the glitched theme + **200 Glitch lessons** unlock (40 per track, advanced generated variants, 80 Glitch XP each). Honest grind: 600 lessons = 48,000 XP, so replaying finished lessons for practice XP (+80 each) is how Level 100 is eventually reachable.

**v2.18.1 hidden admin panel:** an unlinked admin page (typed address only, not in nav/footer/menu) for the owner/admin account with a PIN gate and lockout; everyone else sees 404. Shows counts, reports, user search, ban/unban, strike reset and project delete.

**v2.18.1 multi-file tree (like Blox):** the site is no longer one single file. `index.html` is a small shell that loads `css/style.css` and the `js/` modules in order (core, lessons split by track, goal, glitch, python, lesson-engine, chess, cheats/playground, files, projects, moderation, admin, hints, fullscreen, logo/routes, account, support, app). No build step; relative paths work on GitHub Pages and opening via a local server. `status/` and `adminpanelcodequest/` redirect folders stay. Upload ALL of these paths to the GitHub repo (folders matter — do not flatten):

- `index.html` — 10,316 bytes, md5 `8c4ea482613e5bbc875a63ee80fecda0`
- `css/style.css` — 20,263 bytes, md5 `03c560d5af094f331fb2084add591c2a`
- `js/core.js` — 594 bytes, md5 `42c245e27f50997b0fef3e94e8fd7988`
- `js/lessons-web.js` — 266,867 bytes, md5 `545a3b47e7992abbfaec14425cf234d2`
- `js/lessons-python.js` — 155,718 bytes, md5 `abedcee1697c7d5d1243a4b91e55f1b0`
- `js/lessons-game.js` — 210,660 bytes, md5 `30139104adafc90c1f114d0b4403e2e8`
- `js/lessons-chess.js` — 283,185 bytes, md5 `2d5a8a9569b643097dac633495180fa2`
- `js/lessons-3d.js` — 223,702 bytes, md5 `ea0d3b8d9b468a9136c71c73c715d533`
- `js/lessons-xp.js` — 54 bytes, md5 `43713fbb791601969f7729500383b4bf`
- `js/goal.js` — 3,377 bytes, md5 `c8a6cce7aff1451ef0ba27d2e0e5c543`
- `js/glitch.js` — 7,761 bytes, md5 `a246ebb44a13c489356c124d3c3c155b`
- `js/python.js` — 21,775 bytes, md5 `cb9f844cb4585cea9d8829b4382490e1`
- `js/lesson-engine.js` — 924 bytes, md5 `0670ee46b8013b8b32dcda3c1a695e5a`
- `js/chess.js` — 2,645 bytes, md5 `17a910dc0f16f9342695b2e83a994f41`
- `js/cheats-playground.js` — 5,737 bytes, md5 `5c12830e6b4fc8baf2ef80daa1481a59`
- `js/files.js` — 5,226 bytes, md5 `853f2cadaffee3898b65436d09ae5e73`
- `js/projects-data.js` — 1,607 bytes, md5 `760b5a5b0bc4a34a50e719953ced5afe`
- `js/moderation.js` — 2,471 bytes, md5 `8fb6806d4739b2ef2a9a611149fc26ab`
- `js/admin.js` — 2,598 bytes, md5 `9109e319eeee054f8bd09a36e5100630`
- `js/moderation-check.js` — 3,644 bytes, md5 `d0a7a822e99273ca6b3c62697e98bde9`
- `js/projects-validate.js` — 1,145 bytes, md5 `5ee05a187264d346ff54e8c43887d515`
- `js/hints.js` — 2,122 bytes, md5 `4b524f8b9548a3c391e610337e928f43`
- `js/projects.js` — 2,882 bytes, md5 `6b4a2054726e874e3065fed5df5389ad`
- `js/fullscreen.js` — 855 bytes, md5 `8bc0adf014bae010397b4ce46f94f037`
- `js/logo-routes.js` — 1,894 bytes, md5 `ade13c330167d6f0b451515796f99ca0`
- `js/account.js` — 11,739 bytes, md5 `ea0f7f60f1bffa949d7ab390b06ab020`
- `js/support.js` — 15,406 bytes, md5 `62b35156be493fa6be4ce56d23a9467c`
- `js/app.js` — 160,583 bytes, md5 `797e897dbc42034d11760c717954c28b`
- `coding-platform-logo.svg` — 560 bytes, md5 `151c88a8891c45acdd696c5ad0fc48e0`
- `status/index.html` — 360 bytes, md5 `ac19a7b0b5cf94c8327bbde00eef0b44`
- `adminpanelcodequest/index.html` — 320 bytes, md5 `758e81c431a128fb7a0bd9826c819d0f`
- `README.md` — 9,339 bytes, md5 `bd777631c748993c67a00f7fb0edf8ef`

Total upload: 32 files, 1,436,329 bytes. Do not upload gen.py, patch-*.py, split-multifile.py, curriculum-*.json, expansion.py, test-lessons.js, check-extract.js, rules txt, or PUBLISH.md.

**v2.18.1 admin route fix:** `/adminpanelcodequest/`, `#/adminpanelcodequest` and `#/adminpanelcodequest#404` now reach the admin PIN gate for the owner/admin account (checking state first; 404 only for guests/non-admins after the auth check). Upload `js/app.js`, `js/core.js` and `index.html`.

**v2.19.0 device detection + Settings:** detects phone/tablet/computer (screen, touch, UA hints) and adjusts layout for each — phone bottom nav/compact, tablet medium nav + side-by-side editor, computer full nav + wide editor; re-applies on resize/rotate. Settings (`#/settings`, hamburger) controls light/dark/system theme, text size, reduce animations, sound, and device layout Auto/Phone/Tablet/Computer; profile editing stays in Account. Upload `index.html`, `css/style.css`, `js/device.js` (new), `js/app.js`, `js/core.js`, `js/logo-routes.js`, `README.md`.

**v2.20.0 worlds:** World 1 / World 2 switching after Level 100, with a transformation animation at Level 100. Upload `index.html`, `css/style.css`, `js/app.js`, `js/core.js`, `js/glitch.js`, `js/lesson-engine.js`, `js/logo-routes.js`, `js/support.js`, `README.md`.

**v2.20.0 XP:** 200 XP per lesson (100 if you peek at the solution first), 30,000 XP per level. Also upload `js/lessons-xp.js`, `js/lesson-engine.js`, `js/goal.js`.

**v2.21.0 public/ + index.js server (host anywhere):** the main entry is now **`index.js`** — a zero-dependency Node server (no `npm install`, no build step) that serves the app in **`public/`**. Nothing is one single file: `public/index.html` is the shell, styles are split in `public/css/` (base, responsive, menu, goal-levelup, world2, support, device-settings), lessons in `public/js/lessons/` (4 files per track, 20 lessons each), app screens in `public/js/app/` (state, home, lesson, projects, account-ui, admin-ui, settings-status, boot, ...), plus the feature modules in `public/js/`. Server code is split too: `index.js` + `server/config.js`, `server/routes.js`, `server/static.js`, `server/mime.js`. Routes: `/` app, `/healthz` + `/api/health` JSON health check, `/status` and the typed admin address redirect into the app, extensionless paths serve the shell, missing assets 404, path traversal outside `public/` blocked. `PORT`/`HOST` come from the environment (default 3000 / 0.0.0.0).

**Deploy on Render:** New > Blueprint > this repo (uses `render.yaml`), or New > Web Service with Build Command empty and Start Command `node index.js`, health check path `/healthz`. Same start command works on Railway, Fly.io, Heroku (`Procfile` included) or any VPS with Node 18+. **GitHub Pages** cannot run Node, so the tiny root `index.html` only redirects Pages visitors into `public/` (hash links kept); on Render etc. `index.js` serves `public/` directly at `/` and that redirect file is never used. Root `status/` + admin redirect folders keep old Pages links working. Tests: `npm test` (`tests/test-lessons.js`).

**v2.22.0 XP:** 1,000 XP per lesson (500 if you peek at the solution first), 30,000 XP per level. All 400 lessons = 400,000 XP (Level 14); practice replay +1,000 each.

**v2.23.0 organized Lessons + site themes:** Lessons is now a track-tab row (Websites/Python/Game Dev/Chess/3D Games with progress) showing one track at a time, lessons grouped Beginner-Intermediate-Advanced-Expert-Master in a clean grid (computer 3 / tablet 2 / phone 1 columns), XP badge `1,000 XP` never wraps, search still covers all 400 lessons grouped by track. Owner-only site theme picker in the hidden admin panel: Normal, 4 seasons, 11 holidays (New Year, Valentine's, St. Patrick's, Easter, Earth Day, July 4th, Back to School, Halloween, Thanksgiving, Christmas, Birthday) with colors + falling decorations, preview/apply/cancel; applies site-wide, saves in the browser and to Firestore `codingStatus/public.siteTheme` for all visitors once the updated rules are published and the owner `codingAdmins` doc exists (panel says honestly if the server save fails). New files `public/css/lessons.css`, `public/css/site-themes.css`, `public/js/site-theme.js`.

**v2.23.0 profile:** redesigned profile page (banner, big avatar, owner shield, level/XP bar, stats, badges, lesson progress, projects) and profile picture upload in Account or on your own profile - center-cropped/shrunk to a 256px JPEG in the browser, shows in the header and on your profile, removable; saves locally and syncs to your account + public profile once the updated Firestore rules are published (site says honestly if it is device-only for now). New file `public/css/profile.css`.

**v2.24.0 AI Support knowledge:** the built-in helper now answers from the full 428-entry Code Dictionary (HTML 60, CSS 63, JavaScript 84, Python 69, Game Dev 53, Chess 46, 3D 53) in split `public/js/support/dictionary-*.js` files, plus 120+ curated site/coding/debugging topics (`knowledge-site/debug/coding.js`), all 400 lessons, fuzzy matching with synonyms/typos, follow-up suggestion chips and context follow-ups (example / simpler / which lesson). Still honest: built-in helper, not a live person, nothing sent anywhere without your own optional AI key. Engine: `public/js/support/engine.js`.
**v2.25.0 AI code review + Admin AI:** AI Support gains **Review my code** - paste HTML/CSS/JavaScript/Python or use your current lesson/Playground/file code; the built-in checker (`public/js/support/code-review.js`) finds common mistakes (unclosed tags/brackets/quotes, typos, `=` vs `==`/`===`, missing Python colons/indentation, CSS colons/semicolons, undefined-variable hints), explains each line and teaches the fix, with a corrected snippet you can copy or put back in your editor. Honest: built-in checker, not perfect, code never leaves the browser. The hidden admin panel gains an owner-only **Admin AI** chat (`public/js/admin-ai.js` + `public/js/site-config.js`): tell it "Make it Christmas", "Banner: New lessons!", "Feature Python", "Turn maintenance on" or "Hero: ..." and it previews the change, applies only on Confirm, and Undo reverses it. Safe settings only (theme/banner/maintenance/featured track/hero text) persisted locally + Firestore `codingStatus/public` - it cannot deploy code, edit lessons or touch accounts, and says so.

**v2.26.0 recovery page:** private recovery info (full name + birthday) moved off the Account/profile page to its own `#/account/recovery` page, linked quietly from Account. Account page is clean again - saving your profile never errors about recovery info; recovery saves separately on its own page.

**v2.27.0 members, friends + projects together:** Members lives only in the hamburger (3-line) menu - signed-up members only, guests and examples removed - with display name, picture, level/XP, lessons and their hosted projects. Add friends (request / accept / decline / remove), then **Start a project together**: a shared draft (`codingCollabs`) both friends edit (Save + Refresh, honestly not live same-second typing) and **Host it together**, credited to both makers (`coAuthor`/`coAuthorUid` on the hosted project). Friends are `codingFriends` pair docs. Until the updated Firestore rules are published, requests/drafts save on the device only and the site says so. New files `public/js/members.js`, `public/js/app/members.js`, `public/css/members.css`.

**v2.27.0 private code:** the blue project link line is gone from the player. Project code is private by default - code/Copy/Remix hidden for everyone except the creator, co-collaborator, examples and approved people. Others tap **Request to see code**; the creator approves/denies in **Account > Notifications** (`codingCodeRequests`). You can still run/play projects. Honest limit: hosted code still travels to the browser to run, so this is a site-level lock, not encryption. New files `public/js/code-access.js`, `public/js/app/code-access.js`.

**v2.28.0 worlds, no replay XP:** practice replays earn **0 XP** - instead there are always more new lessons. A level is 30,000 XP and a new world unlocks every 100 levels (World 2 at Level 100, World 3 at Level 200, ...), each with a transformation animation and a switcher that only ever shows unlocked worlds (future worlds stay secret). Lessons pay **1,000 XP x world number** (World 1: 1,000, World 2: 2,000, World 3: 3,000; peeking at the solution first earns half). Each world holds about 10% more lessons than the exact number needed to cross its 100 levels, so progression never needs replays: World 1 has **3,300 lessons** (400 core + 2,900 generated quest lessons), World 2 **1,650**, World 3 **1,100**, World 4 **825**, later worlds by the same formula (`ceil(3300/world/5)*5` lessons, generated on demand in `public/js/worlds.js`). Honest math: crossing 100 levels needs 3,000,000 XP; each world totals 3,300,000 XP at full XP, so peeking at some solutions still leaves enough - peeking at every lesson (half XP) would not. Generated lessons are labelled generated variants, not hand-written.

**v2.29.0 logo match:** site logo (header, hero, favicon, manifest, project badge) is the exact same design as the CodeQuest Discord server icon: sky `<`, gold `/`, green `>` on dark rounded square (`public/assets/coding-platform-logo.svg` + 1024px PNG export `public/assets/coding-platform-logo.png`, also `codequest-discord-logo.png` for Discord re-upload).

**v2.29.0 Showcase:** `#/showcase` page (hamburger menu) with capability cards for everything the site can do; Discord post text in `discord-showcase-post.txt` for #✨-showcase.
