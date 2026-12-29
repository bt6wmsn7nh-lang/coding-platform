"use strict";
const fs = require("fs");
const vm = require("vm");
const path = require("path");
const dir = path.join(__dirname, "..");
const pub = path.join(dir, "public");
const rawShell = fs.readFileSync(path.join(pub, "index.html"), "utf8");
const shell = rawShell.replace(/\?v=2\.49/g, "");

// Multi-file tree: load css + js files in the order index.html references them
const scriptSrcs = [...shell.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
if (!scriptSrcs.length) throw new Error("no script srcs in index.html");
const extract = scriptSrcs.map(s => fs.readFileSync(path.join(pub, s), "utf8")).join("\n");
const cssSrcs = [...shell.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
const css = cssSrcs.map(s => fs.readFileSync(path.join(pub, s), "utf8")).join("\n");
const html = shell + "\n" + css + "\n" + extract;
fs.writeFileSync(path.join(__dirname, "check-extract.js"), extract);
console.log("extract bytes:", extract.length);

let failures = 0;
function assert(cond, msg) {
  if (cond) { if (process.env.VERBOSE) console.log("PASS:", msg); }
  else { failures++; console.log("FAIL:", msg); }
}

// HTML-level checks
assert(html.includes("<title>Coding Platform</title>"), "title is Coding Platform");
assert(html.includes('id="version-label">v2.49.0<'), "footer version v2.31.0 visible");
assert(extract.includes('const VERSION = "v2.49.0"'), "JS VERSION constant v2.31.0 identical");
assert(!/google-analytics|gtag/i.test(html), "no analytics/tracking");
assert(html.includes("firestore.googleapis.com/v1/projects/blox-b273c"), "Firestore project hosting endpoint present");
assert(html.includes("codingProjects") && html.includes("codingProjectOwners"), "codingProjects collections wired");

const api = require(path.join(__dirname, "check-extract.js"));
const { LESSONS, runPython, checkLesson, levelForXp, VERSION, makeFile, addFile, renameFile, duplicateFile, deleteFile, zipBytes, crc32, validateProjectInput, encodeFirestoreProject, decodeFirestoreDoc, filterProjects, sortProjects, EXAMPLE_PROJECTS, PROJECT_TYPES, fullscreenMode, isIosLike, isStandaloneDisplay, shouldLockLandscape, fsManifest, LOGO_SVG, logoSvg, projectHash, parseProjectHash, parseRouteHash, validateSignup, mergeProgress, encodeCodingUser, decodeCodingUser, statusSummary, TERMS_VERSION, supportAnswer, supportSuggestions, supportDiscordUrl, validateAiKey, SUPPORT_DISCORD_INVITE, canHostProjects, publishGateText, isCompactMobile, lessonHints, solutionExplanation, xpForLesson, recordHelp, mergeHelp, PIECES, CHESS_START_FEN, chessStartBoard, boardToFen, pieceColors, validateEmail, isDisposableEmail, DISPOSABLE_EMAIL_DOMAINS, profileHash, parseProfileHash, avatarColor, PROFILE_COLORS, validateBio, profileBadges, encodeCodingProfile, decodeCodingProfile, moderateText, moderateFields, normalizeModerationText, isBanned, applyStrike, BAN_STRIKE_LIMIT, encodeModerationReport, validateFullName, validateBirthday, validateRecovery, matchRecoveryDetails, recoveryRateLimit, recoveryGenericMessage, formatAccountDate, RECOVERY_COOLDOWN_MS, isOwnerUsername, ownerBadgeHtml, usernameHtml, usernameImpersonation, OWNER_USERNAME, pieceSvg, drawChessPiece, PIECE_PATHS } = api;
assert(VERSION === "v2.49.0", "exported VERSION");
assert(LESSONS.length === 400, "400 lessons (got " + LESSONS.length + ")");
for (const t of ["web", "python", "game", "chess", "3d"]) {
  assert(LESSONS.filter(l => l.track === t).length === 80, "80 lessons in " + t);
}
// Exact titles/XP for first 24 (from original artifact)
const expected = [
  ["Your First Webpage",1000],["Links, Lists & Buttons",1000],["CSS Color & Style",1000],["Layout with Flexbox",1000],
  ["JavaScript Variables",1000],["Clicks & Events",1000],["Decisions & Loops",1000],["Project: Player Profile Page",1000],
  ["Hello Python",1000],["Variables & Numbers",1000],["Strings & f-strings",1000],["Decisions: if / elif / else",1000],
  ["Loops: for & while",1000],["Lists: Your Inventory",1000],["Functions: Reusable Powers",1000],["Dictionaries & Project: Leaderboard",1000],
  ["Drawing Your First Scene",1000],["Characters from Variables",1000],["The Game Loop",1000],["Keyboard Controls",1000],
  ["Walls & Pickups",1000],["Score, Timer & Game Over",1000],["Gravity & Jumping",1000],["Project: Coin Rush",1000]
];
expected.forEach(([title, xp], i) => {
  assert(LESSONS[i].title === title && LESSONS[i].xp === xp,
    `lesson ${i+1} title/XP: ${LESSONS[i].title} / ${LESSONS[i].xp}`);
});
assert(levelForXp(0) === 1 && levelForXp(29999) === 1 && levelForXp(30000) === 2 && levelForXp(2970000) === 100,
  "level = floor(XP/30000)+1, 30,000 XP per level");

// Every lesson: quiz 4 options, 2-5 checks, solution passes all checks
for (const lesson of LESSONS) {
  assert(lesson.quiz.options.length === 4, lesson.id + " quiz has 4 options");
  assert(lesson.checks.length >= 2, lesson.id + " has >=2 checks (" + lesson.checks.length + ")");
  let output = lesson.solution;
  if (lesson.track === "python") {
    const res = runPython(lesson.solution);
    assert(!res.error, lesson.id + " python solution runs" + (res.error ? " error: " + res.error : ""));
    output = res.output;
    
  }
  const results = checkLesson(lesson, lesson.solution, output);
  const failed = results.filter(r => !r.ok);
  assert(failed.length === 0, lesson.id + " solution passes all checks" +
    (failed.length ? " FAILED: " + failed.map(f => f.label).join("; ") : ""));
  assert(lesson.starter.length > 20 && lesson.solution.length > 20 && lesson.hint.length > 0 && lesson.teach.length > 50,
    lesson.id + " has real starter+solution code/hint/teach");
}
// CSS curved corners taught
assert(/border-radius/.test(LESSONS[2].teach) && /curv/i.test(LESSONS[2].teach),
  "web CSS lesson teaches border-radius/curved corners");

// Python interpreter extra probes
const probes = [
  ["print(2 ** 10)", "1024"],
  ["x = [3,1,2]\nx.sort()\nprint(x)", "[1, 2, 3]"],
  ["d = {'a': 5}\nprint(d.get('b', 9))", "9"],
  ["def fib(n):\n    if n < 2:\n        return n\n    return fib(n-1) + fib(n-2)\nprint(fib(10))", "55"],
  ["s = 0\nfor i in range(10):\n    if i % 2 == 0:\n        s += i\nprint(s)", "20"],
  ["print(f'{3.14159:.2f}')", "3.14"],
];
for (const [code, want] of probes) {
  const r = runPython(code);
  assert(!r.error && r.output === want, "python probe " + JSON.stringify(code.slice(0,30)) + " -> " + JSON.stringify(r.output) + (r.error ? " err " + r.error : ""));
}
const errRes = runPython("print(nope)");
assert(!!errRes.error, "python friendly error for undefined name: " + errRes.error);

// Chess final: contains bot + move logic, and actually plays
const chessFinal = LESSONS.find(l => l.id === "chess-8");
assert(/botMove/.test(chessFinal.solution) && /legalMoves/.test(chessFinal.solution) &&
       /BOT/.test(chessFinal.solution) && /Checkmate/.test(chessFinal.solution) &&
       /Reset game/.test(chessFinal.solution),
  "chess final contains BOT + legal moves + checkmate + reset");
assert(/no castling/i.test(chessFinal.teach) && /en passant/i.test(chessFinal.teach) &&
       /promote to queen/i.test(chessFinal.teach),
  "chess simplifications stated in lesson text");

function stubHelpers() {
  const state = { board: null, highlights: null, click: null, frame: null, prints: [] };
  const helpers = {
    canvas: {}, ctx: {}, W: 480, H: 320, keys: {}, mouse: { x: 0, y: 0, down: false },
    PIECES: {K:"♚",Q:"♛",R:"♜",B:"♝",N:"♞",P:"♟",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"},
    print: (...a) => state.prints.push(a.join(" ")),
    log: (...a) => state.prints.push(a.join(" ")),
    clear: () => {}, rect: () => {}, circle: () => {}, text: () => {},
    rand: (a, b) => a,
    loop: fn => { state.frame = fn; },
    onFrame: fn => { state.frame = fn; },
    onClick: fn => { state.click = fn; },
    squareFromClick: (x, y) => { const c = Math.floor(x/40), r = Math.floor(y/40);
      return (r>=0&&r<8&&c>=0&&c<8) ? {r,c} : null; },
    camera3d: () => {}, clear3d: () => {}, ground3d: () => {}, box3d: () => {},
    ball3d: () => {}, coin3d: () => {}, bot3d: () => {}, hud3d: () => {}, render3d: () => {},
    renderBoard: (board, highlights, selected) => {
      state.board = board.map(row => row.slice());
      state.highlights = highlights || [];
      state.selected = selected;
    }
  };
  return { helpers, state };
}
function runWithHelpers(code, helpers) {
  const names = Object.keys(helpers);
  new Function(names.join(","), code).apply(null, names.map(n => helpers[n]));
}

async function chessPlayTest() {
  const { helpers, state } = stubHelpers();
  runWithHelpers(chessFinal.solution, helpers);
  assert(state.board && state.board[6][4] === "P", "chess starts with white pawn on e2");
  // click e2 pawn (c=4,r=6)
  helpers.mouse.x = 4*40+20; helpers.mouse.y = 6*40+20; state.click();
  assert(state.highlights.length === 2, "e2 pawn highlights 2 legal moves (got " + state.highlights.length + ")");
  // click e4 (c=4,r=4)
  helpers.mouse.x = 4*40+20; helpers.mouse.y = 4*40+20; state.click();
  assert(state.board[4][4] === "P" && state.board[6][4] === "", "pawn moved e2->e4");
  // wait for BOT reply (450ms timer)
  await new Promise(r => setTimeout(r, 700));
  const blackMoved = state.board.some((row, r) => row.some((p, c) =>
    p && p === p.toLowerCase() && !(r <= 1)));
  const blackCount = state.board.flat().filter(p => p && p === p.toLowerCase()).length;
  assert(blackMoved && blackCount === 16, "BOT replied with a legal black move");
  // illegal move attempt: click e4 pawn then try e6 (two squares, illegal now)
  helpers.mouse.x = 4*40+20; helpers.mouse.y = 4*40+20; state.click();
  const hl = state.highlights.map(m => m.r + "," + m.c);
  assert(!hl.includes("2,4"), "pawn cannot double-step from e4");
  // reset button click (332..452, 240..276)
  helpers.mouse.x = 380; helpers.mouse.y = 255; state.click();
  assert(state.board[6][4] === "P" && state.board[4][4] === "", "reset restores start position");
}

// Game solutions run under stub helpers (loop frame callable)
for (const lesson of LESSONS.filter(l => l.track === "game" || l.track === "chess" || l.track === "3d")) {
  const { helpers, state } = stubHelpers();
  let ok = true, err = "";
  try {
    runWithHelpers(lesson.solution, helpers);
    if (state.frame) { for (let i = 0; i < 5; i++) state.frame(); }
  } catch (e) { ok = false; err = e.message; }
  assert(ok, lesson.id + " solution executes under helpers" + (err ? " err: " + err : ""));
}

// DOM-stub smoke test: load script with fake document, showHome runs
(function domSmoke() {
  function fakeEl() {
    return {
      innerHTML: "", textContent: "", value: "", hidden: false, style: {},
      addEventListener: () => {}, setAttribute: () => {},
      querySelectorAll: () => [], querySelector: () => fakeEl(),
      getContext: () => new Proxy({}, { get: () => () => {} }),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 320 })
    };
  }
  const els = {};
  const sandbox = {
    console, setTimeout, clearTimeout, requestAnimationFrame: () => 1, cancelAnimationFrame: () => {},
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator: {},
  };
  sandbox.window = sandbox;
  sandbox.document = {
    getElementById: id => (els[id] = els[id] || fakeEl()),
    activeElement: null
  };
  sandbox.window.addEventListener = () => {};
  sandbox.window.scrollTo = () => {};
  let ok = true, err = "";
  try { vm.runInNewContext(extract, sandbox, { filename: "extract.js" }); }
  catch (e) { ok = false; err = e.message; }
  assert(ok, "DOM-stub smoke: script loads + home renders" + (err ? " err: " + err : ""));
  assert(sandbox.window.CodingPlatform && sandbox.window.CodingPlatform.LESSONS.length === 400,
    "window.CodingPlatform exposed");
  assert((els["app"].innerHTML || "").includes("Learn to code"), "home view rendered into #app");
  assert((els["app"].innerHTML || "").includes("3,300 lessons in 5 tracks"), "home shows World 1 3,300 lessons / 5 tracks");
  assert((els["app"].innerHTML || "").includes("3D Games"), "home shows 3D Games track");
})();


// 3D track titles + final project content
const titles3d = LESSONS.filter(l => l.track === "3d").slice(0,8).map(l => l.title);
assert(JSON.stringify(titles3d) === JSON.stringify([
  "Your First 3D Scene & Camera","Boxes, Balls & Building a World","Materials, Color & Lighting",
  "Move in 3D: WASD Controls","Jumping & Gravity in 3D","Coins, Score & Collecting",
  "Enemies & Chasing BOTs","Project: 3D Coin World"]), "3D lesson titles: " + titles3d.join(" | "));
const final3d = LESSONS.find(l => l.id === "3d-8");
assert(/resetGame/.test(final3d.solution) && /bot3d/.test(final3d.solution) &&
       /coin3d/.test(final3d.solution) && /YOU WIN/.test(final3d.solution) &&
       /GAME OVER/.test(final3d.solution) && /keys\.w/.test(final3d.solution),
  "3D final: WASD + coins + BOTs + win/lose + reset");
// Simulate final: hold W + jump, run frames, no crash; player collects/moves
(function sim3d() {
  const { helpers, state } = stubHelpers();
  helpers.keys.w = true; helpers.keys[" "] = true;
  let ok = true, err = "";
  try {
    runWithHelpers(final3d.solution, helpers);
    for (let i = 0; i < 120; i++) state.frame();
  } catch (e) { ok = false; err = e.message; }
  assert(ok, "3D final simulates 120 frames W+jump" + (err ? " err: " + err : ""));
})();
// HTML safety: multi-file tree, shell loads js modules, no inline script
assert(scriptSrcs.length >= 20, "multi-file: 20+ js modules (" + scriptSrcs.length + ")");
assert(!(shell.match(/<script>/g) || []).length, "no inline <script> in shell");
assert(cssSrcs.length >= 5, "css split into 5+ files (" + cssSrcs.length + ")");
for (const s of cssSrcs) assert(fs.existsSync(path.join(pub, s)), "exists " + s);
for (const s of scriptSrcs) assert(fs.existsSync(path.join(pub, s)), "exists " + s);
assert(html.includes('id="nav-files"'), "Files nav button present");
assert(html.includes("Export all (.zip)"), "zip export UI present");
assert(html.includes("Save to Files"), "save-to-files wired");
assert(html.includes("3D Games"), "3D Games in page");

// File manager CRUD (pure helpers used by UI)
(function fileTests() {
  let files = [];
  files = addFile(files, makeFile("game", "games", "code1", 1, "a"));
  assert(files.length === 1 && files[0].name === "game.txt" && files[0].folder === "games",
    "create file adds extension + folder");
  files = addFile(files, makeFile("game.txt", "games", "code2", 2, "b"));
  assert(files[1].name === "game (2).txt", "duplicate name uniquified: " + files[1].name);
  files = addFile(files, makeFile("page.html", "", "<h1>x</h1>", 3, "c"));
  files = renameFile(files, "a", "hero.js", "code");
  const hero = files.find(f => f.id === "a");
  assert(hero.name === "hero.js" && hero.folder === "code", "rename + move folder");
  files = duplicateFile(files, "a", 4, "d");
  assert(files.some(f => f.id === "d" && f.name === "hero copy.js" && f.content === "code1"),
    "duplicate copies content");
  files = deleteFile(files, "b");
  assert(!files.some(f => f.id === "b") && files.length === 3, "delete removes one file");
  assert(makeFile("bad/name?.py", "/x/", "").name === "bad-name-.py", "unsafe name chars cleaned");
  // ZIP: store-only, valid signatures, contains paths + contents, CRC known vector
  assert(crc32(new TextEncoder().encode("123456789")) === 0xCBF43926, "crc32 known vector");
  const zip = zipBytes(files);
  const zipText = Buffer.from(zip).toString("latin1");
  assert(zip[0] === 0x50 && zip[1] === 0x4b && zip[2] === 3 && zip[3] === 4, "zip local header PK\\x03\\x04");
  assert(zipText.includes("code/hero.js") && zipText.includes("page.html") && zipText.includes("<h1>x</h1>"),
    "zip contains folder paths + contents");
  assert(zipText.includes("PK\x05\x06"), "zip end-of-central-directory present");
  fs.writeFileSync(path.join(dir, "test-export.zip"), zip);
})();


// ---- v2.2.0 expansion: XP/level math, duplicates, tiers, VS Code files ----
(function expansionTests() {
  const totalXp = LESSONS.reduce((a, l) => a + l.xp, 0);
  assert(totalXp === 400000, "400 lessons x 1000 XP = 400000 (got " + totalXp + ")");
  assert(levelForXp(2970000) === 100, "2,970,000 XP = level 100");
  assert(levelForXp(totalXp) === 14, "400 lessons = 400,000 XP = level 14");
  assert(totalXp < 2970000, "core 400 alone is not Level 100 - generated quest lessons fill the gap, no replays");
  const uniq = key => new Set(LESSONS.map(l => l[key])).size;
  assert(uniq("id") === 400, "400 unique ids");
  assert(uniq("title") === 400, "400 unique titles");
  assert(uniq("solution") === 400, "400 unique solutions");
  assert(uniq("starter") >= 399, ">=399 unique starters (got " + uniq("starter") + ", pre-existing chess-2/6 share)");
  assert(uniq("teach") === 400, "400 unique teach texts");
  // existing IDs/XP preserved for first 40 ids present
  for (const id of ["web-1","web-8","python-8","game-8","chess-8","3d-8","web-80","python-80","game-80","chess-80","3d-80"])
    assert(LESSONS.some(l => l.id === id), "lesson id present: " + id);
  // tier XP: lessons 9-26 =40, 27-44=45, 45-62=50, 63-80=55 in each track
  for (const t of ["web","python","game","chess","3d"]) {
    const ls = LESSONS.filter(l => l.track === t);
    const byNum = n => ls.find(l => l.id === t + "-" + n);
assert(ls.every(l => l.xp === 1000), t + " every lesson 1000 XP");
  }
  assert(extract.includes("never have to replay"), "home shows no-replay world card");
  assert(extract.includes("lesson-search"), "lesson search UI present");
  assert(extract.includes("data-track-tab"), "track tab selector present");
  assert(extract.includes("tierName"), "tier grouping present");
  // VS Code-style Files
  for (const needle of ["EXPLORER","vs-explorer","vs-tabs","vs-gutter","vs-highlight","vs-status",
                        "Quick Open (Ctrl+P)","Ctrl+S","data-close-tab","contextmenu","New Folder",
                        "toggle-explorer","vs-crumb","Run / preview panel"])
    assert(html.includes(needle) || extract.includes(needle), "VS Code Files UI: " + needle);
  const { fileIcon, highlightCode } = api;
  assert(fileIcon("a.html") === "</>" && fileIcon("a.py") === "PY" && fileIcon("a.js") === "JS" &&
         fileIcon("a.css") === "#" && fileIcon("a.json") === "{}" && fileIcon("a.md") === "MD",
    "file icons by type");
  const hl = highlightCode('const x = "hi"; // note\nlet n = 42;');
  assert(hl.includes("tok-kw") && hl.includes("tok-str") && hl.includes("tok-com") && hl.includes("tok-num"),
    "syntax highlighting spans: " + hl.slice(0, 120));
  assert(!highlightCode("<script>alert(1)<\/script>").includes("<script>"),
    "highlighting escapes HTML");
})();

// ---- v2.2.0 Projects hosting + organized nav ----
(function projectTests() {
  for (const id of ["nav-lessons","nav-projects","nav-files","nav-playground","nav-cheats"])
    assert(html.includes('id="' + id + '"'), "nav button present: " + id);
  assert(html.includes("★ Projects") || html.includes("&#9733; Projects"), "Projects button on top");
  for (const needle of ["What people have made","Publish your project","Host &amp; share","latest-projects",
                        "data-proj-open","data-proj-remix","data-proj-like","data-proj-report","data-proj-share",
                        "On this device only","Hosting pending","#/project/","publish-lesson-btn","pg-publish","file-publish"])
    assert(html.includes(needle) || extract.includes(needle), "Projects UI: " + needle);
  const ok = validateProjectInput({title:"My Game",author:"Jeffery",description:"fun",type:"3d",code:"loop(()=>{})"});
  assert(ok.ok && ok.clean.type === "3d", "valid project input passes");
  assert(!validateProjectInput({title:"",author:"x",type:"web",code:"x"}).ok, "empty title rejected");
  assert(!validateProjectInput({title:"x".repeat(81),author:"x",type:"web",code:"x"}).ok, "title >80 rejected");
  assert(!validateProjectInput({title:"t",author:"x".repeat(41),type:"web",code:"x"}).ok, "author >40 rejected");
  assert(!validateProjectInput({title:"t",author:"x",description:"d".repeat(301),type:"web",code:"x"}).ok, "desc >300 rejected");
  assert(!validateProjectInput({title:"t",author:"x",type:"fortnite",code:"x"}).ok, "bad type rejected");
  assert(!validateProjectInput({title:"t",author:"x",type:"web",code:"x".repeat(50001)}).ok, "code >50000 rejected");
  assert(JSON.stringify(PROJECT_TYPES) === JSON.stringify(["web","python","game","chess","3d"]), "project types match rules");
  const enc = encodeFirestoreProject({title:"T",author:"A",authorUid:"uid1",description:"D",type:"game",code:"code",createdAt:123});
  assert(enc.fields.title.stringValue === "T" && enc.fields.createdAt.integerValue === "123" &&
         enc.fields.likes.integerValue === "0" && enc.fields.views.integerValue === "0" &&
         enc.fields.reports.integerValue === "0" && enc.fields.deleted.booleanValue === false,
    "Firestore encode matches rules initial fields");
  assert(Object.keys(enc.fields).sort().join(",") === "author,authorUid,coAuthor,coAuthorUid,code,createdAt,deleted,description,likes,reports,title,type,views",
    "Firestore encode has exactly the rule-allowed fields");
  const dec = decodeFirestoreDoc({name:"projects/blox-b273c/databases/(default)/documents/codingProjects/abc123",fields:enc.fields});
  assert(dec.id === "abc123" && dec.title === "T" && dec.hosted === true && dec.createdAt === 123, "Firestore decode round-trip");
  const sample = [
    {id:"1",title:"Coin Game",author:"Sam",description:"coins",type:"game",code:"x",createdAt:100,likes:5,views:9},
    {id:"2",title:"My Page",author:"Jo",description:"web",type:"web",code:"x",createdAt:300,likes:1,views:50},
    {id:"3",title:"Gone",author:"Sam",description:"x",type:"web",code:"x",createdAt:400,likes:99,views:99,deleted:true}
  ];
  assert(filterProjects(sample,"coin","all").length === 1, "project search filters");
  assert(filterProjects(sample,"","web").length === 1, "project type filter + deleted hidden");
  assert(sortProjects(sample,"newest")[0].id === "3" && sortProjects(sample,"liked")[0].id === "3" &&
         sortProjects(filterProjects(sample,"","all"),"views")[0].id === "2", "project sort newest/liked/views");
  assert(EXAMPLE_PROJECTS.length >= 1 && EXAMPLE_PROJECTS.every(p => p.example && /example/i.test(p.author)),
    "seed projects are labelled examples only, no fake people");
})();

// ---- v2.4.0 project links + custom logo ----
(function projectLinkLogoTests() {
  for (const needle of ["proj-home-logo", "brand-home", "home-hero", "cp-logo",
                        "Copy link", "data-proj-link",
                        "hashchange", "pushHash", "clearHash", "goHome",
                        "routeFromHash", "projectNotFound", "#/project/",
                        'rel="icon" type="image/svg+xml"'])
    assert(html.includes(needle) || extract.includes(needle), "project link/logo UI: " + needle);
  assert(projectHash("abc 123") === "#/project/abc%20123", "projectHash encodes id");
  assert(parseProjectHash("#/project/abc%20123") === "abc 123", "parse new project route");
  assert(parseProjectHash("#project/old-id") === "old-id", "parse old project route (back-compat)");
  assert(parseProjectHash("#/projects") === null, "projects list is not a project route");
  assert(parseProjectHash("") === null && parseProjectHash("#/") === null, "empty hash no project");
  assert(parseRouteHash("#/project/x").name === "project" && parseRouteHash("#/project/x").id === "x", "route project");
  assert(parseRouteHash("#/projects").name === "projects", "route projects");
  assert(parseRouteHash("").name === "lessons" && parseRouteHash("#/").name === "lessons", "default route is lessons (homepage)");
  assert(parseRouteHash("#/home").name === "lessons", "old #/home lands on lessons");
  assert(parseRouteHash("#nonsense") === null, "unknown route null");
  assert(LOGO_SVG.includes('viewBox="0 0 100 100"') && LOGO_SVG.includes("#38bdf8")
      && LOGO_SVG.includes("#facc15") && LOGO_SVG.includes("#34d399"), "custom logo colours");
  assert(!/gradient/i.test(LOGO_SVG), "logo has no gradient");
  assert(logoSvg().includes('class="cp-logo"'), "logoSvg class");
  // v2.30.0 showcase is Discord-only: no site page/menu
  assert(!html.includes('data-menu-item="showcase"') && !extract.includes("showShowcase"), "no showcase menu/page on site");
  assert(!extract.includes("SHOWCASE_CARDS"), "no showcase cards on site");
  // v2.29.0 logo match: exact same design as CodeQuest Discord icon everywhere
  assert(html.includes("assets/coding-platform-logo.png") && html.includes("apple-touch-icon"), "PNG favicon/apple logo");
  assert(extract.includes('logoSvg()') && html.includes('class="cp-logo"'), "header/hero/badge same logoSvg");
  const man2 = fsManifest("https://example.com/coding/");
  assert(decodeURIComponent(man2.icons[0].src).includes("#facc15"), "manifest icon is custom logo");
  assert(html.includes("bottom:max(12px,env(safe-area-inset-bottom))"), "logo badge bottom-left safe-area");
})();

// ---- v2.2.0 fullscreen ----
(function fullscreenTests() {
  for (const needle of ["proj-fs-btn",
                        "data-fs-btn","data-fs-target=\"#proj-work\"",
                        "requestFullscreen","webkitRequestFullscreen","exitFullscreen",
                        "fullscreenchange","webkitfullscreenchange","Escape",
                        "Add to Home Screen","fs-toast",":fullscreen","navigationUI:\"hide\"","document.documentElement","orientation.lock","landscape","viewport-fit=cover","100dvh","apple-mobile-web-app-capable","mobile-web-app-capable","black-translucent","theme-color","rel=\"manifest\"","fsManifest","fs-fill-target","fs-exit","Apple blocks true fullscreen","data-fs-landscape=\"1\"","wakeLock"])
    assert(html.includes(needle) || extract.includes(needle), "fullscreen UI: " + needle);
  assert(fullscreenMode({documentElement:{requestFullscreen(){}}}) === "standard", "fullscreenMode standard");
  assert(fullscreenMode({documentElement:{webkitRequestFullscreen(){}}}) === "webkit", "fullscreenMode webkit");
  assert(fullscreenMode({documentElement:{}}) === "none", "fullscreenMode none (iOS Safari)");
  assert(fullscreenMode(null) === "none", "fullscreenMode null safe");
  assert(isIosLike("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)", "iPhone", 5), "iOS iPhone detected");
  assert(isIosLike("Mozilla/5.0 (Macintosh)", "MacIntel", 5), "iPadOS desktop-UA detected");
  assert(!isIosLike("Mozilla/5.0 (Windows NT 10.0)", "Win32", 0), "Windows not iOS");
  assert(!isIosLike("Mozilla/5.0 (Macintosh)", "MacIntel", 0), "Mac no touch not iOS");
  assert(isStandaloneDisplay({standalone:true}, null), "iOS standalone detected");
  assert(isStandaloneDisplay({}, q => ({matches:q.includes("standalone")})), "display-mode standalone detected");
  assert(!isStandaloneDisplay({}, () => ({matches:false})), "browser tab not standalone");
  assert(shouldLockLandscape("proj-work") && !shouldLockLandscape("pg-work") && !shouldLockLandscape("lesson-work"), "landscape lock projects only");
  assert(!shouldLockLandscape("files-work") && !shouldLockLandscape(null), "no landscape lock for Files/nav");
  const man=fsManifest("https://example.com/coding/");
  assert(man.display==="standalone" && man.start_url==="https://example.com/coding/" && man.theme_color==="#0b1220" && man.icons.length>=1, "PWA manifest standalone (not fullscreen homepage)");
})();

// ---- v2.9.0 server accounts + status + legal (everything free, no subscription) ----
(function accountTests() {
  for (const needle of ["nav-account","showAccount","showStatus","showLegal","su-agree","Privacy Policy","Terms",
                        "identitytoolkit.googleapis.com","signInWithPassword","sendOobCode","PASSWORD_RESET",
                        "codingUsers/","codingStatus/public","queueCloudSync","mergeProgress","#/status","#/privacy","#/terms",
                        "agreedAt","termsVersion","Free for everyone","under 13","parent"])
    assert(html.includes(needle) || extract.includes(needle), "account/status/legal UI: " + needle);
  assert(!/premium|subscription|stripe/i.test(extract.replace(/stripes?/gi,"")), "no premium/subscription/stripe in app code");
  assert(validateSignup("Sam","sam@gmail.com","secret1",true,"Sam Smith","2012-01-15").ok, "signup valid");
  assert(!validateSignup("Sam","sam@gmail.com","secret1",false,"Sam Smith","2012-01-15").ok, "signup requires agree checkbox");
  assert(!validateSignup("S","bad","123",true,"Sam Smith","2012-01-15").ok, "signup rejects short username/email/password");
  const merged = mergeProgress({xp:100,done:{a:true},code:{x:"local"},files:[{id:"f1",updated:5,content:"new"}]},
                               {xp:250,done:{b:true},code:{y:"cloud"},files:[{id:"f1",updated:1,content:"old"},{id:"f2",updated:1}]});
  assert(merged.xp===250 && merged.done.a && merged.done.b && merged.code.x && merged.code.y, "merge xp max + union done/code");
  assert(merged.files.length===2 && merged.files.find(f=>f.id==="f1").content==="new", "merge files newest wins");
  const enc = encodeCodingUser({username:"Sam",email:"s@e.com",xp:42,done:{a:true},agreedAt:123,termsVersion:TERMS_VERSION,createdAt:1,updatedAt:2});
  assert(Object.keys(enc.fields).sort().join(",")==="agreedAt,avatar,avatarUpdatedAt,banReason,banned,bannedAt,bio,birthday,codeJson,color,createdAt,doneJson,email,emailVerified,filesJson,fullName,helpJson,playgroundJson,projectsCount,quizJson,strikes,termsVersion,updatedAt,username,xp","codingUser encode exact rule fields");
  const dec = decodeCodingUser({name:"projects/blox-b273c/databases/(default)/documents/codingUsers/uid1",fields:enc.fields});
  assert(dec.uid==="uid1" && dec.username==="Sam" && dec.xp===42 && dec.done.a && dec.agreedAt===123, "codingUser decode round-trip incl agreement");
  const s1 = statusSummary(null,null,400);
  assert(s1.registeredUsers===null && s1.projectsHosted===null && s1.lessons===400 && s1.server==="not available yet","status honest when no data");
  const s2 = statusSummary({registeredUsers:12},3,400);
  assert(s2.registeredUsers===12 && s2.projectsHosted===3 && s2.server==="online","status real counts");
  assert(parseRouteHash("#/status").name==="status" && parseRouteHash("#/account").name==="account"
      && parseRouteHash("#/privacy").name==="privacy" && parseRouteHash("#/terms").name==="terms","routes status/account/legal");
  const statusPage = fs.readFileSync(path.join(pub,"status","index.html"),"utf8");
  assert(statusPage.includes("../#/status"), "/status page redirects to app status");
  const rules = fs.readFileSync(path.join(dir,"firestore-coding-projects.rules.txt"),"utf8");
  assert(rules.includes("match /codingUsers/{uid}") && rules.includes("request.auth.uid == uid")
      && rules.includes("match /codingStatus/{docId}") && rules.includes("allow write: if false"),"rules own-only users + read-only status");
})();


// ---- v2.9.0 AI support helper (built-in, honest, BYO key) ----
(function supportTests() {
  for (const needle of ["support-btn","support-panel","AI Support","CodeQuest Support","Built-in helper",
                        "supportAnswer","supportDiscordUrl","SUPPORT_DISCORD_INVITE","validateAiKey",
                        "codingPlatformAiKey","generativelanguage.googleapis.com","api.openai.com",
                        "stored only in this browser","Not a live person","CodeQuest Discord"])
    assert(html.includes(needle) || extract.includes(needle), "support UI: " + needle);
  assert(SUPPORT_DISCORD_INVITE === "https://discord.gg/VFmaDu8hnv" && supportDiscordUrl() === SUPPORT_DISCORD_INVITE, "CodeQuest discord invite set");
  assert(supportSuggestions().length >= 4, "support suggestion chips");
  const curve = supportAnswer("how do i curve stuff again", LESSONS);
  assert(curve.text.includes("border-radius"), "support: curve corners -> border-radius");
  assert(supportAnswer("explain loops please", LESSONS).text.toLowerCase().includes("loop"), "support: loops");
  assert(supportAnswer("SyntaxError: unexpected token", LESSONS).text.includes("SyntaxError"), "support: syntax error explained");
  assert(supportAnswer("NameError: coins is not defined", LESSONS).text.includes("spelling"), "support: name error explained");
  assert(supportAnswer("forgot my password", LESSONS).nav === "account", "support: password -> account");
  assert(supportAnswer("how do i publish my project", LESSONS).nav === "projects", "support: publish -> projects");
  assert(supportAnswer("is it free or does it cost money", LESSONS).text.includes("free"), "support: free, no subscription");
  const fb = supportAnswer("what is the capital of mars zqxjkv", LESSONS);
  assert(fb.topic === "fallback" && fb.discord === true && fb.text.includes("built-in helper"), "support: honest fallback + discord");
  assert(!validateAiKey("gemini", "").ok && !validateAiKey("gemini", "short").ok, "BYO key validation rejects empty/short");
  assert(validateAiKey("gemini", "AIzaSyExampleKey1234567890abcd").ok, "BYO key validation accepts plausible key");
  assert(!validateAiKey("unknown", "AIzaSyExampleKey1234567890abcd").ok, "BYO key validation rejects unknown provider");
  assert(!/sk-[A-Za-z0-9]{20,}/.test(extract), "no embedded AI API key in page");
})();


// ---- v2.9.0 account required to host + discord ----
(function hostGateTests(){
  assert(canHostProjects(null)===false && canHostProjects({})===false && canHostProjects({uid:"x"})===false && canHostProjects({uid:"x",emailVerified:true})===true,"guest/unverified cannot host, verified account can");
  assert(publishGateText().includes("free account with a verified email to host"),"gate text");
  for(const n of ["Sign up / Log in to host","Hosting as","authorUid","https://discord.gg/VFmaDu8hnv","CodeQuest Discord"])
    assert(html.includes(n)||extract.includes(n),"host gate/discord: "+n);
  const enc2=encodeFirestoreProject({title:"T",author:"Bob",authorUid:"uid9",description:"",type:"web",code:"x",createdAt:1});
  assert(enc2.fields.authorUid.stringValue==="uid9","encode authorUid");
  assert(decodeFirestoreDoc({name:"a/b/p1",fields:enc2.fields}).authorUid==="uid9","decode authorUid");
  const rules2=require("fs").readFileSync(require("path").join(dir,"firestore-coding-projects.rules.txt"),"utf8");
  assert(rules2.includes("authorUid == request.auth.uid")&&rules2.includes("request.auth != null"),"rules require auth+authorUid");
})();

// ---- v2.9.0 compact mobile ----
(function mobileTests(){
  assert(isCompactMobile(390)===true && isCompactMobile(700)===true && isCompactMobile(701)===false && isCompactMobile(0)===false,"isCompactMobile breakpoint");
  for(const n of ['id="bottom-nav"','data-bottom-nav="lessons"','data-bottom-nav="projects"','data-bottom-nav="playground"','data-bottom-nav="files"','data-bottom-nav="account"','@media (max-width:700px)','overflow-x:clip','env(safe-area-inset-bottom)','min-height:44px','min-height:52px','grid-template-columns:1fr','font-size:16px','currentDevice.layout!=="phone"','body.fs-on #bottom-nav'])
    assert(html.includes(n)||extract.includes(n),"mobile: "+n);
  assert((html.match(/data-bottom-nav=/g)||[]).length===5,"bottom nav has 5 destinations (no Home)");
})();

// ---- v2.9.0 hints + solutions ----
(function hintSolutionTests(){
  const lesson=LESSONS[0];
  const hints=lessonHints(lesson);
  assert(hints.length===2 && hints[0].title.includes("Hint 1") && hints[1].title.includes("Hint 2"),"two progressive hints");
  assert(hints[0].text===lesson.hint,"hint1 is the concept hint");
  assert(hints[1].text.includes("Your finished code needs:") && hints[1].text.includes(lesson.solution.split("\n")[0]),"hint2 near-code skeleton + checks");
  assert(!hints[1].text.includes(lesson.solution),"hint2 is not the full solution");
  for(const l of LESSONS){const h=lessonHints(l);assert(h[0].text&&h[1].text,"hints for "+l.id);}
  const expl=solutionExplanation(lesson);
  assert(expl.startsWith("Why it works:") && expl.includes("passes every check") && expl.includes("how you learn it"),"solution explanation why it works");
  assert(xpForLesson(lesson,null,false)===lesson.xp,"full XP no solution");
  assert(xpForLesson(lesson,{hints:2,solution:false},false)===lesson.xp,"hints cost no XP");
  assert(xpForLesson(lesson,{hints:0,solution:true},false)===Math.ceil(lesson.xp/2),"half XP if solution viewed first");
  assert(xpForLesson(lesson,{solution:true},true)===0,"already done earns 0 again");
  let m=recordHelp({},lesson.id,"hint");assert(m[lesson.id].hints===1&&!m[lesson.id].solution,"record hint1");
  m=recordHelp(m,lesson.id,"hint");m=recordHelp(m,lesson.id,"hint");assert(m[lesson.id].hints===2,"hints cap at 2");
  m=recordHelp(m,lesson.id,"solution");assert(m[lesson.id].solution===true,"record solution viewed");
  const merged=mergeHelp({a:{hints:1,solution:false}},{a:{hints:2,solution:true},b:{hints:0,solution:true}});
  assert(merged.a.hints===2&&merged.a.solution&&merged.b.solution,"mergeHelp max hints OR solution");
  const encH=encodeCodingUser({username:"Sam",email:"s@e.com",xp:1,help:m,agreedAt:1,createdAt:1,updatedAt:2});
  assert(JSON.parse(encH.fields.helpJson.stringValue)[lesson.id].solution===true,"encode helpJson");
  assert(decodeCodingUser({name:"x/y/u1",fields:encH.fields}).help[lesson.id].hints===2,"decode helpJson");
  const mp=mergeProgress({xp:10,help:{a:{hints:1,solution:false}}},{xp:5,help:{a:{hints:0,solution:true}}});
  assert(mp.help.a.hints===1&&mp.help.a.solution===true,"mergeProgress carries help");
  for(const n of ["Hint 1","Hint 2","Show solution","Copy solution","Try it in editor","Hide solution","solution-explain","hints are free","half XP","lessonHints","xpForLesson","recordHelp"])
    assert(html.includes(n)||extract.includes(n),"hint/solution UI: "+n);
  const rulesH=require("fs").readFileSync(require("path").join(dir,"firestore-coding-projects.rules.txt"),"utf8");
  assert(rulesH.includes("'helpJson'"),"rules allow helpJson");
})();

// ---- v2.13.0 chess colors / starting position (Jeffery: black pawns on White's side) ----
(function chessColorTests(){
  const START_FEN="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  assert(CHESS_START_FEN===START_FEN,"chess start FEN exact");
  const b=chessStartBoard();
  assert(boardToFen(b)===START_FEN,"boardToFen(start) === start FEN");
  assert(boardToFen(b,"b")===START_FEN.replace(" w "," b "),"boardToFen black to move");
  const rows=b.map(r=>r.map(x=>x||".").join(""));
  assert(rows[0]==="rnbqkbnr" && rows[1]==="pppppppp","black back rank rank8 + black pawns rank7 (top)");
  assert(rows[6]==="PPPPPPPP" && rows[7]==="RNBQKBNR","white pawns rank2 + white back rank rank1 (bottom)");
  assert(rows.slice(2,6).every(r=>r==="........"),"ranks 6-3 empty at start");
  assert(b[7][3]==="Q" && b[7][4]==="K" && b[0][3]==="q" && b[0][4]==="k","queens d1/d8, kings e1/e8");
  assert(b.flat().filter(p=>p==="P").length===8 && b.flat().filter(p=>p==="p").length===8,"8 white pawns + 8 black pawns");
  assert(b[6].every(p=>p==="P") && b[1].every(p=>p==="p"),"pawn rows are the right color on the right side");
  // SVG pieces, NO unicode chess glyphs (iPhone renders glyphs black)
  for(const p of "KQRBNPkqrbnp"){
    const svg=pieceSvg(p);
    assert(svg.startsWith("<svg") && svg.includes("<path") && svg.includes('viewBox="0 0 45 45"'),"inline SVG piece "+p);
    assert(PIECE_PATHS[p.toLowerCase()].length>=1,"SVG paths for "+p);
  }
  assert(pieceSvg("P").includes('fill="#ffffff"') && pieceSvg("P").includes('stroke="#111111"'),"white pawn SVG white fill dark stroke");
  assert(pieceSvg("p").includes('fill="#111111"') && pieceSvg("p").includes('stroke="#f8fafc"'),"black pawn SVG black fill light stroke");
  assert(pieceSvg("Q").includes("White Queen") && pieceSvg("q").includes("Black Queen"),"SVG aria labels");
  assert(!/\\u265[0-9A-Fa-f]/.test(extract),"no unicode chess glyph escapes in page script");
  assert(!/[\u2654-\u265F]/.test(extract),"no literal chess glyphs in page script");
  assert(!extract.includes("pieceGlyph") && !extract.includes("strokeText(glyph"),"board rendering uses no glyph text");
  for(const p of "KQRBNP")assert(pieceColors(p).fill==="#ffffff"&&pieceColors(p).stroke==="#111111","white colors "+p);
  for(const p of "kqrbnp")assert(pieceColors(p).fill==="#111111"&&pieceColors(p).stroke==="#f8fafc","black colors "+p);
  for(const n of ["drawChessPiece(ctx,p,c*40+3,r*40+3,34)","new Path2D(d)","pieceSvg","PIECE_PATHS","abcdefgh","String(8-r)","CHESS_START_FEN"])
    assert(extract.includes(n),"renderBoard SVG chess: "+n);
  // Every 8x8 board literal in every chess lesson starter/solution is the start position
  let boardsChecked=0;
  for(const l of LESSONS.filter(x=>x.track==="chess")){
    for(const code of [l.starter,l.solution]){
      const re=/\[\s*((?:\[[^\]]*\]\s*,?\s*){8})\]/g;let m;
      while((m=re.exec(code))!==null){
        let board;try{board=eval("["+m[1]+"]");}catch(e){continue;}
        if(board.length!==8||!board.every(r=>Array.isArray(r)&&r.length===8))continue;
        boardsChecked++;
        assert(boardToFen(board)===START_FEN,l.id+" board literal is start FEN (white bottom, black top)");
      }
    }
  }
  assert(boardsChecked>=100,"checked chess lesson boards ("+boardsChecked+")");
  // Playground chess starter: black rows first in code, white pawn row before white back rank
  const pg=extract.slice(extract.indexOf("chess:\"let board"));
  assert(pg.indexOf('\\"p\\",\\"p\\"')>-1 && pg.indexOf('\\"p\\",\\"p\\"')<pg.indexOf('\\"P\\",\\"P\\"') &&
         pg.indexOf('\\"P\\",\\"P\\"')<pg.indexOf('\\"R\\",\\"N\\",\\"B\\",\\"Q\\",\\"K\\"'),
    "playground chess starter: black top, white pawns rank2, white back rank rank1");
})();

