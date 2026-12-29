# Publish steps v2.5.0 (browser required — generic subagent cannot operate live browser)

Verified static site: `~/workspace/coding-platform-site/index.html` (1,324,332 bytes, md5 beb1bcea7d1b9a4c7d967a371fcb979c), title "Coding Platform", v2.5.0. Plus status/index.html (360 bytes, redirects to ../#/status) — upload as status/index.html so /coding-platform/status works.
Organized nav Home / Lessons / ★ Projects / Files / Playground / Cheat Sheets; organized Home (Learn / Build / Host & share / Play + latest projects + Lessons). 400 lessons / 5 tracks, 20,010 XP, Level 100 needs 19,800 — unchanged.
Projects page: search + type filter + sort (newest/most liked/most viewed), cards (title/author/description/type/date/likes/views, Hosted / On this device only / Example badge), Open/Run (sandboxed web iframe, existing python/game/chess/3d runners), Copy code, Remix to Files, Like (once per device), Report, Copy link #/project/<id> (old #project/<id> still opens), Delete own (owner token). Publish from Projects form, Files, Playground and lessons with limits title<=80, author<=40, description<=300, type web/python/game/chess/3d, code<=50,000. Seed = 2 labelled Lucy examples only, no fake people/likes/views.
Backend: Firestore REST, project blox-b273c, collections codingProjects + codingProjectOwners (private owner token, create-only). As of Dec 24, 2026 build, unauthenticated read returned HTTP 403 = rules NOT yet published, so the site honestly labels publishing "saved on this device only / hosting pending" until rules go live. Jeffery approved publishing the rules Dec 24, 2026.
Project links + logo v2.4.0: each project own shareable link #/project/<id> (card title link + Copy link button + player link; opening updates URL via pushState, hash route opens on load incl. hosted fetch + not-found note, hashchange Back/Forward, old #project/<id> back-compat). Custom original SVG logo (sky <, gold /, green > on dark rounded square, solid colours) in header (click=home), homepage hero, favicon, PWA manifest icon, generated apple-touch-icon, and fixed bottom-left badge inside project player (#proj-home-logo, safe-area, inside #proj-work so visible in fullscreen/fill-screen; click exits fullscreen, clears hash, shows homepage). Standalone logo file coding-platform-logo.svg (do NOT upload; index+README only).
Fullscreen v2.3.0 REAL: documentElement.requestFullscreen({navigationUI:'hide'}) with plain-request retry + webkit prefix, header/footer/scrollbars hidden in fullscreen, floating Exit button, Esc exits, landscape orientation lock for lesson/Playground/project previews (errors caught), wake lock, viewport-fit=cover + 100dvh + safe-area, mobile/apple-mobile-web-app-capable + black-translucent + theme-color metas, runtime blob PWA manifest (display fullscreen/standalone; single-file so installability varies, iOS uses apple metas) + generated apple-touch-icon. Fill-screen fallback ONLY when API unavailable/blocked, with clear toast: Apple blocks true fullscreen for webpages in iPhone Safari; Share -> Add to Home Screen standalone = real fullscreen there. Already-standalone detected (navigator.standalone/display-mode) and labelled. Auto-fullscreen toggle default OFF.
Tests: node --check OK; node test-lessons.js ALL TESTS PASSED (2,163 PASS, 0 FAIL) incl. project-link routing/logo + real-fullscreen needles/helpers (navigationUI hide, orientation lock, standalone detection, manifest) incl. all 400 solutions, XP/level proof, project validation limits, Firestore encode exact rule fields + decode round-trip, filter/sort, nav buttons, exactly one script block, HTML parse no raw lesson data. No headless browser — real-browser visual/mobile + live publish test still to verify after upload.

Browser tasks for parent, in order:
0. AUTH FIRST: Firebase console -> blox-b273c -> Authentication -> Sign-in method -> enable Email/Password (same Firebase project as Blox; Coding Platform accounts are separate user docs codingUsers/{uid}). Until enabled, signup/login honestly say login is not switched on yet.
1. RULES: ADD ALL match blocks in firestore-coding-projects.rules.txt (codingProjects, codingProjectOwners, codingUsers own-only, codingStatus read-only) INSIDE existing match. Optionally create codingStatus/public {registeredUsers: 0} and update it manually/admin-only; until then /status shows registered users 'Not available yet' (never fake). Firebase console -> blox-b273c -> Firestore -> Rules. ADD the two match blocks in `firestore-coding-projects.rules.txt` INSIDE existing match /databases/{database}/documents. Do NOT replace Blox rules. Publish. Verify GET https://firestore.googleapis.com/v1/projects/blox-b273c/databases/(default)/documents/codingProjects?pageSize=1 returns 200 (was 403).
2. GitHub (saved login; never ask password in chat): replace `index.html` + `README.md` in repo root AND add `status/index.html` of bt6wmsn7nh-lang/coding-platform. Do NOT upload gen.py/patch-*.py/curriculum/test/rules files.
3. Wait Pages rebuild; verify live https://bt6wmsn7nh-lang.github.io/coding-platform/ : v2.5.0 footer, Log in nav, sign up (agree checkbox required; Terms/Privacy open), log out/in, progress syncs (earn XP, reload/other device), forgot-password email, /status + #/status real counts, #/privacy + #/terms, custom logo in header/homepage/favicon, open a project -> URL becomes #/project/<id>, Copy link, reload on that link opens the project, Back/Forward work, bottom-left logo badge in project (also in fullscreen) -> click goes homepage with hash cleared, ⛶ Fullscreen in nav + lesson/Playground/project/Files = REAL fullscreen (browser bars + header/footer hidden, floating Exit, Esc exits; previews lock landscape on Android), iPhone Safari fill-screen + Add to Home Screen toast, Home Settings auto-fullscreen toggle off by default, nav Home/Lessons/★ Projects/Files/Playground/Cheat Sheets, Projects list + examples, publish a test project and confirm "Hosted!" + it appears in list + project link #/project/<id> opens it, then delete the test project. No raw code dumped.
4. Discord Blox server 1578922523175813133: post in links + announcements: Coding Platform v2.5.0 — free accounts + server save, /status, Privacy/Terms; every project has its own link (#/project/<id>, Copy link) + custom logo (header/homepage/favicon, bottom-left badge in projects, click = homepage); REAL fullscreen (browser bars hidden, nav/lesson/Playground/project/Files, Esc to exit, landscape lock for games, auto-fullscreen setting; iPhone: Add to Home Screen for standalone fullscreen), organized, ★ Projects button, host your projects and see what people made. Verify visible.
5. Report; note progress/files per-browser, hosted projects public, chess simplified, Python subset, generated-variant lessons.

## v2.6.0 AI support
- No new server/rules needed. Before upload, when the CodeQuest Discord invite exists, set `SUPPORT_DISCORD_INVITE` in gen.py (patch-ai-support.py records the change), regenerate, re-run tests.
- Verify live: 💬 AI Support button opens panel, chips answer, error paste explains, lesson button opens lesson, ⚙ key save/clear works, no key = built-in answers only.


**v2.7.0:** Hosting projects requires a free account — guests can learn/play/use Playground/Files and save locally, but Publish prompts sign up/log in (draft kept, returns to publish after login). Hosted author = username, `authorUid` must match the signed-in user in Firestore rules. CodeQuest Discord: https://discord.gg/VFmaDu8hnv (footer, homepage, AI Support).

**v2.8.0 compact mobile:** bottom nav (Home/Lessons/Projects/Play/Files/Account) ≤700px, slim header, one-column compact cards, stacked editor/preview, Files explorer collapsed by default on phones, AI Support above bottom nav, safe-area, ≥44px touch targets, 16px inputs (no iOS zoom), overflow-x clip. Verify on a real phone after upload: bottom nav active tab, no sideways scroll, lesson run, Files Show Explorer, support panel, fullscreen hides bottom nav.

**v2.9.0 hints + solutions:** progressive Hint 1 (concept) / Hint 2 (near-code skeleton + checks), hints free; Show solution + Why-it-works explanation + Copy/Try it in editor/Hide; solution viewed before finishing = half XP (ceil), tracked per lesson in state.help, synced via codingUsers helpJson (rules draft updated — publish helpJson field with the other rules). Verify live: hint1->hint2, solution explanation, finish after solution earns half, finish without earns full, reload keeps tracking.

**v2.10.0 chess colors fix:** renderBoard now uses filled glyphs (U+265A–U+265F) for both colors, colored white-fill/dark-outline for White (ranks 1–2, bottom) and black-fill/light-outline for Black (ranks 7–8, top), plus a–h/8–1 coordinate labels. Fixes outline glyphs rendering black-looking on phones (Jeffery: black pawns on White's side). Helpers CHESS_START_FEN/chessStartBoard/boardToFen/pieceGlyph/pieceColors exported + tested (start FEN exact, every chess lesson board literal = start position). Verify live on a phone: white pawns clearly white on rank 2, black pawns black on rank 7.

**v2.11.0 verified email + profiles:** email required at signup, fake/disposable domains blocked, Firebase verification link sent — hosting projects requires a verified email (only clicking the link proves it works; resend + check-verified in Account/Projects). Everyone gets a public profile at `#/user/<username>` (avatar initial + color, editable bio/color, level/XP, lessons done, badges, joined date, hosted projects; never shows email). Clicking your username in header/bottom nav/account/project cards/player opens the profile.

**v2.13.0 moderation + bans + chess SVG:** publish updated rules (codingProjects create requires codingUsers banned==false; codingUsers strikes/banned/banReason/bannedAt with no-self-unban guard; codingProfiles banned; new codingAdmins + codingReports blocks + isCodingAdmin function — all inside existing match). OWNER SETUP: in Firebase console create `codingAdmins/{Jeffery's Coding Platform uid}` (e.g. {owner:true}) so #/status Admin ban/unban + report count and profile Ban/Unban buttons appear; write:false means nobody can grant themselves admin from the site. Verify live: signup with inappropriate/reserved username blocked, clean class/hello names pass, publish bad title blocked + strike warning, 3rd strike bans hosting, report project/profile, admin ban/unban from /status, banned profile badge, Terms rules/detection/bans/appeal text, chess board on iPhone shows white pieces white (bottom) and black pieces black (top) with SVG pieces and no glyphs.

**v2.13.0 account recovery:** republish codingUsers rules block (fullName/birthday in update hasOnly + size caps; still own-only/admin read; profiles hasOnly already excludes them). Verify live: signup without name/birthday blocked, Account shows creation date + private fields, profile/status/projects show no name/birthday, #/recover with a real and a fake email shows the identical generic message, reset email arrives, second try within 60s is rate-limited.

**v2.14.0 impersonation + shield:** no rules change. Verify live: signup as Codequest works and shield shows in header/profile/projects; codequest123/xXAdminXx/0fficial/staff_joe blocked at signup; clean names (modelcoder, questcoder) pass; Terms impersonation text.

**v2.15.0 fullscreen projects only:** no rules change. Verify live: no Fullscreen button in header/homepage Settings/lessons/Playground/Files; project player ⛶ Fullscreen works, Esc/Exit leaves; support answer says only on projects.

**v2.16.0 hamburger menu:** no rules change. Verify live: ☰ in header opens drawer (username/shield, Profile/Settings/Status/Terms/Privacy/Discord/AI Support/Log in-out), backdrop tap + Esc close it, mobile drawer fits.

**v2.17.0 goal/Glitch/level-up:** no rules change. Verify live: goal form builds a path, header shows XP / 30,000, lesson = 80 XP (peek 40), practice replay +80, level-up animation at 30,000 XP, Glitch section locked before Level 100 and 200 lessons after.

**v2.18.1 hidden admin panel:** upload `adminpanelcodequest/index.html` too so the typed path works on GitHub Pages; publish the admin project-delete rules addition. Verify: guest/normal account sees 404, owner/admin account gets PIN prompt (wrong tries lock out), panel counts/reports/search/ban/unban/strike-reset/project-delete work. Hidden link + PIN are deterrents; auth + rules are the real security.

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

**v2.18.1 admin route fix:** upload `js/app.js`, `js/core.js`, `index.html`. Verify logged in as Codequest: `/adminpanelcodequest#404` shows Checking then the PIN prompt (not 404); logged out it shows 404.

**v2.19.0 device detection + Settings:** upload `index.html`, `css/style.css`, `js/device.js` (new file), `js/app.js`, `js/core.js`, `js/logo-routes.js`, `README.md`. Verify: phone shows bottom nav, tablet side-by-side, computer wide; hamburger shows detected device; Settings theme/text/motion/sound/layout override all apply and save.

**v2.20.0 secret World 2:** nothing Glitch/World 2 visible before Level 100 (no teaser/menu/support/route). Crossing 100 plays the glitch transformation, site becomes World 2 with 200 lessons, World 1/2 switcher appears. Upload `index.html`, `css/style.css`, `js/app.js`, `js/core.js`, `js/glitch.js`, `js/lesson-engine.js`, `js/logo-routes.js`, `js/support.js`, `README.md`. Verify with a fresh profile: no Glitch anywhere; footer v2.20.0.

**v2.20.0 XP:** 200 XP/lesson, peek 100, level 30,000. Upload also `js/lessons-xp.js`, `js/lesson-engine.js`, `js/goal.js`. Verify lesson shows 200 XP.

**v2.21.0 public/ + index.js:** upload the whole 83-file tree (root index.html redirect, index.js, package.json, render.yaml, Procfile, .gitignore, README.md, server/ x4, public/ x69, status/, adminpanelcodequest/, tests/test-lessons.js) at exact paths. Old root css/, js/ and coding-platform-logo.svg on GitHub become orphaned (nothing loads them) - delete them in the repo if convenient. Verify Pages: / redirects to /public/ footer v2.21.0, /status/ works; Render: start `node index.js`, /healthz ok, / serves app at root. Do not upload gen.py, patch-*.py, curriculum-*.json, expansion.py, rules txt, PUBLISH.md, tests/check-extract.js.

**v2.22.0 XP:** 1,000 XP/lesson, peek 500, level 30,000. Upload changed files in UPLOAD-v2.22.0.txt. Verify lesson shows 1,000 XP, footer v2.22.0.

**v2.23.0 organized Lessons + owner site themes:** upload changed files in UPLOAD-v2.23.0.txt (includes new public/css/lessons.css, public/css/site-themes.css, public/js/site-theme.js). Verify footer v2.23.0, Lessons tabs/one track/tier groups/1,000 XP badge on tablet+phone, search grouped. Admin: log in as Codequest, /adminpanelcodequest#404, PIN, preview Christmas, Apply - for visitors to see it, publish the updated codingStatus rules (firestore-coding-projects.rules.txt) and ensure codingAdmins/{ownerUid} exists; without that the panel reports device-only.

**v2.23.0 profile:** verify profile banner/avatar/shield/XP bar/stats/badges/projects on phone+tablet; upload a picture in Account, check header + profile, remove it. For the picture to show to everyone, publish the updated rules (avatar fields in codingUsers + codingProfiles, 60k cap).

**v2.24.0 AI Support knowledge:** upload changed files in UPLOAD-v2.24.0.txt (includes new public/js/support/ dictionary + knowledge + engine files). Verify footer v2.24.0, AI Support answers What does border-radius do? / IndexError / profile picture, follow-up chips appear, typo bordr-radius still answers.
**v2.25.0 AI code review + Admin AI:** upload changed files in UPLOAD-v2.25.0.txt (new public/js/support/code-review.js, public/js/admin-ai.js, public/js/site-config.js). Publish the updated Firestore rules draft so Admin AI settings save for everyone (codingStatus/public safe fields). Verify footer v2.25.0, AI Support > Review my code catches `if (score = 10)` and a missing Python colon, admin panel (owner+PIN) Admin AI previews "Make it Christmas" and only applies on Confirm, Undo reverses it, maintenance banner/overlay shows for visitors but admin route still opens.

**v2.26.0 recovery page:** upload changed files in UPLOAD-v2.26.0.txt. Verify footer v2.26.0, Account page has no recovery banner/inputs and profile saves clean, Recovery info link opens `#/account/recovery`, saving there works, logged-out visit asks to log in.

**v2.27.0 members/friends/together:** upload changed files in UPLOAD-v2.27.0.txt. Publish the updated Firestore rules (codingFriends + codingCollabs blocks and codingProjects coAuthor/coAuthorUid) so requests, shared drafts and co-hosting work for everyone; before that they are device-only and labelled. Verify footer v2.27.0, Members only in hamburger (not top/bottom nav), guests/examples absent, add/accept/decline friend with a second account, start project together, friend Refresh sees edits, Host it together credits both names.

**v2.27.0 private code:** publish codingCodeRequests rules with the v2.27 rules. Verify player has no blue link line, other account sees locked code + Request, creator Account notifications approve unlocks code/Copy/Remix, deny keeps locked, own/co-collab/example code visible.

**v2.28.0 worlds / no replay XP:** upload changed files in UPLOAD-v2.28.0.txt (new public/js/worlds.js). Verify footer v2.28.0, World 1 shows 3,300 lessons + Show more, finished lesson Practice again (0 XP), no world switcher before Level 100.

**v2.29.0 logo match:** upload changed files in UPLOAD-v2.29.0.txt incl. new public/assets/coding-platform-logo.png. Verify header/hero/favicon/badge match CodeQuest Discord icon. Discord re-upload file: codequest-discord-logo.png (1024x1024, same design).

**v2.29.0 Showcase + logo:** upload UPLOAD-v2.29.0.txt files; post discord-showcase-post.txt in CodeQuest #✨-showcase; verify #/showcase cards + logo matches Discord icon.

**v2.30.0 Lessons homepage:** upload UPLOAD-v2.30.0.txt files. Verify footer v2.30.0, no Home button in top nav or phone bottom nav, site opens on Lessons, logo tap goes to Lessons, #/home lands on Lessons, no Showcase page/menu on site (Discord #✨-showcase only), lesson page unchanged. Owner Codequest: Level 1,000 MAX display + world switcher 1-11 all unlocked, real XP unchanged; other accounts normal.

**v2.34.0 admin panel exact route:** upload changed files in UPLOAD-v2.34.0.txt. Verify footer v2.34.0; logged in as Codequest, /public/#/adminpanelcodequest (exact, no #404 suffix) shows Checking then the PIN prompt and the panel after the PIN; logged out and as a normal account it shows 404; no link to it in nav/menu/footer/maintenance screen.

**v2.35.0 required form:** upload changed files in UPLOAD-v2.35.0.txt. No rules change (goal/skipped save in browser state like the old goal form). Verify footer v2.35.0; fresh browser shows the required form before lessons; old goal answers must fill it once more; path excludes finished/known/skipped, skip + Update my form + Show learned toggle work.

## v2.36.0 Lessons page upgrade
Upload the 8 files in UPLOAD-v2.36.0.txt (incl. new public/css/lessons-page.css). Verify footer v2.36.0, dashboard stats + Continue card, path trail NEXT badge, toolbar search/tier/sort, NEW badges, form gate still first for new users. No Discord admin link. Lesson page unchanged.

## v2.37.0 more organized
Upload the files in UPLOAD-v2.37.0.txt (incl. new public/css/organized.css). Verify footer v2.37.0, header order brand/nav/progress/menu, current page marked in top+bottom nav and menu, hamburger groups You/Community/Help & site/Account, tidy cards/forms/grids on Lessons/Projects/Members/Account/Settings, organized footer. No Discord admin link. Lesson page unchanged.

## v2.38.0 show password
Upload the files in UPLOAD-v2.38.0.txt (incl. new public/js/password-toggle.js + public/css/password-toggle.css). Verify footer v2.38.0; eye inside right of login, sign-up, admin PIN and API-key boxes, slash while hidden, tap shows/hides, default hidden. No Discord admin link. Lesson page unchanged.

## v2.39.0 account form fix
Upload the files in UPLOAD-v2.39.0.txt. Verify footer v2.39.0, Account username pre-filled (Coder), dark aligned Bio + Profile color row with swatch, rename Coder -> Codequest saves (taken names rejected). Hosting rules live Dec 28. Lesson page unchanged.

## v2.40.0 runs off index.html
Upload the files in UPLOAD-v2.40.0.txt (incl. root index.html + manifest.webmanifest). Verify Pages root / is the app itself (no /public/ redirect), footer v2.40.0, CSS/JS load from public/, /#/adminpanelcodequest at root shows PIN for owner / 404 for guests, old /public/ link still opens, node index.js serves / + /public/css/base.css + /healthz v2.40.0. No inline CSS/JS in index.html.

## v2.41.0 owner detection fix
Upload the files in UPLOAD-v2.41.0.txt. Verify footer v2.41.0; logged in as Codequest (any case, even with an old Coder name still saved) header + Lessons show Level 10,000 MAX, world switcher reaches World 100, hamburger You shows Admin Panel and it opens the PIN gate; guest + normal account show no Admin item and normal level; real XP unchanged. Lesson page unchanged. Cache-bust: all asset URLs ?v=2.41 in both shells, header+footer version v2.41.0, stale copy shows Update ready / Reload now prompt.

## v2.42.0 theme decorations
Upload the files in UPLOAD-v2.42.0.txt. Verify footer/header v2.42.0; as owner preview Christmas in the admin panel: 🎄 badge on the logo, 🎄 Christmas chip, Christmas-lights garland under the header, corners, card icons, falling snow; Cancel restores, Apply keeps it; switch Worlds (incl. glitch worlds) - world look stays, decorations stay on top; Normal removes badge/chip/garland/corners; reduce-motion = no twinkle. Lesson page unchanged.

## v2.43.0 logo topper
Upload the files in UPLOAD-v2.43.0.txt. Verify footer/header v2.43.0; as owner preview Christmas in the admin panel: 🎅 Santa sits ON TOP of the header logo like a Santa hat (centered on the top edge, tilted, no corner badge), hero logo wears it on top too, 🎄 Christmas chip + Christmas-lights garland unchanged; check phone/tablet centering and that the topper is not clipped; preview Halloween/Easter/Back to School toppers; garland swags + footer garland, hanging corner ornaments, layered falling snow, snow caps on cards; Cancel restores, Apply keeps it; Normal removes topper/chip/garland/corners; reduce-motion = no bob. Lesson page unchanged.

## v2.44.0 custom SVG theme icons
Upload the files in UPLOAD-v2.44.0.txt. Verify footer/header v2.44.0; preview Christmas/Halloween/Easter/Spring in admin: custom-drawn SVG Santa hat/tree/pumpkin/bunny/blossom on logo topper, chip, garland, corners, falling decor, cards, picker - no emoji icons. Lesson page unchanged.

## v2.45.0 mobile profile + garland fix
Upload the files in UPLOAD-v2.45.0.txt. Verify footer/header v2.45.0; on a phone open a profile (owner Codequest): avatar + name on one row, name horizontal, never one letter per line; with Christmas theme on, the lights garland under the header and above the footer is slim on phone, not huge/crowded; desktop garland unchanged. Lesson page unchanged.

## v2.46.0 anime Santa hat + Anime/Game worlds
Upload the files in UPLOAD-v2.46.0.txt AFTER v2.45.0 is live. Verify footer/header v2.46.0; with Christmas theme on, the logo topper is a floppy anime Santa hat (fluffy brim + pompom, sparkles, bigger, pink/gold glow) on computer/tablet/phone and the hero logo; switch to World 3 (Anime look + Anime event/lessons) and World 4 (Game look + Game event/lessons); Christmas garland still overlays both. Lesson page unchanged.

## v2.47.0 fresh-copy / cache-bust fix
Upload EVERY file in UPLOAD-v2.47.0.txt (full set, so no stale file stays on GitHub). Verify footer/header v2.47.0 on Jeffery's device; an old cached tab should show 'Update ready - Reload now'. Direct fresh link: https://bt6wmsn7nh-lang.github.io/coding-platform/?v=247

## v2.49.0 Theme stays until the owner changes it
Upload the files in UPLOAD-v2.49.0.txt AFTER v2.48.0 is live. Verify footer/header v2.49.0; in the admin panel apply a theme, reload - it stays; apply Normal, reload - decorations stay off. No theme ever expires or switches by itself. Lesson page unchanged. Direct fresh link: https://bt6wmsn7nh-lang.github.io/coding-platform/?v=249

## v2.48.0 Bug Castle Break-In game under Projects
Upload the files in UPLOAD-v2.48.0.txt AFTER v2.47.0 is live (new file public/js/castle-bugs.js included). Verify footer/header v2.48.0; open Projects: the featured Bug Castle Break-In card sits at the top, Play opens the game and it runs by itself - break the gate with Space/click/tap, clear the courtyard bugs, debug the Bug King; D-pad moves on phone. Lesson page unchanged. Direct fresh link: https://bt6wmsn7nh-lang.github.io/coding-platform/?v=248
