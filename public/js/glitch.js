"use strict";
const GLITCH_TOPICS={
 web:["Glitch Router","Reactive State","Canvas Particles","Web Audio Synth","Drag and Drop","Local Storage Vault","Fetch Simulator","CSS Animation Lab","Form Validator Pro","Theme Engine","Modal System","Toast Notifications","Infinite Scroll","Search Filter Engine","Keyboard Shortcuts","SVG Chart Builder","Countdown Timer","Password Strength Meter","Markdown Preview","Quiz Engine","Shopping Cart","Weather Widget","Music Player UI","Photo Gallery","Chat UI","Dashboard Widgets","Calendar Builder","Pomodoro Timer","Typing Speed Test","Color Palette Lab","Responsive Nav Pro","Accessibility Audit","Dark Mode Engine","Scroll Animations","Copy Code Buttons","Tab System","Accordion Pro","Progress Rings","Star Rating","Site Publisher"],
 python:["Glitch Calculator","Text Analyzer","Password Generator","Inventory Engine","Leaderboard Sorter","Quiz Engine","Hangman Logic","Dice Simulator","Budget Tracker","Grade Calculator","Word Counter Pro","Cipher Encoder","Maze Solver","Number Guesser Pro","Shopping List Engine","Recipe Scaler","Temperature Lab","Prime Hunter","Fibonacci Lab","Data Cleaner","CSV Parser","JSON Builder","Regex Finder","File Organizer Logic","Timer Engine","Score Keeper","Card Deck Engine","Battle Simulator","Pet Simulator","Bank Account Class","Library System","Task Manager","Chat Bot Logic","Weather Data Lab","Graph Plotter Logic","Matrix Math","Recursion Lab","Sorting Race","Search Algorithms","API Simulator"],
 game:["Glitch Platformer","Particle Engine","Enemy AI Patrol","Boss Battle","Power-Up System","Level Editor Logic","Tile Map Engine","Physics Bounce Lab","Combo System","Health Bar Pro","Inventory Hotbar","Quest System","Dialogue Engine","Mini Map","Camera Shake","Parallax Layers","Sprite Animation","Collision Solver","Projectile Engine","Wave Spawner","Tower Defense Logic","Racing Physics","Snake Engine Pro","Breakout Pro","Asteroids Engine","Flappy Physics","Dungeon Generator","Loot Drops","Skill Tree","Save System","Achievement Engine","Day Night Cycle","Weather Effects","Sound Trigger Lab","Touch Controls Pro","Gamepad Logic","Score Multiplier","Timer Challenge","Maze Runner","Final Boss Arena"],
 chess:["Glitch Board Engine","Move Generator","Check Detector","Checkmate Finder","Castling Logic","En Passant Lab","Promotion Engine","Clock Timer","Notation Parser","Position Evaluator","Opening Book","Endgame Trainer","Puzzle Generator","Bot Minimax","Alpha Beta Pruning","Move History Pro","Captured Pieces UI","Board Flipper","Highlight Engine","Legal Move Filter","King Safety","Pawn Structure","Knight Tour","Queen Power Lab","Rook Endgames","Bishop Pair","Tactics Trainer","Fork Finder","Pin Detector","Skewer Lab","Discovered Attack","Smothered Mate","Stalemate Lab","Draw Rules","Rating Calculator","Tournament Bracket","Chess Clock Pro","Board Themes","Sound Moves","Grandmaster Final"],
 "3d":["Glitch World Builder","Camera Rig Pro","Terrain Generator","Skybox Lab","Lighting Engine","Shadow Simulator","First Person Controls","Third Person Camera","Jump Physics Pro","Coin Magnet","Enemy Bots 3D","Maze World","City Builder","Racing Track 3D","Portal System","Day Cycle 3D","Fog Effects","Particle Rain","Block Placer","Inventory 3D","Quest Markers","Mini Map 3D","Health System 3D","Boss Arena 3D","Platform Tower","Lava World","Ice Physics","Gravity Zones","Speed Boost Pads","Checkpoint System","Timer Race 3D","Collectathon Pro","Build Mode","Avatar Customizer","Emote System","Chat Bubbles 3D","Leaderboard World","Save World","Multiplayer Lobby Logic","Final Glitch World"]};