chessPlayTest().then(() => {
  console.log(failures === 0 ? "\nALL TESTS PASSED" : "\n" + failures + " FAILURES");
  process.exit(failures === 0 ? 0 : 1);
}).catch(e => { console.log("FAIL: chess play test threw", e); process.exit(1); });


// ---- v2.13.0 verified email + own profile (username click -> profile) ----
(function emailProfileTests(){
  assert(validateEmail("you@gmail.com").ok && validateEmail("  You@Gmail.COM ").clean==="you@gmail.com","real email ok + cleaned");
  assert(!validateEmail("").ok && validateEmail("").error.includes("required"),"email required");
  for(const bad of ["x@mailinator.com","x@tempmail.com","x@yopmail.com","x@example.com","x@test.com","x@fake.com","notanemail","a@b","a b@gmail.com","x@site.local","x@site.test"])
    assert(!validateEmail(bad).ok && isDisposableEmail(bad),"fake/disposable/bad email blocked: "+bad);
  assert(DISPOSABLE_EMAIL_DOMAINS.includes("mailinator.com"),"disposable blocklist present");
  assert(!validateSignup("Sam","","secret1",true,"Sam Smith","2012-01-15").ok,"signup email required");
  assert(!validateSignup("Sam","sam@mailinator.com","secret1",true,"Sam Smith","2012-01-15").ok,"signup disposable email blocked");
  assert(!validateSignup("Sam Smith","sam@gmail.com","secret1",true,"Sam Smith","2012-01-15").ok,"username profile-link charset");
  assert(publishGateText().includes("verified email"),"gate text verified email");
  assert(publishGateText({uid:"x"}).includes("Verify your email to host"),"gate text unverified");
  for(const n of ["VERIFY_EMAIL","sendVerificationEmail","checkEmailVerified","Resend verification email","I verified - check again",
                  "Verify your email to host projects","Only clicking that link proves","No fake emails","emailVerified",
                  "showProfile","profileHash","#/user/","authorLinkHtml","data-user-link","openMyProfileOrAccount",
                  "View your profile","Edit profile / account","Copy profile link","acct-bio","acct-color","codingProfiles/",
                  "profile-avatar","profileBadges","Email verified"])
    assert(html.includes(n)||extract.includes(n),"email/profile UI: "+n);
  // username click -> profile wiring: header + bottom nav both call openMyProfileOrAccount
  assert((extract.match(/openMyProfileOrAccount\(\)/g)||[]).length>=3,"header+bottom username click opens profile");
  assert(profileHash("Sam_1")==="#/user/Sam_1" && parseProfileHash("#/user/Sam_1")==="Sam_1","profile hash round-trip");
  const r=parseRouteHash("#/user/Sam_1"); assert(r.name==="user"&&r.username==="Sam_1","route user profile");
  assert(PROFILE_COLORS.includes(avatarColor("Sam")) && avatarColor("Sam")===avatarColor("Sam"),"avatar color deterministic");
  assert(validateBio("hi").ok && !validateBio("x".repeat(201)).ok,"bio limit 200");
  const badges=profileBadges({xp:2970000,lessonsDone:400,projectsCount:5,emailVerified:true});
  for(const b of ["Verified email","All 400 lessons","Level 100","5 projects hosted"])assert(badges.includes(b),"badge "+b);
  assert(profileBadges({}).length===0,"no badges empty profile");
  const encP=encodeCodingProfile({username:"Sam",uid:"u1",bio:"hi",color:"#38bdf8",xp:42,lessonsDone:3,projectsCount:1,emailVerified:true,joinedAt:5,updatedAt:6});
  assert(Object.keys(encP.fields).sort().join(",")==="avatar,avatarUpdatedAt,banned,bio,color,emailVerified,joinedAt,lessonsDone,projectsCount,uid,updatedAt,username,xp","profile encode exact rule fields (no email)");
  const decP=decodeCodingProfile({name:"x/codingProfiles/sam",fields:encP.fields});
  assert(decP.username==="Sam"&&decP.uid==="u1"&&decP.xp===42&&decP.emailVerified===true&&decP.bio==="hi","profile decode round-trip");
  const rulesP=require("fs").readFileSync(require("path").join(dir,"firestore-coding-projects.rules.txt"),"utf8");
  assert(rulesP.includes("match /codingProfiles/{usernameLower}")&&rulesP.includes("request.auth.token.email_verified == true")
      &&rulesP.includes("'bio','color','avatar','avatarUpdatedAt'"),"rules verified-email hosting + public profiles");
})();


// ---- v2.13.0 moderation detection + strikes/bans + Terms ----
(function moderationTests(){
  // clean text passes, incl. Scunthorpe-style false positives
  for(const ok of ["Sam","QuestFan","class clown","hello world","my password game","assassin creed fan","grape game","cocktail maker","shiitake mushroom","Chess Master 99"])
    assert(moderateText(ok,"username").ok,"clean passes: "+ok);
  // inappropriate blocked: plain, leetspeak, spaced, dotted, repeated letters
  for(const bad of ["fuckyou","f4ck","f u c k","f.u.c.k","fuuuck","sh1t","b1tch","n1gger","pornking","sexbot","admin","Owner","codequest123"])
    assert(!moderateText(bad,"username").ok,"inappropriate/reserved username blocked: "+bad);
  assert(moderateText("admin","username").category==="impersonation","impersonation username category");
  assert(moderateText("fuck","title").message.includes("breaks the rules") && moderateText("fuck","title").message.includes("banned"),"plain block message + ban warning");
  assert(normalizeModerationText("f.u.c.k").squashed==="fuck","normalization joins dotted letters");
  assert(normalizeModerationText("F4CK").words.join("")==="fack","leetspeak normalized");
  assert(!moderateFields({title:"cool game",description:"fuck this"}).ok,"moderateFields catches description");
  assert(moderateFields({title:"cool game",description:"fun chess"}).ok,"moderateFields clean");
  // wired into signup / bio / project validation
  assert(!validateSignup("fuckyou","sam@gmail.com","secret1",true,"Sam Smith","2012-01-15").ok,"signup inappropriate username blocked");
  assert(!validateSignup("admin","sam@gmail.com","secret1",true,"Sam Smith","2012-01-15").ok,"signup reserved username blocked");
  assert(validateSignup("Sam","sam@gmail.com","secret1",true,"Sam Smith","2012-01-15").ok,"signup clean username ok");
  assert(!validateBio("fuck off").ok && validateBio("I make games").ok,"bio moderation");
  assert(!validateProjectInput({title:"fuck game",author:"Sam",type:"web",code:"x"}).ok,"project title moderation");
  assert(!validateProjectInput({title:"Game",author:"Sam",description:"send nudes",type:"web",code:"x"}).ok,"project description moderation");
  assert(validateProjectInput({title:"Class Game",author:"Sam",description:"hello",type:"web",code:"x"}).ok,"project clean title/desc ok");
  // strikes -> ban at limit
  assert(BAN_STRIKE_LIMIT===3,"strike limit 3");
  let u={username:"Sam",strikes:0,banned:false};
  u=applyStrike(u,"bad title",1000); assert(u.strikes===1 && !u.banned,"strike 1 warning");
  u=applyStrike(u,"bad title",2000); assert(u.strikes===2 && !u.banned,"strike 2 warning");
  u=applyStrike(u,"bad title",3000); assert(u.strikes===3 && u.banned && u.bannedAt===3000 && isBanned(u),"strike 3 = banned");
  assert(!isBanned(null) && !isBanned({}) && isBanned({banned:true}),"isBanned");
  // banned cannot host; gate text explains + appeal
  assert(canHostProjects({uid:"x",emailVerified:true},{banned:true})===false,"banned cannot host");
  assert(canHostProjects({uid:"x",emailVerified:true,banned:true})===false,"banned auth cannot host");
  assert(canHostProjects({uid:"x",emailVerified:true},{banned:false})===true,"not banned verified can host");
  assert(publishGateText({uid:"x",emailVerified:true},{banned:true}).includes("banned") && publishGateText({uid:"x"},{banned:true}).includes("discord.gg/VFmaDu8hnv"),"banned gate text + appeal discord");
  // encode/decode strikes/ban + report
  const encU=encodeCodingUser({username:"Sam",email:"s@e.com",xp:1,strikes:3,banned:true,banReason:"rules",bannedAt:99,agreedAt:1,createdAt:1,updatedAt:2});
  const decU=decodeCodingUser({name:"x/codingUsers/u1",fields:encU.fields});
  assert(decU.strikes===3 && decU.banned===true && decU.banReason==="rules" && decU.bannedAt===99,"user strikes/ban round-trip");
  const encB=encodeCodingProfile({username:"Sam",uid:"u1",banned:true});
  assert(decodeCodingProfile({name:"x/codingProfiles/sam",fields:encB.fields}).banned===true,"profile banned round-trip");
  const rep1=encodeModerationReport({reporterUid:"u2",targetType:"profile",targetId:"sam",targetUsername:"Sam",reason:"bad bio",createdAt:5});
  assert(rep1.fields.reporterUid.stringValue==="u2" && rep1.fields.targetType.stringValue==="profile","report encode");
  // UI + Terms + support
  for(const n of ["moderateText","applyStrike","adminSetBan","checkAdmin","codingAdmins","codingReports","Report profile",
                  "Ban account (admin)","Admin: ban / unban","Your account is banned","strikes","built-in detection",
                  "Rules, detection and bans","false positive","appeal","evade a ban","not a hosted AI"])
    assert(html.includes(n)||extract.includes(n),"moderation UI/terms: "+n);
  assert(supportAnswer("why was I banned",LESSONS).text.includes("strike"),"support explains bans/strikes");
  const rulesM=require("fs").readFileSync(require("path").join(dir,"firestore-coding-projects.rules.txt"),"utf8");
  for(const n of ["match /codingAdmins/{uid}","match /codingReports/{reportId}","isCodingAdmin()",
                  "data.get('banned', false) == false","'strikes','banned','banReason','bannedAt'"])
    assert(rulesM.includes(n),"rules moderation: "+n);
})();

// ---- v2.13.0 account recovery: private name + birthday ----
(function(){
  const now=Date.UTC(2026,11,28);
  assert(validateFullName("Sam Smith").ok && validateFullName("  Sam   Smith ").clean==="Sam Smith","full name ok/clean");
  assert(!validateFullName("").ok && !validateFullName("S").ok && !validateFullName("Sam123").ok,"full name required/letters");
  assert(validateBirthday("2012-01-15",now).ok,"birthday ok");
  assert(!validateBirthday("",now).ok && !validateBirthday("2012-02-30",now).ok && !validateBirthday("2999-01-01",now).ok && !validateBirthday("15/01/2012",now).ok,"birthday required/real/past/format");
  assert(validateSignup("Sam","sam@gmail.com","secret1",true,"Sam Smith","2012-01-15").ok,"signup with private name+birthday ok");
  assert(!validateSignup("Sam","sam@gmail.com","secret1",true,"","2012-01-15").ok,"signup name required");
  assert(!validateSignup("Sam","sam@gmail.com","secret1",true,"Sam Smith","").ok,"signup birthday required");
  const clean=validateSignup("Sam","sam@gmail.com","secret1",true,"Sam Smith","2012-01-15").clean;
  assert(clean.fullName==="Sam Smith" && clean.birthday==="2012-01-15","signup clean private fields");
  // private encode in codingUsers, never in profile
  const enc=encodeCodingUser({username:"Sam",email:"s@e.com",fullName:"Sam Smith",birthday:"2012-01-15",xp:1,agreedAt:1,createdAt:now,updatedAt:2});
  const dec=decodeCodingUser({name:"x/codingUsers/u1",fields:enc.fields});
  assert(dec.fullName==="Sam Smith" && dec.birthday==="2012-01-15","private name/birthday round-trip codingUsers");
  const prof=encodeCodingProfile({username:"Sam",uid:"u1",fullName:"Sam Smith",birthday:"2012-01-15",email:"s@e.com"});
  assert(!("fullName" in prof.fields) && !("birthday" in prof.fields) && !("email" in prof.fields),"profile never contains name/birthday/email");
  // recovery validation + match + generic + rate limit
  const rec={email:"sam@gmail.com",createdDate:"2026-12-28",fullName:"Sam Smith",birthday:"2012-01-15"};
  assert(validateRecovery(rec,now+86400000).ok,"recovery input valid");
  assert(!validateRecovery({email:"sam@gmail.com",createdDate:"",fullName:"Sam Smith",birthday:"2012-01-15"},now).ok,"recovery creation date required");
  assert(!validateRecovery({email:"bad",createdDate:"2026-12-28",fullName:"",birthday:""},now).ok,"recovery all fields required");
  const stored={email:"sam@gmail.com",fullName:"Sam Smith",birthday:"2012-01-15",createdAt:new Date(2026,11,28,12).getTime()};
  assert(formatAccountDate(stored.createdAt)==="2026-12-28","formatAccountDate");
  assert(matchRecoveryDetails(stored,rec),"recovery details match");
  assert(matchRecoveryDetails(stored,Object.assign({},rec,{fullName:" sam  smith "})),"recovery name normalized");
  assert(!matchRecoveryDetails(stored,Object.assign({},rec,{birthday:"2012-01-16"})),"recovery wrong birthday no match");
  assert(!matchRecoveryDetails(stored,Object.assign({},rec,{createdDate:"2026-12-27"})),"recovery wrong creation date no match");
  assert(!matchRecoveryDetails(null,rec),"recovery no stored no match");
  const gen=recoveryGenericMessage();
  assert(gen.includes("If an account matches that email") && gen.includes("never say whether an account exists"),"generic no-leak message");
  assert(recoveryRateLimit(0,now).ok && !recoveryRateLimit(now,now+1000).ok && recoveryRateLimit(now,now+RECOVERY_COOLDOWN_MS).ok,"recovery rate limit 60s");
  assert(parseRouteHash("#/recover").name==="recover","recover route");
  for(const n of ["showRecover","#/recover","rc-email","rc-created","rc-fullname","rc-birthday","su-fullname","su-birthday",
                  "Account created:","remember this date","private information","never shown on your profile",
                  "Recover your account","Date you set up the account","rate limit","Account recovery"])
    assert(html.includes(n)||extract.includes(n),"recovery UI/terms: "+n);
  assert(supportAnswer("I am locked out, recover my account",LESSONS).text.includes("#/recover"),"support explains recovery");
  const rulesR=require("fs").readFileSync(require("path").join(dir,"firestore-coding-projects.rules.txt"),"utf8");
  for(const n of ["'fullName','birthday'","v2.13.0: account recovery","NEVER in","generic"])
    assert(rulesR.includes(n),"rules recovery: "+n);
})();
// ---- v2.15.0 impersonation ban + Codequest owner shield ----
assert(OWNER_USERNAME === "codequest", "owner username codequest");
for (const okName of ["Codequest", "codequest", "CODEQUEST", "CodeQuest"])
  assert(moderateText(okName, "username").ok, "exact owner name claimable: " + okName);
assert(validateSignup("Codequest", "jeffloftin11@gmail.com", "password123", true, "Jeffery Loftin", "2012-01-15").ok, "signup as Codequest passes validation");
for (const badName of ["codequest123", "xXCodequestXx", "c0dequest", "code-quest", "code quest", "thecodequest", "officialcodequest",
  "admin", "xXAdminXx", "adm1n", "owner", "the.owner", "0wner", "moderator", "mod", "modteam", "realmod",
  "staff_joe", "official", "0fficial", "support", "supportteam", "system", "codingplatform", "jeffery", "lucy2"])
  assert(!moderateText(badName, "username").ok && usernameImpersonation(badName), "impersonation blocked: " + badName);
for (const cleanName of ["modelcoder", "modernart", "modestmouse", "classhero", "hellocoder", "downer99", "questcoder", "codefan"])
  assert(moderateText(cleanName, "username").ok, "clean name passes: " + cleanName);
assert(isOwnerUsername("Codequest") && !isOwnerUsername("codequest123"), "owner check exact only");
const shield = ownerBadgeHtml("Codequest");
assert(shield.includes("owner-shield") && shield.includes("<svg") && shield.includes("&lt;/&gt;"), "shield badge with </> inside");
assert(ownerBadgeHtml("someoneelse") === "", "no shield for others");
assert(usernameHtml("Codequest").includes("owner-shield"), "usernameHtml adds shield");
assert(html.includes("owner-shield") && extract.includes("usernameHtml(name)"), "shield wired in author links/profile");
assert(html.includes("pretend to be staff or the owner"), "Terms impersonation ban");
console.log("impersonation/shield checks done");
// ---- v2.15.0 fullscreen projects only ----
for (const gone of ["nav-fullscreen","lesson-fs-btn","pg-fs-btn","files-fs-btn","auto-fs-toggle","autoFullscreen","Auto-fullscreen"])
  assert(!html.includes(gone) && !extract.includes(gone), "no fullscreen outside projects: " + gone);
assert(html.includes("proj-fs-btn") || extract.includes("proj-fs-btn"), "project fullscreen button kept");
assert(extract.includes('target.id==="proj-work"'), "toggle guard projects only");
assert(supportAnswer("how do i fullscreen").text.includes("only on projects"), "support says fullscreen only on projects");
// ---- v2.16.0 hamburger menu ----
for (const needle of ["menu-btn","menu-drawer","menu-backdrop","menu-user","menu-close",
                      "menu-login","menu-logout",'data-menu-item="profile"','data-menu-item="settings"',
                      'data-menu-item="status"','data-menu-item="terms"','data-menu-item="privacy"',
                      'data-menu-item="discord"','data-menu-item="support"','data-menu-item="login"',
                      'data-menu-item="logout"',"&#9776;",'aria-controls="menu-drawer"',"initMenu"])
  assert(html.includes(needle) || extract.includes(needle), "hamburger menu: " + needle);
assert(extract.includes('e.key==="Escape"') && extract.includes("backdrop.addEventListener"),
       "menu closes on Esc + backdrop tap");
const guestMenu = api.hamburgerMenuItems(false, "");
assert(guestMenu.username === "Guest" && guestMenu.items.includes("login") &&
       !guestMenu.items.includes("logout") && !guestMenu.ownerShield, "guest menu: login, no logout/shield");
for (const it of ["profile","settings","status","terms","privacy","discord","support"])
  assert(guestMenu.items.includes(it), "menu has " + it);
const ownerMenu = api.hamburgerMenuItems(true, "Codequest");
assert(ownerMenu.items.includes("logout") && !ownerMenu.items.includes("login") &&
       ownerMenu.ownerShield && ownerMenu.username === "Codequest", "Codequest menu: logout + shield");
assert(!api.hamburgerMenuItems(true, "coder123").ownerShield, "no shield for normal user");

// ---- v2.17.0 goal glitch levelup ----
assert(api.XP_PER_LESSON === 1000 && api.XP_PER_LEVEL === 30000, "1000 XP/lesson, 30,000 XP/level");
assert(LESSONS.every(l => l.xp === 1000), "every lesson 1000 XP");
assert(api.xpForLesson(LESSONS[0], {solution:true}, false) === 500, "solution peek = 500 XP");
assert(api.xpIntoLevel(30080) === 80, "xp into level");
const lu = api.levelUpInfo(29990, 30070);
assert(lu.leveledUp && lu.from === 1 && lu.to === 2 && !lu.glitch, "level up info");
assert(api.levelUpInfo(2969990, 2970070).glitch, "level 100 glitch flag");
assert(!api.levelUpInfo(100, 180).leveledUp, "no level up same level");
for (const needle of ["goal-form","goal-type","goal-purpose","goal-experience","goal-text",
  "goal-section","world2-section","levelup-overlay","levelup-close","prefers-reduced-motion",
  "Practice again (0 XP)","30,000 XP","NEW LESSONS","What do you want to make?"])
  assert(html.includes(needle) || extract.includes(needle), "goal/glitch/levelup: " + needle);
const path1 = api.buildGoalPath({type:"website",purpose:"Fan page",experience:"beginner",
  text:"fan site with leaderboard"}, LESSONS);
assert(path1.steps.length >= 15 && path1.steps[path1.steps.length-1].publish,
  "goal path ends with publish step");
assert(path1.steps.filter(x=>x.lessonId).every(x=>LESSONS.some(l=>l.id===x.lessonId)),
  "goal path lessons exist");
assert(path1.steps[0].track === "web", "website goal starts web track");
const path2 = api.buildGoalPath({type:"chess",experience:"advanced",text:"chess bot"}, LESSONS);
assert(path2.steps[0].track === "chess", "chess goal starts chess track");
const prog = api.goalPathProgress(path1, {[path1.steps[0].lessonId]:true});
assert(prog.done === 1 && prog.next && prog.percent > 0, "goal progress");
assert(api.validateGoal({type:"nope"}).goal.type === "website", "goal type fallback");
assert(api.GLITCH_LESSONS.length === 200, "200 glitch lessons");
for (const tr of ["web","python","game","chess","3d"])
  assert(api.GLITCH_LESSONS.filter(l=>l.track===tr).length === 40, "40 glitch " + tr);