function glitchSlug(t){return String(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function glitchCamel(t){const p=String(t).replace(/[^A-Za-z0-9 ]/g," ").split(/\s+/).filter(Boolean);
  return p.length?p[0].toLowerCase()+p.slice(1,4).map(function(x){return x[0].toUpperCase()+x.slice(1);}).join(""):"glitchValue";}
function makeGlitchLesson(track,title,i,world){
  world=Math.max(1,Math.floor(world)||2);
  const slug=glitchSlug(title)+"-w"+world+"-"+(i+1),cam=glitchCamel(title)+world+"x"+(i+1),n=3+(i%7);
  let starter,solution,checks,teach;
  teach=(world===2?"GLITCH LESSON":world===3?"ANIME LESSON":world===4?"GAME LESSON":"WORLD "+world+" LESSON")+" (generated variant): build "+title+". Combine what you learned so far, "
    +"then change one value and run it again. Goal: a working "+title+" you could put in your own project.";
  if(track==="web"){
    starter="<h1>"+title+"</h1>\n<p>Build it here.</p>";
    solution="<style>."+slug+"{font-family:sans-serif;background:#0f172a;color:#e2e8f0;border-radius:18px;padding:18px;border:2px solid #22d3ee}."+slug+" button{border-radius:12px;padding:10px 14px}</style>\n"
      +"<section class=\""+slug+"\"><h1>"+title+"</h1><p id=\""+slug+"-out\">Ready</p><button id=\""+slug+"-btn\">Run "+title+"</button></section>\n"
      +"<scr"+"ipt>let "+cam+"Count=0;document.getElementById(\""+slug+"-btn\").addEventListener(\"click\",function(){"
      +cam+"Count++;document.getElementById(\""+slug+"-out\").textContent=\""+title+" runs: \"+"
      +cam+"Count;});</scr"+"ipt>";
    checks=[{label:"Section class",kind:"code",pattern:slug},
      {label:"Click handler wired",kind:"code",pattern:"addEventListener"},
      {label:"Rounded card",kind:"code",pattern:"border-radius"}];
  }else if(track==="python"){
    starter="# "+title+"\nprint(\"start\")";
    solution="def "+cam+"(values):\n    total = 0\n    for value in values:\n        total = total + value\n    return total\n\n"
      +"scores = ["+n+", "+(n+2)+", "+(n+4)+"]\nresult = "+cam+"(scores)\n"
      +"print(\""+title+" result:\", result)";
    checks=[{label:"Function defined",kind:"code",pattern:"def "+cam},
      {label:"Loop used",kind:"code",pattern:"for .* in"},
      {label:"Prints result",kind:"output",pattern:title+" result:"}];
  }else{
    const extra=track==="chess"?"const board=[\"rnbqkbnr\",\"pppppppp\",\"........\",\"........\",\"........\",\"........\",\"PPPPPPPP\",\"RNBQKBNR\"];\n"
      :(track==="3d"?"const camera={x:0,y:3,z:-8,yaw:0,pitch:0};\n":"const player={x:40,y:40,speed:3,score:0};\n");
    starter="// "+title+"\nprint(\"start\");";
    solution=extra+"let "+cam+"Score=0;\nfunction "+cam+"Step(step){"
      +cam+"Score+="+n+"+step;return "+cam+"Score;}\n"
      +"for(let i=0;i<3;i++){"+cam+"Step(i);}\n"
      +"clear(\"#0f172a\");rect(30,30,180,90,\"#164e63\");"
      +"text(\""+title+"\",40,70,\"#e2e8f0\",18);"
      +"text(\"Score \"+ "+cam+"Score,40,100,\"#facc15\",16);"
      +"print(\""+title+" score\", "+cam+"Score);";
    checks=[{label:"World function",kind:"code",pattern:"function "+cam+"Step"},
      {label:"Loop runs it",kind:"code",pattern:"for\\s*\\("},
      {label:"Draws on canvas",kind:"code",pattern:"rect\\("},
      {label:"Prints score",kind:"code",pattern:"print\\("}];
  }
  return {id:(world===2&&i<40?"glitch-"+track+"-"+(i+1):"w"+world+"-"+track+"-"+(i+1)),track:track,title:(world===2?"Glitch "+track+": ":world===3?"Anime "+track+": ":world===4?"Game "+track+": ":"")+title,xp:1000*world,glitch:world===2,world:world,generated:true,
    teach:teach,starter:starter,solution:solution,
    hint:"Build "+title+" in small pieces: structure first, then the function/handler, then Run and check.",
    quiz:{q:"What is the best way to learn this lesson?",
      options:["Copy and never run it","Change one value, run, and see what changes","Skip the checks","Delete the code"],
      answer:1,explain:"Changing one thing and running it shows you what that part does."},
    checks:checks};
}
const GLITCH_LESSONS=[];
Object.keys(GLITCH_TOPICS).forEach(function(track){
  GLITCH_TOPICS[track].forEach(function(title,i){GLITCH_LESSONS.push(makeGlitchLesson(track,title,i,2));});
});
function glitchUnlocked(xp){return levelForXp(xp)>=100;}
function worldUnlocked(xp){return glitchUnlocked(xp);}
function normalizeWorld(world,xp){
  const max=(typeof highestUnlockedWorld==="function")?highestUnlockedWorld(xp):1;
  const w=Math.floor(Number(world))||1;
  return Math.min(Math.max(1,w),max);
}
function worldName(world){world=Math.max(1,Math.floor(Number(world))||1);
  return "World "+world+(world===3?" \u00b7 Anime":world===4?" \u00b7 Game":"");}
function findAnyLesson(id){
  if(typeof findWorldLesson==="function")return findWorldLesson(id);
  return LESSONS.find(function(l){return l.id===id;})
    ||GLITCH_LESSONS.find(function(l){return l.id===id;})||null;
}

/* ================= Python subset interpreter ================= */