assert(new Set(api.GLITCH_LESSONS.map(l=>l.id)).size === 200, "glitch ids unique");
assert(new Set(api.GLITCH_LESSONS.map(l=>l.title)).size === 200, "glitch titles unique");
assert(api.GLITCH_LESSONS.every(l=>l.xp===2000 && l.glitch && l.world===2), "World 2 lessons 2000 XP");
for (const lesson of api.GLITCH_LESSONS) {
  let output = lesson.solution;
  if (lesson.track === "python") {
    const res = runPython(lesson.solution);
    assert(!res.error, lesson.id + " python runs" + (res.error ? " " + res.error : ""));
    output = res.output;
  }
  const results = checkLesson(lesson, lesson.solution, output);
  assert(results.every(r=>r.ok), lesson.id + " solution passes: " +
    results.filter(r=>!r.ok).map(r=>r.label).join(","));
  assert(lesson.quiz.options.length === 4, lesson.id + " quiz");
}
assert(!api.glitchUnlocked(2969999) && api.glitchUnlocked(2970000), "glitch unlock level 100");
assert(api.findAnyLesson("glitch-web-1").glitch, "findAnyLesson glitch");
assert(parseRouteHash("#/goal").name === "goal" && parseRouteHash("#/glitch") === null,
  "goal route, no glitch teaser route");
// ---- v2.18.1 hidden admin panel ----
assert(api.adminPanelHash() === "#/adminpanelcodequest", "admin panel hash");
for (const h of ["#/adminpanelcodequest", "#adminpanelcodequest",
                 "#/adminpanelcodequest#404", "#/adminpanelcodequest/"])
  assert(api.isAdminPanelHash(h), "admin hash accepted " + h);
for (const h of ["#/admin", "#/adminpanel", "#/status", "#/projects", ""])
  assert(!api.isAdminPanelHash(h), "non-admin hash rejected " + h);
assert(api.parseRouteHash("#/adminpanelcodequest").name === "adminpanel", "admin route");
assert(api.parseRouteHash("#/adminpanelcodequest#404").name === "adminpanel", "admin route with 404 fragment");
assert(api.canAccessAdminPanel(true, "Codequest", false), "owner username can access");
assert(api.canAccessAdminPanel(true, "coder123", true), "codingAdmins admin can access");
assert(!api.canAccessAdminPanel(true, "coder123", false), "normal user blocked");
assert(!api.canAccessAdminPanel(false, "Codequest", true), "guest blocked");
assert(!api.canAccessAdminPanel(true, "codequest123", false), "lookalike blocked");
const rep = api.decodeModerationReport({name: "projects/x/documents/codingReports/abc",
  fields: {reporterUid: {stringValue: "u1"}, targetType: {stringValue: "project"},
    targetId: {stringValue: "p1"}, targetUsername: {stringValue: "bob"},
    reason: {stringValue: "spam"}, createdAt: {integerValue: "123"}}});
assert(rep.id === "abc" && rep.targetUsername === "bob" && rep.createdAt === 123, "report decode");
const users = [{username: "Alice"}, {username: "bob"}, {username: "alicia"}];
assert(api.adminSearchUsers(users, "ali").length === 2, "user search filters");
assert(api.adminSearchUsers(users, "").length === 3, "user search empty = all");
assert(api.adminSearchUsers(users, "zzz").length === 0, "user search no match");
const sum = api.adminPanelSummary({registeredUsers: 5, projectsHosted: 2, reports: 1,
  profiles: 4, banned: 1, lessons: 400});
assert(sum.registeredUsers === 5 && sum.reports === 1 && sum.banned === 1, "admin summary");
assert(api.adminPanelSummary({}).registeredUsers === null, "admin summary honest null");
// PIN: hash only in code, lockout after max wrong tries
assert(extract.includes("ADMIN_PIN_HASH") && extract.includes("checkAdminPin") &&
       extract.includes("codequest-admin:"), "PIN salted hash comparison");
assert(!/ADMIN_PIN\s*=\s*"/.test(extract), "no plaintext PIN constant");
assert(api.ADMIN_PIN_MAX_TRIES === 5 && api.ADMIN_PIN_LOCKOUT_MS === 300000, "PIN lockout settings");
let pinState = {tries: 0, lockedUntil: 0};
for (let i = 0; i < 4; i++) pinState = api.adminPinAfterWrong(pinState.tries, 1000);
assert(!pinState.locked && pinState.tries === 4, "4 wrong PIN tries not locked yet");
pinState = api.adminPinAfterWrong(pinState.tries, 1000);
assert(pinState.locked && pinState.lockedUntil === 301000, "5th wrong PIN locks 5 minutes");
assert(api.adminPinLockout(pinState.tries, pinState.lockedUntil, 2000).locked, "lockout active");
assert(!api.adminPinLockout(pinState.tries, pinState.lockedUntil, 301001).locked, "lockout expires");
for (const needle of ["showAdminPanel", "renderAdminPin", "renderAdminPanel", "showNotFound",
                      "admin-user-search", "data-admin-ban", "data-admin-unban",
                      "data-admin-strikes", "data-admin-del-proj", "admin-reports-list",
                      "codingAdminPinTries"])
  assert(extract.includes(needle), "admin panel: " + needle);
// hidden: no nav/footer/menu link to the admin route in static HTML
const staticHtml = shell;
assert(!staticHtml.includes("adminpanelcodequest"), "admin route not linked in page HTML");
// ---- v2.18.1 admin route fix ----
assert(extract.includes('id="admin-checking"'), "admin gate shows checking state, not instant 404");
assert(extract.includes("Still checking your account"), "slow admin check keeps waiting, no owner 404");
assert(extract.includes("auth.username"), "username persisted on saved session for owner check");
assert(!/function showAdminPanel\(\)\{[^}]*<h1>404/.test(extract), "showAdminPanel does not paint 404 before auth check");
assert(extract.includes("if(!canAccessAdminPanel(!!auth,myUsername(),admin)){showNotFound();return;}"),
  "404 only after auth check settles");
// ---- v2.19.0 device detection + settings ----
(function deviceSettingsTests(){
  const d = api.detectDevice;
  assert(d({width:390,height:844,userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)",maxTouchPoints:5,pointerCoarse:true}).type==="phone","iPhone = phone");
  assert(d({width:844,height:390,userAgent:"iPhone",maxTouchPoints:5}).layout==="phone","iPhone landscape keeps phone layout");
  assert(d({width:820,height:1180,userAgent:"Mozilla/5.0 (iPad; CPU OS 17_0)",maxTouchPoints:5}).type==="tablet","iPad = tablet");
  assert(d({width:1180,height:820,platform:"MacIntel",maxTouchPoints:5,userAgent:"Macintosh"}).type==="tablet","iPad desktop UA = tablet");
  assert(d({width:800,height:1280,userAgent:"Mozilla/5.0 (Linux; Android 14; SM-X710)",maxTouchPoints:5}).type==="tablet","Android tablet");
  assert(d({width:412,height:915,userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel) Mobile",maxTouchPoints:5}).type==="phone","Android phone");
  assert(d({width:1440,height:900,userAgent:"Mozilla/5.0 (Windows NT 10.0)",maxTouchPoints:0}).type==="computer","Windows = computer");
  assert(d({width:1440,height:900,userAgent:"Windows"}).layout==="computer","computer layout wide");
  const narrow=d({width:600,height:800,userAgent:"Windows NT",maxTouchPoints:0});
  assert(narrow.type==="computer"&&narrow.layout==="phone","narrow computer window gets compact layout");
  assert(d({width:1024,height:768,maxTouchPoints:5,pointerCoarse:true}).layout==="tablet","touch 1024 = tablet layout");
  // settings normalize / theme
  assert(api.normalizeSettings({theme:"light",textSize:"large",deviceLayout:"tablet",sound:false,reduceMotion:true}).theme==="light","settings keep valid");
  assert(api.normalizeSettings({theme:"neon",textSize:"huge",deviceLayout:"watch"}).theme==="system","settings reject invalid");
  assert(api.normalizeSettings(null).deviceLayout==="auto"&&api.normalizeSettings(null).sound===true,"settings defaults");
  assert(api.resolveTheme("system",true)==="dark"&&api.resolveTheme("system",false)==="light","system theme follows device");
  assert(api.resolveTheme("light",true)==="light","light theme forced");
  const store={_:{},getItem(k){return this._[k]||null;},setItem(k,v){this._[k]=v;}};
  api.saveSettings({theme:"dark",textSize:"small",deviceLayout:"phone",sound:false,reduceMotion:true},store);
  const back=api.loadSettings(store);
  assert(back.theme==="dark"&&back.deviceLayout==="phone"&&back.sound===false,"settings save/load round-trip");
  assert(api.parseRouteHash("#/settings").name==="settings","settings route");
  for(const n of ["js/device.js","data-device-label","layout-phone","layout-tablet","layout-computer",
      "#bottom-nav{display:none}","body.layout-phone #bottom-nav","body.layout-tablet .split",
      "body.layout-computer main","data-theme=\"light\"","reduce-motion","text-large",
      "showSettings","set-theme","set-device","set-motion","set-sound",
      'action==="settings")goNav("settings")',"applyDeviceAndSettings","playUiSound"])
    assert(html.includes(n)||extract.includes(n)||css.includes(n),"device/settings: "+n);
  assert(!extract.includes('action==="settings"||action==="login")goNav("account")'),"Settings no longer opens profile/account");
  assert(css.includes("body.layout-phone #bottom-nav{display:grid"),"phone bottom nav styled in real stylesheet");
})();
// ---- v2.21.0 secret World 2 ----
(function world2Tests(){
  assert(!api.worldUnlocked(2969999) && api.worldUnlocked(2970000), "World 2 unlocks at Level 100");
  assert(api.normalizeWorld(2, 0) === 1, "World 2 forced back to 1 before Level 100");
  assert(api.normalizeWorld(2, 2970000) === 2 && api.normalizeWorld(1, 2970000) === 1,
    "world switch after unlock");
  assert(api.worldName(1) === "World 1" && api.worldName(2) === "World 2", "world names");
  const cross = api.levelUpInfo(2969990, 2970070);
  assert(cross.world2 && cross.glitch, "crossing 100 triggers transformation");
  assert(!api.levelUpInfo(2970000, 3000000).world2, "no re-transform after 100");
  assert(api.parseRouteHash("#/world/1").world === 1 && api.parseRouteHash("#/world/2").world === 2,
    "world routes");
  assert(api.parseRouteHash("#/glitch") === null, "no glitch route shown");
  // nothing spoils it before Level 100
  for (const spoiler of ["After Level 100: the Glitch version", "GLITCH MODE",
      "unlocks the glitched version", "Glitch locked", "200 Glitch lessons after",
      'name==="glitch"', '"#/glitch"'])
    assert(!extract.includes(spoiler) && !html.includes(spoiler), "no spoiler: " + spoiler);
  assert(!api.supportAnswer("what is glitch mode", LESSONS).text.toLowerCase().includes("glitch lessons"),
    "support does not spoil World 2");
  for (const n of ["world-switcher", "data-world", "World 1", "World 2", "world-transform",
      "playWorldTransform", "maybeTransformWorld", "setWorld", "currentWorld",
      "world2Seen", "body.world-2", "wt-shake", "NEW LESSONS"])
    assert(html.includes(n) || extract.includes(n) || css.includes(n), "world2: " + n);
  assert(html.includes('id="world-switcher" hidden'), "switcher hidden before unlock");
  assert(extract.includes('ws.hidden=top<2'), "switcher only shows unlocked worlds");
  assert(extract.includes('currentWorld()>=2?glitchHomeHtml()+goalHomeHtml():goalHomeHtml()'),
    "World 2 lessons only in World 2");
})();

// ---- v2.21.0 public/ + index.js server structure ----
(function structureTests(){
  const rootIndex = fs.readFileSync(path.join(dir, "index.html"), "utf8").replace(/\?v=2\.49/g, "");
  assert(!rootIndex.includes('location.replace("public/"'),
    "root index.html is the real shell, not a redirect into public/");
  const serverEntry = fs.readFileSync(path.join(dir, "index.js"), "utf8");
  assert(serverEntry.includes("http.createServer") && serverEntry.includes("process.env.PORT") === false,
    "index.js is the Node server entry");
  for (const f of ["server/config.js","server/mime.js","server/static.js","server/routes.js",
                   "package.json","render.yaml","Procfile",".gitignore",
                   "public/manifest.webmanifest","public/assets/coding-platform-logo.svg",
                   "public/status/index.html","public/adminpanelcodequest/index.html",
                   "status/index.html","adminpanelcodequest/index.html"])
    assert(fs.existsSync(path.join(dir, f)), "exists " + f);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  assert(pkg.main === "index.js" && pkg.scripts.start === "node index.js" && !pkg.dependencies,
    "package.json: main+start index.js, zero dependencies");
  const render = fs.readFileSync(path.join(dir, "render.yaml"), "utf8");
  assert(render.includes("startCommand: node index.js") && render.includes("healthCheckPath: /healthz"),
    "render.yaml starts index.js with /healthz");
  assert(scriptSrcs.length >= 50, "50+ js modules (" + scriptSrcs.length + ")");
  assert(scriptSrcs.filter(s => s.startsWith("js/lessons/")).length === 20,
    "lessons split 20 files (4 per track)");
  assert(scriptSrcs.filter(s => s.startsWith("js/app/")).length === 18,
    "app split into 18 files, no giant app.js");
  assert(!fs.existsSync(path.join(pub, "js/app.js")), "public/js/app.js gone (split)");
  const biggest = Math.max(...scriptSrcs.map(s => fs.statSync(path.join(pub, s)).size));
  assert(biggest < 90000, "biggest js file < 90KB (" + biggest + ")");
  const { resolvePublicFile } = require(path.join(dir, "server/static.js"));
  assert(resolvePublicFile("/../index.js") === null, "traversal outside public/ blocked");
  assert(resolvePublicFile("/index.html") !== null, "public index resolves");
  const { contentType } = require(path.join(dir, "server/mime.js"));
  assert(contentType("x.webmanifest").includes("manifest"), "webmanifest mime");
})();


// ---- v2.23.0 organized lessons + owner site themes ----
(function lessonsThemeTests(){
  // Lessons: tabs, one selected track, tier groups, nowrap XP badge
  for (const n of ["track-tabs","data-track-tab","selectedTrack","lessonsHtml",
      "lesson-panel","tier-group","lesson-grid","lesson-row","xp-badge",
      "data-clear-search","Search ","Beginner","Master"])
    assert(extract.includes(n) || css.includes(n), "organized lessons: " + n);
  assert(!extract.includes("data-track-toggle"), "no tall track columns toggle");
  assert(!extract.includes("lesson-track-filter"), "no track filter select (tabs instead)");
  assert(!extract.includes("openTracks"), "no openTracks column state");
  assert(extract.includes("l.xp.toLocaleString()+' XP</span>'"), "XP badge uses comma 1,000 XP");
  assert(css.includes(".xp-badge{flex:none;white-space:nowrap"), "XP badge never wraps");
  assert(css.includes("body.layout-computer .lesson-grid{grid-template-columns:repeat(3"),
    "computer lessons 3 columns");
  assert(css.includes("body.layout-tablet .lesson-grid{grid-template-columns:repeat(2"),
    "tablet lessons 2 columns");
  assert(css.includes("body.layout-phone .lesson-grid{grid-template-columns:1fr}"),
    "phone lessons 1 column");
  assert(shell.includes('href="css/lessons.css"'), "lessons.css linked");
  // Site themes: data, normalize, encode/decode, persistence helpers
  assert(shell.includes('href="css/site-themes.css"'), "site-themes.css linked");
  assert(shell.includes('src="js/site-theme.js"'), "site-theme.js loaded in head");
  const themes = api.SITE_THEMES;
  assert(Array.isArray(themes) && themes.length >= 15, "15+ site themes");
  for (const id of ["normal","spring","summer","fall","winter","newyear",
      "valentines","stpatricks","easter","earthday","july4","backtoschool",
      "halloween","thanksgiving","christmas","birthday"])
    assert(themes.some(t => t.id === id), "theme exists: " + id);
  assert(themes.filter(t => t.group === "Season").length === 4, "4 seasons");
  assert(themes.filter(t => t.group === "Holiday").length >= 10, "10+ holidays");
  for (const t of themes) {
    if (t.id === "normal") continue;
    assert(t.decor && t.dark && t.light && t.dark.accent && t.light.accent,
      "theme " + t.id + " has decor + dark/light colors");
  }
  assert(api.normalizeSiteTheme("christmas") === "christmas", "normalize keeps valid");
  assert(api.normalizeSiteTheme("nope") === "normal", "normalize rejects unknown");
  assert(api.normalizeSiteTheme(null) === "normal", "normalize null -> normal");
  const enc = api.encodeSiteThemeDoc("halloween", 123);
  assert(enc.fields.siteTheme.stringValue === "halloween"
      && enc.fields.themeUpdatedAt.integerValue === "123", "theme doc encode");
  assert(api.encodeSiteThemeDoc("bogus", 1).fields.siteTheme.stringValue === "normal",
    "theme doc encode normalizes");
  assert(api.decodeSiteThemeDoc(enc) === "halloween", "theme doc decode");
  assert(api.decodeSiteThemeDoc({fields:{}}) === null, "theme doc decode empty");
  assert(api.decodeSiteThemeDoc(null) === null, "theme doc decode null");
  const store = {v:{},getItem(k){return this.v[k]||null;},setItem(k,val){this.v[k]=val;}};
  assert(api.saveSiteTheme("winter", store) === "winter"
      && api.loadSiteTheme(store) === "winter", "theme local save/load");
  store.v[api.SITE_THEME_KEY] = "bogus";
  assert(api.loadSiteTheme(store) === "normal", "theme local load normalizes");
  // Admin picker: owner only, preview/apply/cancel, server save honest
  for (const n of ["adminThemeHtml","wireAdminTheme","data-theme-pick",
      "theme-apply","theme-cancel","Previewing","Apply theme for everyone",
      "Only the owner (Codequest) can change the site theme",
      "codingStatus/public?updateMask.fieldPaths=siteTheme",
      "Other visitors"])
    assert(extract.includes(n), "admin theme picker: " + n);
  assert(extract.includes("fetchSiteTheme"), "visitors fetch server theme");
  assert(css.includes("#site-decor"), "decorations css present");
  assert(css.includes("prefers-reduced-motion:reduce"), "decor respects reduced motion");
})();


// ---- v2.23.0 profile redesign + profile picture ----
(function profileTests(){
  assert(shell.includes('href="css/profile.css"'), "profile.css linked");
  for (const n of ["profile-banner","profile-avatar-wrap","profile-level-chip",
      "profile-stats","profile-badge","track-progress","owner-pill",
      "profile-xp","Projects by","No hosted projects yet"])
    assert(extract.includes(n) || css.includes(n), "profile redesign: " + n);
  assert(css.includes("body.layout-phone .profile-stats"), "phone profile stats");
  assert(css.includes("body.layout-tablet .profile-stats"), "tablet profile stats");
  // avatar validation + crop math
  const tiny = "data:image/jpeg;base64," + "A".repeat(100);
  assert(api.validateAvatarDataUrl(tiny).ok, "avatar data url ok");
  assert(api.validateAvatarDataUrl("").ok, "avatar empty ok (removed)");
  assert(!api.validateAvatarDataUrl("https://evil.example/x.png").ok, "avatar url rejected");
  assert(!api.validateAvatarDataUrl("data:text/html;base64,PHNjcmlwdD4=").ok, "avatar html rejected");
  assert(!api.validateAvatarDataUrl("data:image/jpeg;base64," + "A".repeat(api.AVATAR_MAX_CHARS)).ok,
    "avatar oversize rejected");
  const rect = api.avatarCropRect(1000, 500, 256);
  assert(rect.side === 500 && rect.sx === 250 && rect.sy === 0 && rect.out === 256,
    "avatar center crop landscape");
  const rect2 = api.avatarCropRect(400, 900, 256);
  assert(rect2.side === 400 && rect2.sx === 0 && rect2.sy === 250, "avatar center crop portrait");
  // encode/decode round-trip incl. avatar; invalid avatar dropped
  const encA = encodeCodingProfile({username:"Sam",uid:"u1",avatar:tiny,avatarUpdatedAt:9});
  const decA = decodeCodingProfile({name:"x/codingProfiles/sam",fields:encA.fields});
  assert(decA.avatar === tiny && decA.avatarUpdatedAt === 9, "profile avatar round-trip");
  const encBad = encodeCodingProfile({username:"Sam",uid:"u1",avatar:"javascript:alert(1)"});
  assert(encBad.fields.avatar.stringValue === "", "bad avatar never encoded");
  const encU = encodeCodingUser({username:"Sam",avatar:tiny,avatarUpdatedAt:7});
  const decU = decodeCodingUser({name:"x/codingUsers/u1",fields:encU.fields});
  assert(decU.avatar === tiny && decU.avatarUpdatedAt === 7, "user avatar round-trip");
  // merge: newer avatar wins, removal wins over older cloud copy
  const m1 = mergeProgress({avatar:"new",avatarUpdatedAt:10},{avatar:"old",avatarUpdatedAt:5});
  assert(m1.avatar === "new", "merge newer avatar");
  const m2 = mergeProgress({avatar:"",avatarUpdatedAt:10},{avatar:"old",avatarUpdatedAt:5});
  assert(m2.avatar === "", "merge removal wins");
  const m3 = mergeProgress({avatar:"",avatarUpdatedAt:1},{avatar:"cloud",avatarUpdatedAt:5});
  assert(m3.avatar === "cloud", "merge cloud avatar on new device");
  // picker UI + header avatar + honest server-fail text
  for (const n of ["acct-avatar-file","acct-avatar-remove","Upload picture",
      "profile-avatar-btn","profile-avatar-file","Change picture","Remove picture",
      "handleAvatarFile","nav-avatar","menu-avatar","Shrinking your picture",
      "server save failed","accept=\"image/jpeg,image/png,image/webp,image/gif\""])
    assert(extract.includes(n), "avatar upload UI: " + n);
  const rulesA = fs.readFileSync(path.join(dir,"firestore-coding-projects.rules.txt"),"utf8");
  assert(rulesA.includes("'avatar','avatarUpdatedAt'"), "rules allow avatar fields");
  assert(rulesA.includes("avatar', '').size() <= 60000"), "rules cap avatar size");
})();


// ---- v2.24.0 AI Support knowledge expansion ----
(function aiKnowledgeTests(){
  for (const src of ["js/support/dictionary-html.js","js/support/dictionary-css.js",
      "js/support/dictionary-javascript.js","js/support/dictionary-python.js",
      "js/support/dictionary-game.js","js/support/dictionary-chess.js",
      "js/support/dictionary-3d.js","js/support/knowledge-site.js",
      "js/support/knowledge-debug.js","js/support/knowledge-coding.js",
      "js/support/engine.js"])
    assert(shell.includes('src="' + src + '"'), "support script wired: " + src);
  const stats = api.supportKnowledgeStats();
  assert(stats.dictionary === 428, "dictionary has 428 entries (got " + stats.dictionary + ")");
  assert(stats.categories.html === 60 && stats.categories.css === 63
    && stats.categories.javascript === 84 && stats.categories.python === 69
    && stats.categories.game === 53 && stats.categories.chess === 46
    && stats.categories["3d"] === 53, "dictionary category counts");
  assert(stats.topics >= 120, "120+ curated help topics (got " + stats.topics + ")");
  assert(api.SUPPORT_DICTIONARY.every(e => e.length === 4 && e[0] && e[1] && e[2]),
    "every dictionary entry has term/definition/example");
  // dictionary answers: exact, fuzzy typo, synonyms, category hint
  const br = supportAnswer("What does border-radius do?", LESSONS);
  assert(br.source === "dictionary" && br.text.includes("border-radius")
    && br.text.includes("Example:"), "dictionary: border-radius");
  assert(supportAnswer("what is flexbox", LESSONS).text.toLowerCase().includes("flex"),
    "dictionary/topic: flexbox");
  assert(supportAnswer("explain bordr-radius plz", LESSONS).text.includes("border-radius"),
    "fuzzy typo still finds border-radius");
  assert(supportAnswer("what does print() do in python", LESSONS).text.includes("print"),
    "dictionary: python print()");
  assert(supportAnswer("js array push meaning", LESSONS).text.toLowerCase().includes("push"),
    "synonym js + dictionary push");
  assert(supportAnswer("what is castling in chess", LESSONS).text.toLowerCase().includes("castl"),
    "dictionary: castling");
  assert(supportAnswer("gravity meaning", LESSONS).text.toLowerCase().includes("gravity"),
    "dictionary: gravity");
  // site help expansion
  assert(supportAnswer("how do i upload a profile picture", LESSONS).text.includes("256px"),
    "site help: profile picture");
  assert(supportAnswer("where is dark mode", LESSONS).nav === "settings",
    "site help: dark mode -> settings");
  assert(supportAnswer("how do hints work", LESSONS).text.includes("half XP"),
    "site help: hints half XP");
  assert(supportAnswer("what can you answer", LESSONS).text.includes("428"),
    "honest knowledge scope");
  // debugging expansion
  assert(supportAnswer("IndexError: list index out of range", LESSONS).text.includes("index 0"),
    "debug: IndexError");
  assert(supportAnswer("my button does nothing when i click", LESSONS).text.includes("addEventListener"),
    "debug: button not working");
  assert(supportAnswer("why is my canvas blank", LESSONS).text.includes("getContext"),
    "debug: blank canvas");
  assert(supportAnswer("unexpected token in json", LESSONS).text.includes("JSON"),
    "debug: JSON parse");
  // follow-ups + context
  assert(Array.isArray(br.followups) && br.followups.length >= 2, "answers carry follow-ups");
  const ex = supportAnswer("show me an example", LESSONS, br);
  assert(ex.text.includes("Example of border-radius"), "context follow-up: example");
  const simpler = supportAnswer("explain it simpler", LESSONS, br);
  assert(simpler.text.startsWith("Simpler:"), "context follow-up: simpler");
  const lessonFollow = supportAnswer("which lesson teaches this?", LESSONS, br);
  assert(lessonFollow.lessonId || lessonFollow.nav === "lessons",
    "context follow-up: lesson");
  // honest fallback + no spoilers + suggestions
  const fb2 = supportAnswer("what is the capital of mars zqxjkv", LESSONS);
  assert(fb2.topic === "fallback" && fb2.text.includes("428"), "fallback states knowledge");
  assert(!supportAnswer("what is glitch mode", LESSONS).text.toLowerCase().includes("glitch lessons"),
    "support still does not spoil World 2");
  assert(supportSuggestions().length >= 6, "expanded suggestion chips");
  for (const n of ["addFollowups","support-followups","lastAnswer","428-entry"])
    assert(extract.includes(n) || shell.includes(n), "support UI follow-ups: " + n);
})();

// ---- v2.25.0 AI code review + Admin AI ----
(function reviewAdminAiTests(){
  const { reviewCode, detectReviewLanguage, parseAdminAiCommand,
    applyAdminAiChanges, adminAiStatusText, normalizeSiteConfig,
    encodeSiteConfigDoc, decodeSiteConfigDoc } = api;
  // language detection
  assert(detectReviewLanguage("<div><p>hi</p></div>") === "html", "detect html");
  assert(detectReviewLanguage(".card { color: red; }") === "css", "detect css");
  assert(detectReviewLanguage("let x = 1; console.log(x);") === "javascript", "detect js");
  assert(detectReviewLanguage("def hi():\n    print('hi')") === "python", "detect python");
  // HTML review
  const h = reviewCode("<div><p>Hi</div>", "html");
  assert(h.issues.some(i => /wrong order/.test(i.title)), "html mismatched close caught");
  const h2 = reviewCode('<buton>Play</buton><img src="x.png">', "html");
  assert(h2.corrected.includes("<button>Play</button>"), "html typo tag corrected");
  assert(h2.issues.some(i => /alt/.test(i.title)), "html img alt tip");
  assert(reviewCode("<div><p>hi", "html").corrected.includes("</p>"), "html unclosed tags appended");
  assert(reviewCode("<p>Hi</p>", "html").issues.length === 0, "clean html passes");
  // CSS review
  const c = reviewCode(".card { colr: red; width 10px; }", "css");
  assert(c.corrected.includes("color: red") && c.corrected.includes("width: 10px"),
    "css typo + missing colon corrected");
  assert(reviewCode(".a{color:red background:blue}", "css")
    .issues.some(i => /semicolon/.test(i.title)), "css missing semicolon caught");
  assert(reviewCode(".a{color:red;}", "css").issues.length === 0, "clean css passes");
  // JavaScript review
  const j = reviewCode("let score=0; if (score = 10) { consol.log(score); }", "javascript");
  assert(j.issues.some(i => /assigns, === compares/.test(i.title)), "js = in if caught");
  assert(j.corrected.includes("score === 10") && j.corrected.includes("console.log"),
    "js corrected snippet fixes = and typo");
  assert(j.issues.every(i => i.what && i.fix && i.line >= 1), "issues teach what + fix + line");
  const j2 = reviewCode("const x=1; x=2; console.log(y);", "javascript");
  assert(j2.issues.some(i => /Cannot change const/.test(i.title)), "js const change caught");
  assert(j2.issues.some(i => /might not exist/.test(i.title)), "js undefined var hint");
  assert(reviewCode("function go() { return 1;", "javascript").corrected.trim().endsWith("}"),
    "js unclosed brace appended");
  assert(reviewCode("let a=1; console.log(a);", "javascript").issues.length === 0, "clean js passes");
  // Python review
  const p = reviewCode("if score = 10\n    prnit(score)", "python");
  assert(p.issues.some(i => /Missing colon/.test(i.title)), "python missing colon caught");
  assert(p.corrected.includes("if score == 10:") && p.corrected.includes("print(score)"),
    "python corrected fixes ==, colon, typo");
  const p2 = reviewCode("def hi()\nprint true", "python");
  assert(p2.issues.some(i => /Indent the block/.test(i.title)), "python indent caught");
  assert(p2.corrected.includes("print(True)"), "python print() + True corrected");
  assert(reviewCode("x=1\nprint(x)", "python").issues.length === 0, "clean python passes");
  // empty + honest scope
  const empty = reviewCode("", "javascript");
  assert(empty.issues.length === 1 && /No code/.test(empty.issues[0].title), "empty code handled");
  assert(j.honest.includes("not perfect") && j.encouragement.length > 20,
    "review is honest + encouraging");
  // Admin AI parsing
  const a1 = parseAdminAiCommand("Make it Christmas");
  assert(a1.ok && a1.changes.theme === "christmas", "admin ai christmas theme");
  const a2 = parseAdminAiCommand("Halloween theme and banner: Spooky lessons!");
  assert(a2.ok && a2.changes.theme === "halloween" && a2.changes.bannerOn
    && a2.changes.bannerText === "Spooky lessons!", "admin ai combined theme+banner");
  assert(parseAdminAiCommand("Feature Python").changes.featuredTrack === "python",
    "admin ai feature python");
  assert(parseAdminAiCommand("Turn maintenance on").changes.maintenanceOn === true,
    "admin ai maintenance on");
  assert(parseAdminAiCommand("Maintenance: Back at 5pm").changes.maintenanceText === "Back at 5pm",
    "admin ai maintenance text");
  assert(parseAdminAiCommand("Remove the banner").changes.bannerOn === false,
    "admin ai banner off");
  assert(parseAdminAiCommand("undo").action === "undo", "admin ai undo");
  assert(parseAdminAiCommand("help").action === "help", "admin ai help");
  const refuse = parseAdminAiCommand("Deploy new code and add a lesson");
  assert(!refuse.ok && /can't do that/.test(refuse.error), "admin ai refuses code deploy honestly");
  assert(!parseAdminAiCommand("make the site purple and sparkly").ok
    || parseAdminAiCommand("make the site purple and sparkly").changes,
    "admin ai unknown handled without crash");
  // apply + config round-trip
  const next = applyAdminAiChanges(normalizeSiteConfig(null), "normal",
    { theme: "winter", bannerOn: true, bannerText: "Hi", featuredTrack: "chess" });
  assert(next.theme === "winter" && next.config.bannerText === "Hi"
    && next.config.featuredTrack === "chess", "admin ai apply changes");
  const doc = encodeSiteConfigDoc(next.config, next.theme, 123);
  const back = decodeSiteConfigDoc(doc);
  assert(back.bannerOn && back.bannerText === "Hi" && back.featuredTrack === "chess",
    "site config firestore round-trip");
  assert(normalizeSiteConfig({ bannerText: "x".repeat(500), featuredTrack: "nope" })
    .bannerText.length === 200, "site config caps text + validates track");
  assert(adminAiStatusText(next.config, next.theme).includes("Winter"),
    "admin ai status text");
  // UI wiring present, owner-only, preview/confirm/undo, no arbitrary code claim
  for (const n of ["support-review","review-code","review-current","Use my current code",
                   "admin-ai-form","admin-ai-confirm","admin-ai-undo","Preview - not applied yet",
                   "Only the owner (Codequest) can use the Admin AI",
                   "cannot deploy code","site-banner","site-maintenance"])
    assert(extract.includes(n) || shell.includes(n), "v2.25 UI: " + n);
})();

// ---- v2.26.0 recovery page separate from account/profile ----
(function(){
  assert(parseRouteHash("#/account/recovery").name==="account-recovery","account recovery route");
  assert(parseRouteHash("#/account").name==="account","account route still clean");
  for(const n of ["showAccountRecovery","#/account/recovery","rec-fullname","rec-birthday","rec-save",
                   "Save recovery info","Back to account","Recovery info</a>"])
    assert(extract.includes(n),"v2.26 UI: "+n);
  assert(!extract.includes("acct-fullname")&&!extract.includes("acct-birthday"),
    "no recovery inputs on account/profile page");
  assert(!extract.includes("Add your recovery info."),
    "no recovery banner clutter on account page");
})();

// ---- v2.28.0 members (hamburger only), friends, projects together ----
(function(){
  const { isSignedUpMember, filterSignedUpMembers, memberProjects, friendPairId,
    friendStatusFor, encodeCodingFriend, decodeCodingFriend, validateCollab,
    encodeCodingCollab, decodeCodingCollab, collabPartner, coAuthorText } = api;
  // signed-up only: guests/examples/banned/no-uid removed, deduped
  const profs=[
    {username:"Codequest",uid:"u1",xp:90000,lessonsDone:90,projectsCount:2},
    {username:"sam_1",uid:"u2",xp:30000,lessonsDone:30},
    {username:"Guest",uid:"",xp:0},
    {username:"guest123",uid:"u9",xp:0},
    {username:"Lucy (example)",uid:"",example:true},
    {username:"example-bot",uid:"u8"},
    {username:"banned1",uid:"u7",banned:true},
    {username:"sam_1",uid:"u2",xp:30000},
    {username:"NoUid",xp:5000},
    null
  ];
  const members=filterSignedUpMembers(profs);
  assert(members.length===2 && members[0].username==="Codequest",
    "members = signed-up only, no guests/examples/banned, sorted by XP");
  assert(isSignedUpMember(profs[1]) && !isSignedUpMember(profs[2])
    && !isSignedUpMember(profs[4]), "isSignedUpMember gates guests/examples");
  // member projects incl. co-authored, examples excluded
  const projs=[
    {id:"a",title:"Mine",author:"sam_1",authorUid:"u2"},
    {id:"b",title:"Ours",author:"Codequest",authorUid:"u1",coAuthor:"sam_1",coAuthorUid:"u2"},
    {id:"c",title:"Ex",author:"sam_1",example:true},
    {id:"d",title:"Theirs",author:"other",authorUid:"u3"},
    {id:"e",title:"Gone",author:"sam_1",authorUid:"u2",deleted:true}
  ];
  assert(memberProjects(profs[1],projs).map(p=>p.id).join(",")==="a,b",
    "member projects incl co-authored, no examples/deleted");
  assert(coAuthorText(projs[1])==="Codequest & sam_1", "both makers credited");
  // project encode/decode keeps co-authors
  const enc=encodeFirestoreProject({title:"Ours",author:"Codequest",authorUid:"u1",
    coAuthor:"sam_1",coAuthorUid:"u2",description:"",type:"web",code:"<h1>x</h1>",createdAt:5});
  assert(enc.fields.coAuthor.stringValue==="sam_1"
    && enc.fields.coAuthorUid.stringValue==="u2", "project encode co-authors");
  const dec=decodeFirestoreDoc({name:"projects/blox/databases/(default)/documents/codingProjects/p1",
    fields:enc.fields});
  assert(dec.coAuthor==="sam_1" && dec.coAuthorUid==="u2", "project decode co-authors");
  // friends: pair id + statuses + round-trip
  assert(friendPairId("u2","u1")===friendPairId("u1","u2"), "friend pair id order-free");
  const fr=[{fromUid:"u1",toUid:"u2",fromUsername:"Codequest",toUsername:"sam_1",status:"pending"}];
  assert(friendStatusFor(fr,"u1","u2")==="outgoing", "friend outgoing");
  assert(friendStatusFor(fr,"u2","u1")==="incoming", "friend incoming");
  fr[0].status="accepted";
  assert(friendStatusFor(fr,"u1","u2")==="friends", "friend accepted");
  assert(friendStatusFor(fr,"u1","u3")==="none", "friend none");
  const fdoc=encodeCodingFriend(Object.assign({createdAt:1,updatedAt:2},fr[0]));
  const fback=decodeCodingFriend({name:"x/codingFriends/u1__u2",fields:fdoc.fields});
  assert(fback.id==="u1__u2" && fback.status==="accepted"
    && fback.toUsername==="sam_1", "friend firestore round-trip");
  // collab validate + round-trip + partner
  assert(validateCollab({title:"Game",type:"web",code:"<h1>x</h1>"}).ok, "collab valid");
  assert(!validateCollab({title:"",type:"web",code:"x"}).ok, "collab needs title");
  assert(!validateCollab({title:"G",type:"nope",code:"x"}).ok, "collab type checked");
  const col={id:"c1",title:"Game",description:"fun",type:"game",code:"let x=1;",
    memberUids:["u1","u2"],memberUsernames:["Codequest","sam_1"],
    createdBy:"u1",updatedBy:"u2",hostedProjectId:"",version:3,createdAt:1,updatedAt:2};
  const cback=decodeCodingCollab({name:"x/codingCollabs/c1",
    fields:encodeCodingCollab(col).fields});
  assert(cback.memberUids.join(",")==="u1,u2" && cback.version===3
    && cback.updatedBy==="u2", "collab firestore round-trip");
  assert(collabPartner(col,"u1").username==="sam_1"
    && collabPartner(col,"u9")===null, "collab partner only for makers");
  // routes + hamburger-only entry
  assert(parseRouteHash("#/members").name==="members", "members route");
  assert(parseRouteHash("#/collab/c1").name==="collab"
    && parseRouteHash("#/collab/c1").id==="c1", "collab route");
  assert(api.hamburgerMenuItems(true,"Codequest").items.includes("members"),
    "members in hamburger menu");
  assert(shell.includes('data-menu-item="members"'), "members menu button in shell");
  assert(!shell.includes('id="nav-members"') && !shell.includes('data-bottom-nav="members"'),
    "members NOT in top/bottom nav - hamburger only");
  for(const n of ["showMembers","Start a project together","Add friend",
                   "Accept friend request","codingFriends","codingCollabs",
                   "no guests, no examples","Host it together","shared draft",
                   "On this device only for now"])
    assert(extract.includes(n), "v2.27 UI: "+n);
})();

// ---- v2.28.0 private project code + requests ----
(function(){
  const { canSeeProjectCode, codeRequestId, codeRequestStatusFor,
    encodeCodingCodeRequest, decodeCodingCodeRequest } = api;
  const hosted={id:"p1",title:"Game",author:"sam_1",authorUid:"u2",
    coAuthor:"jo",coAuthorUid:"u3",hosted:true,code:"secret"};
  assert(!canSeeProjectCode(hosted,{uid:"u9"},[],{}), "code private by default");
  assert(!canSeeProjectCode(hosted,null,[],{}), "guests cannot see code");
  assert(canSeeProjectCode(hosted,{uid:"u2"},[],{}), "creator sees own code");
  assert(canSeeProjectCode(hosted,{uid:"u3"},[],{}), "co-collaborator sees code");
  assert(canSeeProjectCode({id:"e",example:true,hosted:false},{uid:"u9"},[],{}),
    "examples code visible");
  assert(canSeeProjectCode({id:"l",hosted:false},null,[],{}),
    "own device project code visible");
  assert(canSeeProjectCode(hosted,{uid:"u9"},[],{p1:"token"}),
    "local owner token sees code");
  const reqs=[{projectId:"p1",requesterUid:"u9",status:"pending"}];
  assert(!canSeeProjectCode(hosted,{uid:"u9"},reqs,{}), "pending request still locked");
  reqs[0].status="approved";
  assert(canSeeProjectCode(hosted,{uid:"u9"},reqs,{}), "approved request unlocks code");
  reqs[0].status="denied";
  assert(!canSeeProjectCode(hosted,{uid:"u9"},reqs,{}), "denied request stays locked");
  assert(codeRequestId("p1","u9")==="p1__u9", "code request id");
  assert(codeRequestStatusFor(reqs,"p1","u9")==="denied", "code request status");
  const r={projectId:"p1",projectTitle:"Game",ownerUid:"u2",ownerUsername:"sam_1",
    requesterUid:"u9",requesterUsername:"kim",status:"pending",createdAt:1,updatedAt:2};
  const back=decodeCodingCodeRequest({name:"x/codingCodeRequests/p1__u9",
    fields:encodeCodingCodeRequest(r).fields});
  assert(back.id==="p1__u9" && back.ownerUid==="u2" && back.status==="pending",
    "code request firestore round-trip");
  // player: no blue project link line; locked pane + request + notifications UI
  assert(!extract.includes("Project link:"), "blue project link/copy line removed");
  for(const n of ["Request to see code","This code is private","code-notifications",
                   "Requests to see your code","data-code-approve","data-code-deny",
                   "codingCodeRequests","codeAccessButtonsHtml","codePaneHtml"])
    assert(extract.includes(n), "v2.27 code-private UI: "+n);
})();

// ---- v2.28.0 worlds: no replay XP, more lessons, +1000 XP per world ----
(function worldTests(){
  assert(api.xpForLesson(LESSONS[0], null, true) === 0, "replay/practice earns 0 XP");
  assert(api.xpForLesson(LESSONS[0], {solution:true}, true) === 0, "replay after peek still 0 XP");
  assert(!extract.includes("Practice again (+1,000 XP)"), "no replay XP button");
  assert(extract.includes("Practice again (0 XP)"), "practice button says 0 XP");
  // unlock levels: W2@100, W3@200, W4@300
  const xpAtLevel = l => (l-1)*30000;
  assert(api.highestUnlockedWorld(0) === 1 && api.highestUnlockedWorld(xpAtLevel(99)) === 1,
    "only World 1 before Level 100");
  assert(api.highestUnlockedWorld(xpAtLevel(100)) === 2, "World 2 at Level 100");
  assert(api.highestUnlockedWorld(xpAtLevel(199)) === 2, "still World 2 at Level 199");
  assert(api.highestUnlockedWorld(xpAtLevel(200)) === 3, "World 3 at Level 200");
  assert(api.highestUnlockedWorld(xpAtLevel(300)) === 4, "World 4 at Level 300");
  assert(api.worldUnlockLevel(2) === 100 && api.worldUnlockLevel(3) === 200, "unlock levels");
  assert(api.normalizeWorld(3, xpAtLevel(100)) === 2, "future world clamped to unlocked");
  assert(api.normalizeWorld(1, xpAtLevel(300)) === 1, "can go back to World 1");
  assert(api.parseRouteHash("#/world/3").world === 3, "world 3 route parses");
  // XP per world + counts + totals cross 100 levels without replays
  assert(api.xpForWorld(1) === 1000 && api.xpForWorld(2) === 2000 &&
         api.xpForWorld(3) === 3000 && api.xpForWorld(4) === 4000, "XP +1000 per world");
  assert(api.worldLessonCount(1) === 3300 && api.worldLessonCount(2) === 1650 &&
         api.worldLessonCount(3) === 1100 && api.worldLessonCount(4) === 825, "lesson counts per world");
  for (const w of [1,2,3,4,5,6,7,10]) {
    assert(api.worldXpTotal(w) >= 3000000, "World " + w + " XP crosses 100 levels");
    assert(api.worldLessonCount(w) % 5 === 0, "World " + w + " lessons split across 5 tracks");
  }
  // generated lessons: ids unique, xp right, solutions pass, labelled generated
  for (const w of [1,2,3]) {
    const lessons = api.worldLessons(w);
    assert(lessons.length === api.worldLessonCount(w), "World " + w + " generated count");
    assert(new Set(lessons.map(l=>l.id)).size === lessons.length, "World " + w + " ids unique");
    assert(lessons.every(l => l.xp === api.xpForWorld(w) && (l.world||1) === w),
      "World " + w + " lesson XP/world");
    for (const tr of ["web","python","game","chess","3d"])
      assert(lessons.filter(l=>l.track===tr).length === lessons.length/5,
        "World " + w + " " + tr + " share");
    const gen = lessons.filter(l => l.generated);
    assert(gen.length === lessons.length - (w===1 ? 400 : 0), "World " + w + " generated count");
    assert(gen.every(l => /generated variant/i.test(l.teach)), "World " + w + " labelled generated");
    // sample solutions across tracks/cycles pass checks (python really runs)
    const sample = [gen[0], gen[Math.floor(gen.length/3)], gen[Math.floor(gen.length/2)],
                    gen[gen.length-1],
                    gen.find(l=>l.track==="python"), gen.find(l=>l.track==="web")];
    for (const lesson of sample) {
      let output = lesson.solution;
      if (lesson.track === "python") {
        const res = runPython(lesson.solution);
        assert(!res.error, lesson.id + " python runs");
        output = res.output;
      }
      assert(checkLesson(lesson, lesson.solution, output).every(r=>r.ok),
        lesson.id + " solution passes checks");
      assert(lesson.quiz.options.length === 4, lesson.id + " quiz");
    }
  }
  assert(api.findAnyLesson("w1-web-81").world === 1, "find W1 quest lesson");
  assert(api.findAnyLesson("w3-python-5").xp === 3000, "find W3 lesson 3000 XP");
  assert(api.findAnyLesson("glitch-web-1").xp === 2000, "old glitch id still works, 2000 XP");
  assert(api.findAnyLesson("w2-web-100").world === 2, "find W2 generated lesson");
  // transformation each world
  assert(api.levelUpInfo(xpAtLevel(199), xpAtLevel(200)).newWorld === 3, "crossing 200 -> World 3 transform");
  assert(api.levelUpInfo(xpAtLevel(100), xpAtLevel(101)).newWorld === 0, "no transform inside a world");
  for (const n of ["worldLessons","highestUnlockedWorld","playWorldTransform","worldsSeen",
                   "data-show-more-lessons","Show more lessons","replays earn 0 XP",
                   "never have to replay"])
    assert(extract.includes(n), "v2.28 UI: " + n);
  const ans = api.supportAnswer("how much xp and do i replay lessons", LESSONS).text;
  assert(/0 XP/.test(ans) && /3,300/.test(ans) && /2,000/.test(ans), "support honest world math: " + ans);
})();

// ---- v2.30.0 Lessons is the homepage, no Home button ----
(function lessonsHomepageTests(){
  assert(!shell.includes('id="nav-home"') && !shell.includes('id="bn-home"')
      && !shell.includes('data-bottom-nav="home"'), "no Home button top or bottom nav");
  assert(!/>Home<\/button>/.test(shell), "no Home-labelled button in shell");
  assert(shell.includes('id="nav-lessons"') && shell.includes('data-bottom-nav="lessons"'),
    "Lessons in top + bottom nav");
  assert(parseRouteHash("").name==="lessons" && parseRouteHash("#/").name==="lessons"
      && parseRouteHash("#/home").name==="lessons" && parseRouteHash("#/lessons").name==="lessons",
    "default + old home route = lessons");
  assert(extract.includes('document.getElementById("brand-home").addEventListener("click",function(){goNav("lessons");});'),
    "logo goes to Lessons");
  assert(extract.includes('function goHome(){goNav("lessons");}'),
    "lesson back / project badge go to Lessons");
  assert(extract.includes('if(name==="home")name="lessons";'), "goNav home alias -> lessons");
  assert(extract.includes('if(name==="home"||name==="goal")name="lessons";'),
    "active nav maps home -> lessons");
  assert(css.includes("grid-template-columns:repeat(5,1fr)"), "phone bottom nav 5 columns");
  // Members etc still reachable from hamburger menu; Showcase Discord-only
  assert(shell.includes('data-menu-item="members"')
      && shell.includes('data-menu-item="settings"') && shell.includes('data-menu-item="status"'),
    "members/settings/status in hamburger menu");
  assert(!shell.includes('data-menu-item="showcase"') && !extract.includes("showShowcase")
      && !extract.includes("SHOWCASE_CARDS"), "showcase removed from site");
  assert(!api.hamburgerMenuItems(false,"").items.includes("showcase"), "showcase not in menu items list");
  assert(parseRouteHash("#/showcase")===null, "showcase route gone (Discord only)");
  const discordShowcase = fs.readFileSync(path.join(dir,"discord-showcase-post.txt"),"utf8");
  assert(discordShowcase.includes("Coding Platform Showcase") && !discordShowcase.includes("#/showcase"),
    "Discord showcase post kept, no site showcase link");
})();

// ---- v2.30.0 owner max level / max world ----
(function ownerMaxTests(){
  assert(api.MAX_LEVEL===10000 && api.MAX_WORLD===100, "cap Level 10000 / World 100");
  assert(api.worldUnlockLevel(100)===9900, "World 100 unlocks at Level 9900");
  // owner override: display + worlds, XP untouched
  assert(api.ownerMaxActive("Codequest")===true && api.ownerMaxActive("codequest")===true,
    "exact owner username active");
  assert(api.ownerMaxActive("coder123")===false && api.ownerMaxActive("")===false
      && api.ownerMaxActive("Codequest1")===false, "non-owner no override");
  assert(api.displayLevelFor("Codequest",0)===10000, "owner displays max level at 0 XP");
  assert(api.displayLevelFor("Codequest",123456)===10000, "owner displays max level");
  assert(api.highestUnlockedWorld(0,"Codequest")===100, "owner all 100 worlds unlocked");
  assert(api.normalizeWorldFor("Codequest",100,0)===100
      && api.normalizeWorldFor("Codequest",999,0)===100, "owner world clamp at max world");
  // others normal, cap consistent
  assert(api.displayLevelFor("coder123",0)===1, "other level normal");
  assert(api.displayLevelFor("coder123",29999)===1 && api.displayLevelFor("coder123",30000)===2,
    "other leveling normal");
  assert(api.highestUnlockedWorld(0,"coder123")===1, "other worlds normal");
  assert(api.normalizeWorldFor("coder123",100,0)===1, "other cannot jump to World 100");
  assert(api.levelForXp(30000*50000)===10000, "level caps at 10000 for everyone");
  assert(api.highestUnlockedWorld(30000*50000,"coder123")===100, "world caps at 100 for everyone");
  assert(api.highestUnlockedWorld((9900-1)*30000,"coder123")===100, "Level 9900 earns World 100");
  // UI wiring (lesson page untouched: its highestUnlockedWorld check inherits owner)
  for(const n of ["MAX_LEVEL","MAX_WORLD","ownerMaxActive","displayLevelFor",
                   "Level \"\n      +displayLevelFor(null,state.xp)","MAX"])
    assert(extract.includes(n), "owner max UI: "+n);
  assert(extract.includes("if(ownerMaxActive())return;"), "no transform spam for owner");
})();

// ---- v2.31.0 organized cool/fun redesign ----
(function funRedesignTests(){
  const fun = fs.readFileSync(path.join(pub,"css","fun.css"),"utf8");
  assert(shell.includes('href="css/fun.css"'), "fun.css linked");
  assert(shell.indexOf("css/fun.css") > shell.indexOf("css/members.css"), "fun.css loads last");
  assert((shell.match(/css\/fun\.css/g)||[]).length===1, "fun.css linked once");
  for(const n of ["--fun-grad",
                   ".home-hero",".section-head::after",".xp-badge","prefers-reduced-motion",
                   "body.reduce-motion","data-theme=\"light\"","layout-phone","layout-tablet",
                   "layout-computer","data-site-theme"])
    assert(fun.includes(n), "fun redesign: "+n);
  assert(!/content:"[^"]*[\u{1F300}-\u{1FAFF}]/u.test(fun), "no emoji-gradient icon styling");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();

// ---- v2.32.0 lots of effects + exact Discord logo visible ----
(function effectsTests(){
  const fx = fs.readFileSync(path.join(pub,"css","effects.css"),"utf8");
  const fxjs = fs.readFileSync(path.join(pub,"js","effects.js"),"utf8");
  assert(shell.includes('href="css/effects.css"'), "effects.css linked");
  assert(shell.indexOf("css/effects.css") > shell.indexOf("css/fun.css"), "effects.css after fun.css");
  assert((shell.match(/css\/effects\.css/g)||[]).length===1, "effects.css linked once");
  assert(shell.includes('src="js/effects.js"'), "effects.js linked");
  assert(shell.indexOf("js/effects.js") < shell.indexOf("js/app/state.js"), "effects.js before app");
  for(const n of ["fx-drift","#fx-particles","fx-grad-slide","fx-shine","fx-ripple",
                   "fx-xp-shimmer","fx-xp-pop","fx-page-in","fx-rise","fx-confetti-fall",
                   "prefers-reduced-motion","body.reduce-motion","layout-phone",
                   "#brand-logo","width:44px","width:96px","width:38px","width:72px"])
    assert(fx.includes(n), "effects css: "+n);
  for(const n of ["celebrateFx","initEffects","fxPageTransition","lesson-work",
                   "visibilitychange","saveData","requestAnimationFrame"])
    assert(fxjs.includes(n), "effects js: "+n);
  assert(api.fxConfettiCount("levelup",{})===90, "levelup confetti 90");
  assert(api.fxConfettiCount("publish",{})===70, "publish confetti 70");
  assert(api.fxConfettiCount("friend",{})===50, "friend confetti 50");
  assert(api.fxConfettiCount("levelup",{reduced:true})===0, "no confetti reduce-motion");
  assert(api.fxConfettiCount("levelup",{phone:true})<90, "less confetti phone");
  assert(api.fxParticleCount({width:1400})===48, "particles computer");
  assert(api.fxParticleCount({width:390})===22, "particles phone fewer");
  assert(api.fxParticleCount({width:1400,reduced:true})===0, "no particles reduce-motion");
  assert(api.fxParticleCount({width:1400,saveData:true})===0, "no particles save-data");
  assert(api.fxEffectsEnabled({})===true && api.fxEffectsEnabled({reduced:true})===false,
         "effects enabled flag");
  for(const n of ['celebrateFx("levelup")','celebrateFx("publish")','celebrateFx("friend")',
                   "initEffects()"])
    assert(extract.includes(n), "confetti/init hook: "+n);
  // exact Discord logo clearly visible, no Home button
  assert(shell.includes('id="brand-logo"') &&
         shell.includes('src="assets/coding-platform-logo.png"'), "header exact Discord logo PNG");
  assert(api.LOGO_PNG==="public/assets/coding-platform-logo.png?v=2.49", "LOGO_PNG root-relative exact Discord icon");
  assert(api.logoSvg().includes('src="public/assets/coding-platform-logo.png?v=2.49"') &&
         api.logoSvg().includes('class="cp-logo"'), "hero logo exact Discord PNG");
  assert(!shell.includes('id="nav-home"') && !shell.includes('id="bn-home"'), "no Home button");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();

// ---- v2.33.0 no colors next to buttons, 100 worlds + per-world events ----
(function hundredWorldsTests(){
  const fun = fs.readFileSync(path.join(pub,"css","fun.css"),"utf8");
  const fx = fs.readFileSync(path.join(pub,"css","effects.css"),"utf8");
  for(const n of ["#nav-lessons{border-color","#nav-projects{border-color",
                   "#nav-files{border-color","#nav-playground{border-color",
                   "#nav-cheats{border-color",'data-track-tab="web"]{border-top-color',
                   'data-track-tab="python"]{border-top-color'])
    assert(!fun.includes(n), "no color next to button: "+n);
  assert(!fx.includes("header nav button::after"), "no colored nav underline next to buttons");
  assert(fun.includes(".home-hero") && fun.includes("--fun-grad"), "fun colors kept elsewhere");
  // 100 worlds, max level 10000, owner at both
  assert(api.MAX_WORLD===100 && api.MAX_LEVEL===10000, "100 worlds / Level 10000 cap");
  assert(api.displayLevelFor("Codequest",0)===10000, "owner max level 10000");
  assert(api.highestUnlockedWorld(0,"Codequest")===100, "owner max world 100");
  assert(api.worldUnlockLevel(2)===100 && api.worldUnlockLevel(100)===9900,
    "world every 100 levels to World 100");
  assert(api.xpForWorld(100)===100000, "World 100 lessons 100,000 XP (+1000/world)");
  // honest math every world: enough lessons to cross its 100 levels, no replays
  for(let w=1;w<=100;w++){
    assert(api.worldXpTotal(w)>=3000000, "World "+w+" XP crosses 100 levels");
    assert(api.worldLessonCount(w)%5===0, "World "+w+" lessons split 5 tracks");
  }
  assert(api.worldLessonCount(100)===35, "World 100 has 35 lessons");
  const w100=api.worldLessons(100);
  assert(w100.length===35 && w100.every(l=>l.xp===100000&&l.world===100&&l.generated),
    "World 100 generated lessons labelled");
  // 100 unique generated events, goals finishable in-world, bonus scales
  const names=new Set();
  for(let w=1;w<=100;w++){
    const ev=api.worldEvent(w); names.add(ev.name);
    assert(ev.generated===true && ev.bonusXp===1000*w, "World "+w+" event generated + bonus");
    assert(ev.challenge.length>10 && ev.goal>=1, "World "+w+" event challenge/goal");
    const perTrack=api.worldLessonCount(w)/5;
    if(ev.metric==="eachTrack"||ev.metric==="singleTrack")
      assert(ev.goal<=perTrack, "World "+w+" event goal fits track size");
    else assert(ev.goal<=api.worldLessonCount(w), "World "+w+" event goal fits world");
  }
  assert(names.size===100, "100 unique world events (got "+names.size+")");
  assert(api.worldEvent(1).name!==api.worldEvent(2).name
      && api.worldEvent(2).name!==api.worldEvent(11).name, "different events different worlds");
  // progress metrics
  const sprint=api.worldEvent(1);
  assert(api.worldEventProgress(sprint,[]).complete===false, "event not complete empty");
  const ten=Array.from({length:sprint.goal},()=>({track:"web",peeked:false}));
  assert(api.worldEventProgress(sprint,ten).complete===true, "sprint completes at goal");
  const explorer=api.worldEvent(21); // type index 2 = Explorer
  assert(explorer.metric==="eachTrack", "World 21 explorer event");
  const tour=[]; for(const t of ["web","python","game","chess","3d"])
    for(let i=0;i<explorer.goal;i++) tour.push({track:t,peeked:true});
  assert(api.worldEventProgress(explorer,tour).complete===true, "explorer completes all tracks");
  assert(api.worldEventProgress(explorer,ten).complete===false, "explorer needs every track");
  const noPeek=api.worldEvent(31);
  assert(noPeek.metric==="noPeek"
      && api.worldEventProgress(noPeek,ten.map(e=>({track:e.track,peeked:true}))).complete===false,
    "no-peek event rejects peeked lessons");
  // UI wiring: current-world event card only (future secret), dropdown switcher
  for(const n of ["worldEventCardHtml","world-event-card","eventBonus","world-select",
                   "EVENT: ","its own event"])
    assert(extract.includes(n)||fun.includes(n), "100 worlds UI: "+n);
  assert(!extract.includes("100 worlds"), "future world count not spoiled in site code strings");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();

// ---- v2.35.0 admin panel exact route /public/#/adminpanelcodequest ----
(function adminExactRouteTests(){
  assert(api.ADMIN_PANEL_HASH==="#/adminpanelcodequest", "exact admin hash constant");
  assert(api.adminPanelHash()==="#/adminpanelcodequest", "adminPanelHash exact, no #404 suffix");
  assert(api.isExactAdminPanelHash("#/adminpanelcodequest"), "exact hash recognised");
  for(const h of ["#adminpanelcodequest","#/adminpanelcodequest/",
                  "#/adminpanelcodequest#404","#/ADMINPANELCODEQUEST"])
    assert(!api.isExactAdminPanelHash(h) && api.canonicalAdminPanelHash(h)==="#/adminpanelcodequest",
      "legacy variant canonicalizes to exact: "+h);
  assert(api.canonicalAdminPanelHash("#/lessons")===null, "non-admin hash not canonicalized");
  assert(api.parseRouteHash("#/adminpanelcodequest").name==="adminpanel",
    "exact hash routes to admin panel");
  // owner Codequest + PIN gate; guests/non-admins 404
  assert(api.canAccessAdminPanel(true,"Codequest",false), "owner Codequest reaches PIN gate");
  assert(!api.canAccessAdminPanel(false,"Codequest",false), "guest 404 at exact route");
  assert(!api.canAccessAdminPanel(true,"Coder",false), "non-admin 404 at exact route");
  assert(api.canAccessAdminPanel(true,"Coder",true), "codingAdmins admin reaches PIN gate");
  // canonical rewrite in routing, in place, no reload
  for(const n of ["history.replaceState(null,\"\",adminPanelHash())",
                   "isExactAdminPanelHash(location.hash)",
                   "adminGateSettled","Still checking your account"])
    assert(extract.includes(n), "exact-route wiring: "+n);
  assert(!extract.includes("Promise.race([checks,timeout])"),
    "timeout can no longer decide 404 on missing identity");
  // typed-only/unlinked: no static link, no maintenance-overlay link
  assert(!shell.includes("adminpanelcodequest"), "admin route not linked in page HTML");
  const siteConfig = fs.readFileSync(path.join(pub,"js","site-config.js"),"utf8");
  assert(!siteConfig.includes("Open the admin panel"), "maintenance overlay does not link admin panel");
  assert(!/a\.href\s*=\s*"#\/adminpanelcodequest"/.test(extract),
    "no anchor anywhere links the admin route");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();


// ---- v2.35.0 required form picks lessons, new concepts only ----
(function goalFormRequiredTests(){
  // form required: nothing / old goal / unanswered known-topics = incomplete
  assert(!api.goalFormComplete(null), "no form = incomplete");
  assert(!api.goalFormComplete({type:"website",experience:"beginner",text:"x"}),
    "old pre-v2.35 goal must fill form again");
  assert(!api.goalFormComplete({type:"website",experience:"beginner",formVersion:2}),
    "known-topics question must be answered");
  assert(api.goalFormComplete({type:"website",experience:"beginner",formVersion:2,knownNone:true}),
    "known-none completes form");
  assert(api.goalFormComplete({type:"game",experience:"some",formVersion:2,knownTopics:["game-loop"]}),
    "known topics completes form");
  assert(!api.goalFormComplete({type:"nope",experience:"beginner",formVersion:2,knownNone:true}),
    "bad type incomplete");
  assert(api.GOAL_KNOWN_TOPICS.length>=25, "known topic choices exist");
  for(const t of ["web","python","game","chess","3d"])
    assert(api.GOAL_KNOWN_TOPICS.some(k=>k.track===t), "known topics for "+t);
  assert(api.validateGoal({knownTopics:["css-layout","bogus","css-layout"]}).goal.knownTopics.join()==="css-layout",
    "known topics validated + deduped");
  // known topic removes matching lessons
  const flex=LESSONS.find(l=>l.title==="Layout with Flexbox");
  assert(api.lessonKnownTopicIds(flex).includes("css-layout"), "flexbox = css-layout topic");
  assert(api.isLessonLearned(flex,{},"css-layout".split(),{}), "known topic lesson learned");
  assert(!api.isLessonLearned(flex,{},{},{}), "unknown lesson is new");
  assert(api.isLessonLearned(flex,{[flex.id]:true},[],{}), "done lesson learned");
  assert(api.isLessonLearned(flex,{},{},{[flex.id]:true}), "skipped lesson learned");
  // concept dedupe: generated variants share one concept
  assert(api.lessonConcept({track:"web",title:"CSS Grid Basics 2"})===
         api.lessonConcept({track:"web",title:"CSS Grid Basics 3"}), "variant concept dedupe");
  const deduped=api.filterNewLessons([
    {id:"a",track:"web",title:"Timers and Clocks"},
    {id:"b",track:"web",title:"Timers and Clocks 2"},
    {id:"c",track:"web",title:"Layout with Flexbox"}],{},["css-layout"],{});
  assert(deduped.length===1&&deduped[0].id==="a", "filterNewLessons dedupes + drops known");
  // path: completed / known / skipped never appear, no concept repeats
  const goal={type:"website",experience:"beginner",formVersion:2,
    knownTopics:["html-basics","css-layout"],text:"fan site"};
  const done={[LESSONS[1].id]:true}; // Links, Lists & Buttons done
  const skipped={[LESSONS[2].id]:true}; // CSS Color skipped as known
  const path=api.buildGoalPath(goal,LESSONS,done,skipped);
  const ids=path.steps.filter(x=>x.lessonId).map(x=>x.lessonId);
  assert(!ids.includes(LESSONS[0].id), "known html-basics not in path");
  assert(!ids.includes(flex.id), "known css-layout not in path");
  assert(!ids.includes(LESSONS[1].id), "completed never repeats in path");
  assert(!ids.includes(LESSONS[2].id), "skipped never repeats in path");
  const concepts=path.steps.filter(x=>x.lessonId).map(x=>x.concept);
  assert(new Set(concepts).size===concepts.length, "no concept repeats in path");
  assert(path.newLessons===ids.length&&ids.length>=8, "path has new lessons");
  // finishing the next lesson removes it from the rebuilt path
  const nextId=api.goalPathProgress(path,done).next.lessonId;
  const path2=api.buildGoalPath(goal,LESSONS,Object.assign({},done,{[nextId]:true}),skipped);
  assert(!path2.steps.some(x=>x.lessonId===nextId), "finished path lesson drops out");
  // beginner who knows nothing still gets a full path
  const fresh=api.buildGoalPath({type:"python",experience:"beginner",formVersion:2,knownNone:true},LESSONS,{},{});
  assert(fresh.steps[0].track==="python"&&fresh.newLessons>=10, "known-none python path");
  // UI wiring: gate, known checkboxes, skip, update, learned toggle
  for(const n of ["First, fill this form to pick your lessons","goal-known","goal-known-none",
                   "Topics you already know","data-goal-skip","I already know this - skip",
                   "Update my form","show-learned","Show learned lessons",
                   "goalFormComplete(state.goal)","skippedLessons","new concepts for you"])
    assert(extract.includes(n), "required-form UI: "+n);
  assert(css.includes(".known-topics"), "known topics css");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();

// ---- v2.36.0 Lessons page upgrade: dashboard, path trail, toolbar ----
(function lessonsUpgradeTests(){
  const lp = fs.readFileSync(path.join(pub,"css","lessons-page.css"),"utf8");
  assert(shell.includes('href="css/lessons-page.css"'), "lessons-page.css linked");
  assert(shell.indexOf("css/lessons-page.css") > shell.indexOf("css/effects.css"),
    "lessons-page.css after effects.css");
  assert((shell.match(/css\/lessons-page\.css/g)||[]).length===1, "lessons-page.css linked once");
  for(const n of [".lessons-dash",".dash-stats",".dash-stat",".continue-card",".path-trail",
                   ".path-node",".next-badge",".lesson-toolbar",".toolbar-field",".learned-toggle",
                   ".lesson-meta",".new-badge","layout-phone","layout-tablet","layout-computer",
                   "prefers-reduced-motion"])
    assert(lp.includes(n), "lessons page css: "+n);
  for(const n of ["lessons-dash","dash-stats","Continue learning","continue-card","path-trail",
                   "path-node","NEXT","path-toggle","Show all ","lesson-toolbar","lesson-tier",
                   "lesson-sort","All tiers","New first","A to Z","new-badge","NEW",
                   "filterLessonPairs","tierGroupsHtml","progressBarHtml","pctOf",
                   "new lessons waiting","path progress","Event progress","Path progress"])
    assert(extract.includes(n), "lessons upgrade UI: "+n);
  // duplicated Show-more / empty-state fixed to exactly one each
  assert((extract.match(/data-show-more-lessons="1">Show more lessons/g)||[]).length===1,
    "exactly one Show more lessons button");
  assert((extract.match(/Every lesson here is already learned\. Tick/g)||[]).length===1,
    "exactly one empty-track message");
  // tier grouping by real lesson number, not filtered position
  assert(extract.includes("tierName(p.num)"), "tier from real lesson number");
  assert(!extract.includes("const ranges=[[1,8]"), "old position ranges gone");
  // form gate + new-only preserved
  for(const n of ["goalFormComplete(state.goal)","First, fill this form to pick your lessons",
                   "show-learned","Show learned lessons","data-goal-skip","Update my form"])
    assert(extract.includes(n), "gate/new-only preserved: "+n);
  // no colors next to buttons: no per-track/button border colors return
  assert(!/data-track-tab="(web|python|game|chess|3d)"\]\{border-top-color/.test(lp+css),
    "no per-track tab colors");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();

// ---- v2.37.0 whole-site organization: grouped menu, tidy sections ----
(function organizedSiteTests(){
  const org = fs.readFileSync(path.join(pub,"css","organized.css"),"utf8");
  assert(shell.includes('href="css/organized.css"'), "organized.css linked");
  assert(shell.indexOf("css/organized.css") > shell.indexOf("css/lessons-page.css"),
    "organized.css loads last");
  assert((shell.match(/css\/organized\.css/g)||[]).length===1, "organized.css linked once");
  for(const n of ["--org-max","main>h1","main>section.card",".publish-form",
                   ".proj-card{display:flex",".settings-grid","header nav.main-nav",
                   ".menu-group",".menu-active",".footer-inner",".footer-links",
                   "layout-phone","layout-tablet","prefers-reduced-motion"])
    assert(org.includes(n), "organized css: "+n);
  // hamburger menu grouped, every item kept, Members still menu-only
  for(const g of [">You<",">Community<","Help &amp; site",">Account<"])
    assert(shell.includes(g), "menu group: "+g);
  for(const item of ["profile","settings","members","discord","support","status",
                      "terms","privacy","login","logout"])
    assert(shell.includes('data-menu-item="'+item+'"'), "menu item kept: "+item);
  assert(!shell.includes('id="nav-members"') && !shell.includes('data-bottom-nav="members"'),
    "Members still only in hamburger menu");
  assert(!shell.includes('data-menu-item="showcase"'), "no Showcase on site");
  // organized footer: brand + links + notes, version kept
  for(const n of ["footer-inner","footer-brand","footer-links","footer-notes",
                   'href="#/lessons"','href="#/projects"','id="version-label">v2.49.0<'])
    assert(shell.includes(n), "footer organized: "+n);
  // current page marked in top nav, bottom nav and menu
  for(const n of ["data-page","menu-active","menuFor","aria-current",
                   'setActiveNav("members")','setActiveNav("settings")',
                   'setActiveNav("status")',"setActiveNav(which)"])
    assert(extract.includes(n), "active page wiring: "+n);
  // features preserved: form gate, dashboard, admin route, no Home button
  for(const n of ["First, fill this form to pick your lessons","Continue learning",
                   "adminpanelcodequest","goalFormComplete(state.goal)"])
    assert(extract.includes(n), "feature preserved: "+n);
  assert(!shell.includes('id="nav-home"') && !shell.includes('data-bottom-nav="home"'),
    "still no Home button");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();

// ---- v2.38.0 show password: eye inside right of every password box ----
(function showPasswordTests(){
  const pw = fs.readFileSync(path.join(pub,"js","password-toggle.js"),"utf8");
  const pwCss = fs.readFileSync(path.join(pub,"css","password-toggle.css"),"utf8");
  assert(shell.includes('href="css/password-toggle.css"'), "password-toggle.css linked");
  assert(shell.indexOf("css/password-toggle.css") > shell.indexOf("css/organized.css"),
    "password-toggle.css after organized.css");
  assert((shell.match(/css\/password-toggle\.css/g)||[]).length===1, "css linked once");
  assert(shell.includes('<script src="js/password-toggle.js"></script>'), "password-toggle.js linked");
  assert(shell.indexOf("js/password-toggle.js") < shell.indexOf("js/app/boot.js"),
    "password-toggle.js before boot");
  assert((shell.match(/js\/password-toggle\.js/g)||[]).length===1, "js linked once");
  // eye inside right, slash while hidden, open eye while shown
  for(const n of [".pw-wrap{position:relative",".pw-eye{position:absolute;right:4px",
                   "padding-right:46px","PW_EYE_SLASH","PW_EYE_OPEN","<line x1=",
                   'input.type = shown ? "text" : "password"',
                   'btn.type = "button"',"aria-pressed","aria-label","aria-controls",
                   "MutationObserver","enhancePasswordFields","default hidden"])
    assert((pw+pwCss).includes(n), "show password wiring: "+n);
  // every current password field is covered by the generic enhancer
  for(const id of ["su-password","li-password","admin-pin","support-key"])
    assert(extract.includes('id="'+id+'"') || shell.includes('id="'+id+'"'),
      "password field present: "+id);
  assert(pw.includes('input[type="password"]'), "enhancer targets all password inputs");
  // labels: accessible Show/Hide per field
  const api2 = require(path.join(__dirname,"check-extract.js"));
  assert(api2.passwordToggleLabel(false,"password")==="Show password", "show label");
  assert(api2.passwordToggleLabel(true,"password")==="Hide password", "hide label");
  assert(api2.passwordToggleLabel(false,"admin PIN")==="Show admin PIN", "pin label");
  assert(api2.passwordFieldName({id:"admin-pin"})==="admin PIN", "pin field name");
  assert(api2.passwordFieldName({id:"support-key"})==="API key", "key field name");
  assert(api2.passwordFieldName({id:"li-password"})==="password", "login field name");
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();

// ---- v2.39.0 account form: prefill, dark bio, tidy color row, rename ----
(function accountFormTests(){
  const org = fs.readFileSync(path.join(pub,"css","organized.css"),"utf8");
  // username pre-filled with current name, never blanked for Coder
  assert(extract.includes('value="\'+esc(myName)+\'"'),
    "username input prefilled with myName");
  assert(!extract.includes('myName==="Coder"?"":myName'),
    "Coder username no longer blanked");
  assert(extract.includes('auth&&auth.username'),
    "myName falls back to auth username");
  // tidy form markup
  for(const n of ['class="account-form"','class="account-field"',
                   'class="account-form-grid"','class="account-color-row"',
                   'id="acct-color-dot"','autocomplete="username"'])
    assert(extract.includes(n), "account form markup: "+n);
  // dark bio textarea + aligned grid in CSS, light theme + phone guards
  for(const n of [".account-form{display:grid",
                   ".account-field textarea{min-height:96px",
                   "background:#0a0f1e",
                   ".account-form-grid{display:grid",
                   "grid-template-columns:minmax(0,1fr) 220px",
                   ".account-color-dot{",
                   'html[data-theme="light"] .account-field textarea',
                   "body.layout-phone .account-form-grid{grid-template-columns:1fr}"])
    assert(org.includes(n), "account form css: "+n);
  // save: validates, checks taken, renames everywhere (Codequest works)
  for(const n of ["Username must be 2-30 letters",
                   "That username is already taken",
                   "Checking username...",
                   "auth.username=savedName;saveAuth()",
                   'method:"DELETE"',
                   "err.status===404"])
    assert(extract.includes(n), "account save wiring: "+n);
  assert(shell.includes("v2.49.0"), "footer v2.49.0");
})();
// ---- v2.40.0 runs off root index.html, separate CSS/JS only ----
(function rootIndexTests(){
  const root = fs.readFileSync(path.join(dir, "index.html"), "utf8").replace(/\?v=2\.49/g, "");
  assert(root.includes('id="version-label">v2.49.0<'), "root footer v2.49.0");
  assert(root.includes('id="app"') && root.includes("brand-logo"), "root shell is the app");
  assert(!root.includes('url=public/') && !root.includes('location.replace("public/"'),
    "root shell does not redirect into public/");
  for (const [name, doc] of [["root", root], ["public", shell],
      ["admin", fs.readFileSync(path.join(dir,"adminpanelcodequest/index.html"),"utf8")],
      ["status", fs.readFileSync(path.join(dir,"status/index.html"),"utf8")],
      ["public-admin", fs.readFileSync(path.join(pub,"adminpanelcodequest/index.html"),"utf8")],
      ["public-status", fs.readFileSync(path.join(pub,"status/index.html"),"utf8")]]) {
    assert(!doc.includes("<style"), name+" index.html: no inline <style>");
    assert(!/\sstyle="/.test(doc), name+" index.html: no style= attribute");
    assert(!/<script(?![^>]*\bsrc=)/.test(doc), name+" index.html: no inline script");
    assert(!/\son(click|load|change|input|submit|error)="/.test(doc),
      name+" index.html: no inline event handlers");
  }
  const rootCss = [...root.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m=>m[1]);
  const rootJs = [...root.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
  assert(rootCss.length === cssSrcs.length && rootCss.every(s=>s.startsWith("public/css/")),
    "root CSS all separate public/css files ("+rootCss.length+")");
  assert(rootJs.length === scriptSrcs.length && rootJs.every(s=>s.startsWith("public/js/")),
    "root JS all separate public/js files ("+rootJs.length+")");
  for (const s of [...rootCss, ...rootJs])
    assert(fs.existsSync(path.join(dir, s)), "root linked file exists " + s);
  assert(root.includes('src="public/assets/coding-platform-logo.png"'), "root logo public/assets");
  assert(root.includes('href="manifest.webmanifest"'), "root manifest linked");
  const man = JSON.parse(fs.readFileSync(path.join(dir,"manifest.webmanifest"),"utf8"));
  assert(man.start_url==="./?v=2.49" && man.icons.every(i=>i.src.startsWith("public/assets/")),
    "root manifest start + icons");
  assert(extract.includes("public/assets/") && extract.includes("location.pathname"),
    "LOGO_PNG adapts root vs public shell");
  const { resolvePublicFile } = require(path.join(dir, "server/static.js"));
  assert(resolvePublicFile("/public/css/base.css") !== null, "server maps /public/css into public/");
  assert(resolvePublicFile("/css/base.css") !== null, "server still maps /css into public/");
  assert(resolvePublicFile("/public/../index.js") === null, "traversal via /public blocked");
  const routes = fs.readFileSync(path.join(dir,"server/routes.js"),"utf8");
  assert(routes.includes('path.join(ROOT_DIR, "index.html")'), "server / serves root index.html");
  assert(routes.includes('"/adminpanelcodequest": "/#/adminpanelcodequest"'),
    "admin clean path lands on root hash route");
  assert(fs.readFileSync(path.join(dir,"adminpanelcodequest/index.html"),"utf8")
    .includes('url=../#/adminpanelcodequest'), "admin folder redirects to root admin route");
  assert(api.parseRouteHash("#/adminpanelcodequest").name==="adminpanel",
    "root admin hash route parses");
  assert(css.includes(".bar>div{width:0;"), "xp bar initial width in CSS file, not inline");
})();
// ---- v2.41.0 owner detection: stale names must not hide Codequest ----
(function ownerDetectionTests(){
  const root = fs.readFileSync(path.join(dir, "index.html"), "utf8").replace(/\?v=2\.49/g, "");
  assert(root.includes('id="version-label">v2.49.0<'), "root footer v2.49.0");
  // exact Codequest in any case, from any source, wins over stale names
  for (const n of ["Codequest","codequest","CODEQUEST"," CodeQuest "])
    assert(api.isOwnerUsername(n), "owner any case: "+JSON.stringify(n));
  assert(api.isOwnerUsername(["Coder","codequest"]), "owner in candidate list");
  assert(api.isOwnerUsername(["",null,"CODEQUEST"]), "owner after empties");
  for (const n of ["Codequest1","code-quest","Coder","",null])
    assert(!api.isOwnerUsername(n), "not owner: "+JSON.stringify(n));
  assert(!api.isOwnerUsername(["Coder","codequest1"]), "lookalike list not owner");
  assert(api.canonicalUsername(["Coder","codequest"])==="Codequest",
    "stale Coder cannot hide Codequest");
  assert(api.canonicalUsername(["Coder","CODEQUEST","Someone"])==="Codequest",
    "canonical owner display casing");
  assert(api.canonicalUsername(["","  ","Coder"])==="Coder", "first real name otherwise");
  assert(api.canonicalUsername([])==="" && api.canonicalUsername(null)==="",
    "no name stays empty");
  assert(api.displayLevelFor(["Coder","codequest"],1000)===10000,
    "owner max display at 1,000 real XP");
  assert(api.ownerMaxActive(["Coder","CodeQuest"])===true, "owner max from list");
  assert(api.highestUnlockedWorld(1000,["Coder","codequest"])===100,
    "owner World 100 from list");
  // wiring: every source checked, stale copies repaired, login keeps name
  for (const n of ["function canonicalUsername(candidates)",
                   "auth.username,auth.displayName",
                   "state.authorName]);}",
                   "const localName=canonicalUsername(",
                   "const mergedName=canonicalUsername([cloudUser.username,localName])",
                   "cloudUser.username=mergedName;state.authorName=mergedName",
                   "const prevName=(auth&&",
                   "username:canonicalUsername([username,data.displayName,prevName,state.authorName])",
                   "if(u&&u.displayName)auth.displayName=u.displayName",
                   "cloudUser.username=OWNER_DISPLAY_USERNAME",
                   "auth.username=OWNER_DISPLAY_USERNAME;saveAuth()",
                   "state.authorName=OWNER_DISPLAY_USERNAME",
                   "username:myUsername()",
                   "const myName=myUsername()||\"Coder\"",
                   "const savedName=canonicalUsername([name])",
                   "ma.hidden=!(auth&&isOwnerUsername(myUsername()))",
                   "Owner max"])
    assert(extract.includes(n), "owner detection wiring: "+n);
  assert(!extract.includes("(cloudUser&&cloudUser.username)||auth.username);"),
    "old cloud-first owner check gone");
  assert(!extract.includes("state.authorName=cloudUser.username"),
    "pull no longer overwrites local name with stale cloud name");
})();
// ---- v2.41.0 cache-bust: ?v=2.49 assets, visible version, reload prompt ----
(function cacheBustTests(){
  const rawRoot = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  for (const [name, doc] of [["root", rawRoot], ["public", rawShell]]) {
    const assets = [...doc.matchAll(/(?:href|src)="([^"]+\.(?:css|js|png|svg|webmanifest)[^"]*)"/g)]
      .map(m=>m[1]);
    assert(assets.length >= 90, name+" shell asset urls ("+assets.length+")");
    assert(assets.every(u=>u.endsWith("?v=2.49")),
      name+" every asset url cache-busted ?v=2.49: "+
      assets.filter(u=>!u.endsWith("?v=2.49")).slice(0,3).join(","));
    assert(doc.includes('id="header-version" class="header-version">v2.49.0<'),
      name+" header version visible v2.49.0");
    assert(doc.includes('id="version-label">v2.49.0<'), name+" footer version v2.49.0");
  }
  for (const n of ["function checkForUpdate41()","function showUpdatePrompt41(latest)",
                   "function versionNewer41(a,b)",'cache:"no-store"',
                   "update-check=","Reload now","update-reload","update-later",
                   'location.pathname+"?v=2.49&r="',"shellVersion!==VERSION",
                   "versionNewer41(m[1],VERSION)",
                   'getElementById("header-version")'])
    assert(extract.includes(n), "update prompt wiring: "+n);
  assert(css.includes(".update-banner{") && css.includes(".header-version{"),
    "update banner + header version css");
  assert(api.LOGO_PNG.endsWith("?v=2.49"), "logo url cache-busted");
})();

// ---- v2.44.0 theme decorations: logo topper, garland/lights, every World ----
(function themeDecorTests(){
  const themes = api.SITE_THEMES;
  assert(themes.length === 16, "16 site themes (normal + 4 seasons + 11 holidays)");
  for (const t of themes.slice(1)) {
    assert(Array.isArray(t.lights) && t.lights.length === 5 &&
      t.lights.every(c => /^#[0-9a-f]{6}$/i.test(c)),
      t.id + " has 5 garland light colors");
    assert(typeof t.look === "string" && t.look.length > 30 &&
      /topper sitting on top of the logo/.test(t.look) && /garland/.test(t.look),
      t.id + " picker describes logo topper + garland");
    assert(typeof t.topper === "string" && t.topper.length > 0,
      t.id + " has a logo topper");
    assert(t.icon && t.decor, t.id + " icon + falling decor");
  }
  const xmas = themes.find(t => t.id === "christmas");
  assert(/Christmas lights/.test(xmas.look), "christmas look says Christmas lights");
  assert(xmas.topper === "santahat" && /Santa hat/.test(xmas.look),
    "christmas topper is Santa, like a Santa hat on top of the logo");
  for (const n of ["function renderThemeDecor42(theme)",
                   "function themeDecorHtml42(theme)",
                   '"theme-logo-topper"', '"theme-chip"', '"theme-garland"',
                   '"theme-corner-l"', '"theme-corner-r"',
                   "topper.innerHTML=themeIconSvg(theme.topper||theme.icon,34)",
                   'chip.innerHTML=themeIconSvg(theme.icon,18)',
                   'root.style.setProperty("--theme-icon-url"',
                   'root.style.setProperty("--g"+(i+1),c)',
                   "renderThemeDecor42(theme);return theme;",
                   "look at the topper on top of the logo, garland/lights and cards",
                   "theme-look", "in every World too"])
    assert(extract.includes(n), "theme decor wiring: " + n);
  for (const n of ["#theme-logo-topper{", "#theme-chip{", "#theme-garland{",
                   "#theme-garland .bulb.c0{", "#theme-garland .bulb.c4{",
                   "theme-bulb-twinkle", "theme-garland-sway",
                   "background:var(--theme-icon-url)",
                   "body.world-2 #theme-garland",
                   "body.glitch-mode #theme-logo-topper",
                   "body.layout-phone #theme-corner-l",
                   ".theme-pick .theme-look{"])
    assert(css.includes(n), "theme decor css: " + n);
  const rm = css.slice(css.indexOf("v2.43.0: theme shown clearly"));
  assert(/prefers-reduced-motion:reduce\)\{[^}]*#theme-garland \.bulb/.test(rm) &&
         rm.includes("body.reduce-motion #theme-garland .bulb"),
    "reduce motion stops garland/topper animation, decorations stay");
  const topperCss = css.slice(css.indexOf("#theme-logo-topper{"),
                              css.indexOf("#theme-chip{"));
  assert(topperCss.includes("left:26px") && topperCss.includes("top:-20px") &&
         topperCss.includes("translateX(-50%) rotate(-8deg)") &&
         !topperCss.includes("border-radius:50%") &&
         !css.includes("#theme-logo-badge"),
    "topper centered on logo top edge like a Santa hat, no corner badge");
  assert(css.includes("body.layout-phone #theme-logo-topper{left:21px") &&
         css.includes("body.layout-tablet #theme-logo-topper{left:25px"),
    "topper centered on phone/tablet logo too");
  // theme polish: swag garland, layered snow, hanging ornaments, snow caps
  for (const n of ["Math.sin(i/27*Math.PI*3)", '"theme-garland-footer"',
                   '"theme-hang-l"', '"theme-hang-r"', "decor-d", "--sway"])
    assert(extract.includes(n), "theme polish wiring: " + n);
  for (const n of ["site-decor-fall-sway", ".decor-d0{", ".decor-d2{",
                   "#theme-garland-footer{", "#theme-hang-l{",
                   "theme-hang-sway", "::selection", "scrollbar-color",
                   'html[data-site-theme="christmas"] .card::before',
                   'html[data-site-theme="winter"] .card::before'])
    assert(css.includes(n), "theme polish css: " + n);
  // garland html: bulbs in 5 colors + theme icons, wire on top
  const g = extract.slice(extract.indexOf("function themeDecorHtml42"));
  assert(g.includes("garland-wire") && g.includes("g-item") &&
         g.includes('bulb c'+String.fromCharCode(39)+'+(i%5)'), "garland = wire + 5-color bulbs + icons");
})();

// ---- v2.44.0: custom-drawn SVG theme icons, no emoji ----
(function customSvgIconTests(){
  const themes = api.SITE_THEMES;
  assert(typeof api.themeIconSvg === "function" &&
         typeof api.themeIconDataUri === "function", "svg icon helpers exported");
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  for (const t of themes) {
    assert(api.THEME_SVG[t.icon], t.id + " icon key drawn: " + t.icon);
    assert(api.THEME_SVG[t.topper], t.id + " topper key drawn: " + t.topper);
    assert(Array.isArray(t.decor), t.id + " decor is icon key list");
    for (const d of t.decor)
      assert(api.THEME_SVG[d], t.id + " decor key drawn: " + d);
    assert(!emoji.test(t.icon + t.topper + t.decor.join("")),
      t.id + " no emoji in icon/topper/decor");
    const svg = api.themeIconSvg(t.icon, 30);
    assert(svg.startsWith('<svg class="theme-svg" width="30"') &&
           svg.includes('viewBox="0 0 48 48"') && !emoji.test(svg),
      t.id + " renders custom svg");
    assert(api.themeIconDataUri(t.icon).startsWith('url("data:image/svg+xml,'),
      t.id + " data uri for card icons");
  }
  const keys = Object.keys(api.THEME_SVG);
  assert(keys.length >= 36, "36+ custom drawings, got " + keys.length);
  for (const k of ["santahat","tree","pumpkin","bunny","turkey","shamrock",
                   "blossom","sun","snowman","fireworks","cake","gradcap","code"])
    assert(api.THEME_SVG[k] && api.THEME_SVG[k].length > 60, "drawn: " + k);
  const xmas = themes.find(t => t.id === "christmas");
  assert(xmas.icon === "tree" && xmas.topper === "santahat",
    "christmas = drawn tree + Santa hat topper");
  for (const n of ["themeIconSvg(chars[(i>>2)%chars.length],17)",
                   "themeIconSvg(theme.icon,18)",
                   "themeIconSvg(chars[i%chars.length],size)",
                   "themeIconSvg(t.icon,30)",
                   "--theme-topper-url"])
    assert(extract.includes(n), "svg wiring: " + n);
  for (const n of ["background:var(--theme-topper-url)",
                   ".theme-svg{display:inline-block"])
    assert(css.includes(n), "svg css: " + n);
  const themeJs = extract.slice(extract.indexOf("const THEME_SVG"),
                                extract.indexOf("function siteThemeById"));
  assert(!emoji.test(themeJs), "no emoji anywhere in theme icon definitions");
})();

// ---- v2.45.0: mobile profile name horizontal + garland smaller on phone ----
(function mobileProfileGarlandTests(){
  assert(extract.includes('<span class="profile-name">'),
    "profile name wrapped in .profile-name for nowrap/ellipsis");
  for (const n of [".profile-id{flex:1 1 auto;min-width:0",
                   ".profile-id h1{margin:0;font-size:34px;line-height:1.1;display:flex;align-items:center;gap:8px;flex-wrap:nowrap;white-space:nowrap;min-width:0}",
                   ".profile-name{display:inline-flex;align-items:center;gap:8px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
                   "body.layout-phone .profile-top{flex-wrap:nowrap;align-items:center;gap:12px}",
                   "body.layout-phone .profile-avatar{width:72px;height:72px",
                   "body.layout-phone .profile-id h1{font-size:min(27px,7.5vw)}"])
    assert(css.includes(n), "profile mobile css: " + n);
  assert(!css.includes("min-width:min(260px,100%)"),
    "old 260px min-width that squeezed the name column is gone");
  for (const n of ["v2.45.0: garland smaller on phone",
                   "body.layout-phone #theme-garland{bottom:-9px;height:13px",
                   "body.layout-phone #theme-garland .bulb,",
                   "width:6px;height:9px",
                   "box-shadow:0 0 5px 1px var(--g1)",
                   "body.layout-phone #theme-garland .bulb:nth-of-type(2n)",
                   "body.layout-phone #theme-garland .g-item .theme-svg,",
                   "width:11px;height:11px",
                   "body.layout-phone #theme-garland-footer{height:15px"])
    assert(css.includes(n), "garland phone css: " + n);
  // desktop garland unchanged: full-size bulbs + glow still the base rule
  assert(css.includes("#theme-garland .bulb{flex:none;width:9px;height:13px") &&
         css.includes("#theme-garland .bulb.c0{background:var(--g1);box-shadow:0 0 9px 2px var(--g1)}"),
    "desktop garland size/glow unchanged");
})();

// ---- v2.49.0: anime Santa hat topper + World 3 Anime / World 4 Game ----
(function animeSantaWorldsTests(){
  const hat = api.THEME_SVG.santahat;
  assert(hat.length > 900, "anime Santa hat is a detailed drawing, got " + hat.length);
  for (const n of ['id="santaRed"', "#ff5c7a", "#e11d48", "#9f1239",
                   "#ffd6dd", "#fde047", "#f472b6", "#fff7fb", "#f0a6c0"])
    assert(hat.includes(n), "anime Santa hat detail: " + n);
  assert((hat.match(/<circle/g) || []).length >= 8,
    "fluffy pompom/brim scallop circles");
  assert(hat.includes("M9 38C10 23 17 11 28.5 7.5"),
    "tall cone that flops over like a real Santa hat");
  const xmas = api.SITE_THEMES.find(t => t.id === "christmas");
  assert(/Anime Santa hat topper sitting on top of the logo like a Santa hat \(real floppy hat, fluffy brim and pompom, sparkles\)/.test(xmas.look),
    "picker describes the anime Santa hat");
  for (const n of ['html[data-site-theme="christmas"] #theme-logo-topper{top:-27px',
                   'html[data-site-theme="christmas"] #theme-logo-topper .theme-svg{width:44px;height:44px}',
                   'html[data-site-theme="christmas"] body.layout-phone #theme-logo-topper .theme-svg{width:38px;height:38px}',
                   'html[data-site-theme="christmas"] .home-hero::before{width:58px;height:58px',
                   "santa-sparkle-glow"])
    assert(css.includes(n), "anime Santa css: " + n);
  // World 3 Anime / World 4 Game: theme, name, event, lessons
  assert(api.worldTheme(3) === "Anime" && api.worldTheme(4) === "Game",
    "World 3 Anime, World 4 Game");
  assert(api.worldTheme(2) === "Glitch" && api.worldTheme(13) === "Neon" &&
         api.worldTheme(14) === "Crystal",
    "other worlds keep their cycle themes");
  assert(api.worldName(3) === "World 3 \u00b7 Anime" &&
         api.worldName(4) === "World 4 \u00b7 Game" &&
         api.worldName(1) === "World 1" && api.worldName(2) === "World 2",
    "world names say Anime/Game only for Worlds 3/4");
  assert(api.worldEvent(3).name === "Anime Sprint" &&
         api.worldEvent(3).realm === "Anime" &&
         api.worldEvent(4).name === "Game Sprint" &&
         api.worldEvent(4).realm === "Game",
    "World 3/4 events are Anime/Game");
  const names46 = new Set();
  for (let w = 1; w <= 100; w++) names46.add(api.worldEvent(w).name);
  assert(names46.size === 100, "still 100 unique world events");
  const w3 = api.worldLessons(3), w4 = api.worldLessons(4);
  assert(w3.length === 1100 && w3.every(l => l.world === 3 && l.xp === 3000) &&
         w3.some(l => /^Anime /.test(l.title)) &&
         w3.every(l => /ANIME LESSON/.test(l.teach)),
    "World 3 Anime lessons labelled, 3,000 XP");
  assert(w4.length === 825 && w4.every(l => l.world === 4 && l.xp === 4000) &&
         w4.some(l => /^Game /.test(l.title)) &&
         w4.every(l => /GAME LESSON/.test(l.teach)),
    "World 4 Game lessons labelled, 4,000 XP");
  for (const n of ['"world-anime"', '"world-game"', "ANIME WORLD", "GAME WORLD",
                   "World 3 \\u00b7 Anime", "World 4 \\u00b7 Game",
                   "WORLD '+w+(w===3?' \\u00b7 ANIME'"])
    assert(extract.includes(n), "anime/game wiring: " + n);
  for (const n of ['body[data-world="3"].world-anime{--accent:#f472b6',
                   'body[data-world="3"].world-anime header{',
                   "repeating-linear-gradient(115deg",
                   'body[data-world="3"].world-anime .card',
                   "border-radius:22px",
                   'body[data-world="4"].world-game{--accent:#4ade80',
                   'body[data-world="4"].world-game header{',
                   "linear-gradient(rgba(74,222,128,.09) 1px,transparent 1px) 0 0/24px 24px",
                   'body[data-world="4"].world-game .card',
                   "box-shadow:4px 4px 0 rgba(74,222,128,.30)",
                   "repeating-linear-gradient(90deg,#4ade80 0 10px,#facc15 10px 20px)"])
    assert(css.includes(n), "anime/game css: " + n);
})();

// ---- v2.49.0: cache-bust / fresh-copy guarantees ----
(function () {
  const rootShell47 = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  for (const [name, sh] of [["root", rootShell47], ["public", rawShell]]) {
    assert(sh.includes('id="version-label">v2.49.0<'), name + " shell footer v2.49.0");
    assert(sh.includes('id="header-version" class="header-version">v2.49.0<'),
      name + " shell header v2.49.0");
    assert(sh.includes('http-equiv="Cache-Control" content="no-cache'),
      name + " shell no-cache meta");
    const refs = [...sh.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1])
      .filter(u => /\.(?:js|css|png|svg|webmanifest)(?:\?|$)/.test(u));
    assert(refs.length > 50, name + " shell asset refs found (" + refs.length + ")");
    assert(refs.every(u => u.endsWith("?v=2.49")),
      name + " shell EVERY asset cache-busted ?v=2.49: " +
      refs.filter(u => !u.endsWith("?v=2.49")).join(","));
    assert(!sh.includes("?v=2."+"48") && !sh.includes("v2."+"48.0"),
      name + " shell no stale v2.47 markers");
  }
  assert(extract.includes('const VERSION = "v2.49.0"'), "JS VERSION v2.49.0");
  assert(extract.includes("coding-platform-logo.png?v=2.49"), "logo cache-busted");
  assert(!extract.includes("?v=2."+"48"), "no stale asset version in JS");
  for (const n of ["checkForUpdate41", "showUpdatePrompt41", "Update ready",
                   "Reload now", "setInterval(checkForUpdate41,300000)",
                   "visibilitychange", '?v=2.49&r='])
    assert(extract.includes(n), "update prompt wiring: " + n);
  for (const rel of ["manifest.webmanifest", "public/manifest.webmanifest"]) {
    const man = JSON.parse(fs.readFileSync(path.join(dir, rel), "utf8"));
    assert(man.start_url === "./?v=2.49", rel + " start_url fresh");
    assert(man.icons.every(i => i.src.endsWith("?v=2.49")),
      rel + " icons cache-busted");
  }
  const pkg47 = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  assert(pkg47.version === "2.49.0", "package.json 2.48.0");
  assert(fs.readFileSync(path.join(dir, "server/config.js"), "utf8")
    .includes('"v2.49.0"'), "server VERSION v2.49.0");
})();

// ---- v2.49.0: Bug Castle Break-In 2D game under Projects ----
(function () {
  const game = EXAMPLE_PROJECTS.find(p => p.id === "example-castle-bugs");
  assert(!!game, "castle game example project exists");
  assert(game && game.type === "game" && game.example === true && /example/i.test(game.author),
    "castle game is a labelled example Game project");
  assert(game && /castle/i.test(game.title) && /bug/i.test(game.description),
    "castle game title/description say castle + bugs");
  assert(game && game.code === api.CASTLE_BUGS_CODE && game.code.length > 4000 && game.code.length < 50000,
    "castle game code is the shipped CASTLE_BUGS_CODE, remix-size ok (" + (game && game.code.length) + ")");
  for (const n of ["Bug Castle Break-In", "Stage 1: break the castle gate",
                   "Stage 2: clear the courtyard", "BUG KING", "code bolt",
                   "GATE HP", "BUGS FIXED", "CASTLE SAVED", "GAME OVER", "castleBugsMain"])
    assert(game.code.includes(n), "castle game code has: " + n);
  assert(!game.code.includes("</" + "script"), "castle game code has no script close tag");
  for (const n of ["Featured game: Bug Castle Break-In", "featured-castle-btn",
                   'p.id==="example-castle-bugs"', "Play Bug Castle Break-In"])
    assert(extract.includes(n), "projects featured wiring: " + n);
  assert(css.includes(".featured-game{"), "featured game card css");
  const rootShell48 = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  for (const [name, sh] of [["root", rootShell48], ["public", rawShell]]) {
    assert(sh.includes("castle-bugs.js?v=2.49"), name + " shell loads castle-bugs.js cache-busted");
    assert(sh.indexOf("castle-bugs.js") < sh.indexOf("projects-data.js"),
      name + " shell loads castle-bugs.js before projects-data.js");
    assert(sh.includes('id="version-label">v2.49.0<') &&
           sh.includes('id="header-version" class="header-version">v2.49.0<'),
      name + " shell header/footer v2.49.0");
    const refs = [...sh.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1])
      .filter(u => /\.(?:js|css|png|svg|webmanifest)(?:\?|$)/.test(u));
    assert(refs.every(u => u.endsWith("?v=2.49")),
      name + " shell EVERY asset cache-busted ?v=2.49: " +
      refs.filter(u => !u.endsWith("?v=2.49")).join(","));
    assert(!sh.includes("?v=2." + "47") && !sh.includes("v2." + "47.0"),
      name + " shell no stale v2.47 markers");
  }
  assert(VERSION === "v2.49.0", "exported VERSION v2.49.0");
  assert(!extract.includes("?v=2." + "47"), "no stale asset version in JS");
  assert(api.LOGO_PNG.endsWith("?v=2.49"), "logo url cache-busted v2.48");
  for (const rel of ["manifest.webmanifest", "public/manifest.webmanifest"]) {
    const man = JSON.parse(fs.readFileSync(path.join(dir, rel), "utf8"));
    assert(man.start_url === "./?v=2.49" && man.icons.every(i => i.src.endsWith("?v=2.49")),
      rel + " start_url/icons fresh v2.48");
  }
  assert(JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).version === "2.49.0",
    "package.json 2.48.0");
  assert(fs.readFileSync(path.join(dir, "server/config.js"), "utf8").includes('"v2.49.0"'),
    "server VERSION v2.49.0");

  // Play it headless: stub canvas helpers, hold Space (auto-aim code bolts),
  // walk in a square to dodge, and prove gate -> courtyard -> Bug King -> win.
  const drawn = [], printed = [];
  const ctxStub = { fillStyle: "", strokeStyle: "", lineWidth: 1, font: "",
    textAlign: "left", textBaseline: "alphabetic",
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
    arc() {}, save() {}, restore() {}, translate() {} };
  const keysStub = {}, mouseStub = { x: 240, y: 160, down: false };
  let frameFn = null, clickFn = null;
  const helpers = {
    canvas: {}, ctx: ctxStub, W: 480, H: 320, keys: keysStub, mouse: mouseStub,
    print: (...a) => printed.push(a.join(" ")),
    clear: () => {}, rect: () => {},
    circle: () => {},
    text: (s) => drawn.push(String(s)),
    rand: (a, b) => a,
    loop: (fn) => { frameFn = fn; },
    onClick: (fn) => { clickFn = fn; }
  };
  const names = Object.keys(helpers);
  new Function(names.join(","), game.code).apply(null, names.map(n => helpers[n]));
  assert(typeof frameFn === "function" && typeof clickFn === "function",
    "castle game registers loop + click attack");
  assert(printed.some(m => /break the gate/i.test(m)), "castle game prints how to play");
  const dirs = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
  let sawGate = false, sawCourtyard = false, sawKing = false, won = false;
  keysStub[" "] = true;
  for (let f = 0; f < 30000 && !won; f++) {
    dirs.forEach(d => { keysStub[d] = false; });
    keysStub[dirs[Math.floor(f / 80) % 4]] = true;
    const before = drawn.length;
    frameFn();
    for (let i = before; i < drawn.length; i++) {
      if (/GATE HP/.test(drawn[i])) sawGate = true;
      if (/BUGS FIXED/.test(drawn[i])) sawCourtyard = true;
      if (/BUG KING \d/.test(drawn[i])) sawKing = true;
      if (/CASTLE SAVED/.test(drawn[i])) won = true;
    }
    if (f % 500 === 499) drawn.length = 0;
  }
  assert(sawGate, "castle game stage 1 gate HUD played");
  assert(sawCourtyard, "castle game gate broke into courtyard stage 2");
  assert(sawKing, "castle game reached Bug King stage 3");
  assert(won, "castle game is winnable headless (auto-aim + dodging)");
  assert(printed.some(m => /You win/.test(m)), "castle game prints win + score");
})();

// ---- v2.49.0: owner theme stays until the owner changes it ----
(function () {
  const store = {v:{},getItem(k){return this.v[k]||null;},setItem(k,val){this.v[k]=val;}};
  // local record carries id + timestamp + pending; legacy plain string loads
  api.saveSiteTheme("christmas", store, 1000, true);
  let rec = api.loadSiteThemeRecord(store);
  assert(rec.id === "christmas" && rec.updatedAt === 1000 && rec.pending === true,
    "theme record saves id/updatedAt/pending");
  assert(api.loadSiteTheme(store) === "christmas", "theme load from record");
  store.v[api.SITE_THEME_KEY] = "halloween";
  rec = api.loadSiteThemeRecord(store);
  assert(rec.id === "halloween" && rec.updatedAt === 0 && rec.pending === false,
    "legacy plain-string theme still loads");
  store.v[api.SITE_THEME_KEY] = "bogus";
  assert(api.loadSiteTheme(store) === "normal", "bogus theme normalizes");
  // cloud record decode keeps its timestamp
  const cloud = api.decodeSiteThemeRecord(api.encodeSiteThemeDoc("winter", 5000));
  assert(cloud.id === "winter" && cloud.updatedAt === 5000 && cloud.pending === false,
    "cloud theme record decode");
  assert(api.decodeSiteThemeRecord({fields:{}}) === null, "cloud theme empty -> null");
  // newest owner change wins; a stale cloud copy never reverts a newer local one
  const localNew = {id:"christmas", updatedAt:9000, pending:true};
  assert(api.resolveSiteTheme(localNew, cloud) === localNew,
    "newer local theme beats stale cloud (no revert on reload)");
  const localOld = {id:"halloween", updatedAt:1000, pending:false};
  assert(api.resolveSiteTheme(localOld, cloud) === cloud,
    "newer cloud theme wins for visitors");
  assert(api.resolveSiteTheme(localNew, null) === localNew, "no cloud -> local stays");
  assert(api.resolveSiteTheme(null, cloud) === cloud, "no local -> cloud applies");
  assert(api.resolveSiteTheme(null, null) === null, "neither -> null");
  // no expiry: an ancient-but-newest owner choice still wins years later
  const ancient = {id:"birthday", updatedAt:1577836800000, pending:false}; // 2020
  const olderCloud = {id:"normal", updatedAt:1546300800000, pending:false}; // 2019
  assert(api.resolveSiteTheme(ancient, olderCloud) === ancient,
    "theme never expires by age/season");
  // wiring: arbitration, pending retry, honest copy
  for (const n of ["loadSiteThemeRecord","decodeSiteThemeRecord","resolveSiteTheme",
                   "pushPendingSiteTheme","stays until you change it",
                   "never expires or switches by itself",
                   "retries by itself next time you visit signed in"])
    assert(extract.includes(n), "theme-stays wiring: " + n);
  assert(!/autoTheme|seasonalTheme|themeExpires|themeExpiry/i.test(extract),
    "no auto/seasonal theme override code");
  const rootShell49 = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  for (const [name, sh] of [["root", rootShell49], ["public", rawShell]]) {
    assert(sh.includes('id="version-label">v2.49.0<') &&
           sh.includes('id="header-version" class="header-version">v2.49.0<'),
      name + " shell header/footer v2.49.0");
    const refs = [...sh.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1])
      .filter(u => /\.(?:js|css|png|svg|webmanifest)(?:\?|$)/.test(u));
    assert(refs.every(u => u.endsWith("?v=2.49")),
      name + " shell EVERY asset cache-busted ?v=2.49: " +
      refs.filter(u => !u.endsWith("?v=2.49")).join(","));
    assert(!sh.includes("?v=2." + "48") && !sh.includes("v2." + "48.0"),
      name + " shell no stale v2.48 markers");
  }
  assert(VERSION === "v2.49.0", "exported VERSION v2.49.0");
  assert(api.LOGO_PNG.endsWith("?v=2.49"), "logo url cache-busted v2.49");
  for (const rel of ["manifest.webmanifest", "public/manifest.webmanifest"]) {
    const man = JSON.parse(fs.readFileSync(path.join(dir, rel), "utf8"));
    assert(man.start_url === "./?v=2.49" && man.icons.every(i => i.src.endsWith("?v=2.49")),
      rel + " start_url/icons fresh v2.49");
  }
  assert(JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).version === "2.49.0",
    "package.json 2.49.0");
  assert(fs.readFileSync(path.join(dir, "server/config.js"), "utf8").includes('"v2.49.0"'),
    "server VERSION v2.49.0");
})();
