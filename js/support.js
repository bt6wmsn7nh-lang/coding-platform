"use strict";
const SUPPORT_DISCORD_INVITE="https://discord.gg/VFmaDu8hnv";
function supportDiscordUrl(){return /^https:\/\/discord\.gg\/[A-Za-z0-9-]+$/.test(SUPPORT_DISCORD_INVITE)?SUPPORT_DISCORD_INVITE:"";}
function supportSuggestions(){return ["How do I curve corners?","Explain loops","My code has an error","How do I publish a project?","Forgot my password","How do I get to Level 100?"];}
function validateAiKey(provider,key){
  const k=String(key||"").trim();
  if(!k)return {ok:false,error:"Paste a key first, or keep using the built-in helper with no key."};
  if(k.length<20||/\s/.test(k))return {ok:false,error:"That does not look like an API key (too short or has spaces)."};
  if(provider!=="gemini"&&provider!=="openai")return {ok:false,error:"Pick a provider."};
  return {ok:true,provider:provider,key:k};
}
const SUPPORT_KB=[
 {k:["curve","curved","round corner","rounded","border-radius","circle"],t:"Curved corners are CSS `border-radius`:\n.card { border-radius: 20px; }\nBigger number = rounder. A perfect circle: width and height equal, then `border-radius: 50%`.",nav:null},
 {k:["flexbox","center","centre","side by side","row","layout"],t:"Flexbox lines things up in a row:\n.row { display:flex; gap:12px; justify-content:center; align-items:center; }\n`justify-content` moves across, `align-items` moves up/down.",lesson:"Layout with Flexbox"},
 {k:["variable","let ","const ","var "],t:"A variable is a named box for a value.\nJavaScript: `let coins = 50;` then `coins += 10;`\nPython: `coins = 50` (no let needed).\nUse `const` in JavaScript for values that never change.",lesson:"JavaScript Variables"},
 {k:["loop","repeat","for ","while"],t:"Loops repeat code.\nJavaScript: `for (let i = 1; i <= 5; i++) console.log(i);`\nPython: `for i in range(5):` then indent the repeated line.\nA `while` loop repeats until its condition turns false — make sure something changes, or it loops forever.",lesson:"Decisions & Loops"},
 {k:["function","def "],t:"A function is reusable code with a name.\nJavaScript: `function jump() { y -= 10; }` then call `jump();`\nPython: `def jump():` with the body indented.\nGive it inputs (parameters) and `return` a result to make it flexible.",lesson:"Functions: Reusable Powers"},
 {k:["print","console.log","output","show text"],t:"To show output:\nPython: `print(\"Hello\")`\nJavaScript: `console.log(\"Hello\");`\nOn a webpage, change an element: `document.getElementById(\"msg\").textContent = \"Hello\";`",lesson:"Hello Python"},
 {k:["f-string","fstring","f\""],t:"An f-string puts values inside text in Python:\nname = \"Sam\"\nprint(f\"Hi {name}, you have {coins} coins\")\nThe f before the quote is the magic part.",lesson:"Strings & f-strings"},
 {k:["list","array","inventory"],t:"A list holds many values in order.\nPython: `items = [\"sword\", \"shield\"]` then `items.append(\"bow\")`\nJavaScript: `let items = [\"sword\", \"shield\"]; items.push(\"bow\");`\nFirst item is index 0 in both.",lesson:"Lists: Your Inventory"},
 {k:["dictionary","dict","object","key value"],t:"A dictionary (Python) / object (JavaScript) stores named values:\nPython: `player = {\"name\": \"Sam\", \"hp\": 10}` then `player[\"hp\"]`\nJavaScript: `let player = {name: \"Sam\", hp: 10};` then `player.hp`",lesson:"Dictionaries & Project: Leaderboard"},
 {k:["canvas","draw","rectangle","scene"],t:"Canvas games draw with code:\n`ctx.fillStyle = \"#38bdf8\"; ctx.fillRect(x, y, 40, 40);`\nClear each frame with `ctx.clearRect(0,0,canvas.width,canvas.height)` or fill the background, then draw everything again.",lesson:"Drawing Your First Scene"},
 {k:["game loop","animation","requestanimationframe","fps","frame"],t:"The game loop runs many times a second: update positions, then draw.\n`function loop(){ update(); draw(); requestAnimationFrame(loop); } loop();`\nSmall moves every frame look like smooth motion.",lesson:"The Game Loop"},
 {k:["gravity","jump","falling","platform"],t:"Gravity + jumping:\n`vy += 0.5;` (gravity pulls down) `y += vy;`\nJump only when on the ground: `if (onGround) vy = -12;`\nLand when y reaches the floor: set y to the floor, vy = 0, onGround = true.",lesson:"Gravity & Jumping"},
 {k:["keyboard","keys","wasd","arrow key","controls","move"],t:"Keyboard controls: listen for keydown/keyup, remember which keys are held, and move in the game loop while held.\nThat gives smooth movement instead of one step per press. In 3D lessons WASD moves and arrow keys look around.",lesson:"Keyboard Controls"},
 {k:["chess","castling","en passant","checkmate","pawn"],t:"Chess lessons build a real board step by step: pieces, legal moves, captures, check, and a labelled BOT to play against. Start with the first Chess lesson and build up — castling and en passant come in the later lessons.",nav:"lessons"},
 {k:["3d","camera","three","webgl","first person"],t:"3D Games lessons use a real 3D renderer built into the page: camera, boxes, WASD movement, jumping, coins and labelled BOTs. No downloads needed — open the 3D Games track in Lessons.",nav:"lessons"},
 {k:["syntaxerror","syntax error","unexpected token","unexpected end"],t:"SyntaxError = the code grammar is broken somewhere. Check: every ( has a ), every { has a }, quotes are closed, and commas are in the right places. The line number in the error is where the browser got confused — the real mistake is often just above it.",nav:null},
 {k:["nameerror","not defined","is not defined","referenceerror"],t:"\"Not defined\" means you used a name that does not exist yet. Check the spelling matches exactly (Coins vs coins are different), and that you created the variable before using it.",nav:null},
 {k:["typeerror","cannot read","null","undefined","none type"],t:"TypeError / cannot read properties of null: something you expected to exist is empty. In web code, usually `document.getElementById(\"...\")` found nothing — check the id spelling matches your HTML exactly.",nav:null},
 {k:["indent","indentationerror","expected an indented"],t:"Python cares about indentation: lines inside if/for/def must be indented the same amount (4 spaces). Mixing tabs and spaces causes IndentationError. Select the block and re-indent it evenly.",nav:null},
 {k:["error","bug","broken","not working","doesn't work","doesnt work","stuck","help me"],t:"Let's debug it:\n1. Read the error message — it names the line.\n2. Check spelling, brackets { } ( ), and quotes on that line and the one above.\n3. Run the lesson Solution to see it working, then compare line by line with yours.\nPaste the exact error message here and I can explain it. Still stuck? Ask a human in the CodeQuest Discord.",nav:null},
 {k:["banned","ban ","strike","appeal","inappropriate name","reported","rules"],t:"Our built-in detection blocks inappropriate usernames, bios and project titles/descriptions (including leetspeak tricks), and usernames cannot pretend to be staff or the owner - only the exact username Codequest (gold shield badge) is the owner. Blocked publish attempts add a strike - 3 strikes or serious rule-breaking = banned from hosting. It is not perfect, so if you think it made a mistake, appeal in the CodeQuest Discord support channel. Full rules are in the Terms.",nav:"terms",discord:true},
 {k:["recover","recovery","locked out","lost my account","cant log in","can't log in"],t:"Account recovery: go to #/recover and enter your email, the date you set up the account, your full name and your birthday (name and birthday are private - they are never on your profile). If an account matches that email, a password reset email is sent; for safety it never says whether an account exists. Your account creation date is shown in Account when you are logged in. Still stuck? Support in the CodeQuest Discord can verify those details - never share your password.",nav:"recover",discord:true},
 {k:["password","forgot","reset"],t:"Forgot your password? Tap Log in (top right), enter your email, and use the forgot-password option — Firebase emails you a reset link. Nobody, including us, can see your password.",nav:"account"},
 {k:["log in","login","sign up","signup","account","register"],t:"Tap Log in at the top to sign up or log in. Email is required and must be real - we send a verification link, and only clicking it proves it works. You get your own profile at #/user/your-username; tap your username anywhere to open it. Signing up asks you to agree to the Privacy Policy and Terms. Logging in saves your XP, lessons and files to your account so they follow you to any device.",nav:"account"},
 {k:["save","progress","lost","sync","another device","phone and computer"],t:"Progress always saves in this browser. Log in and it also syncs to your account on the server — log in on another device and your XP, lessons and files merge in (highest XP wins, nothing is lost).",nav:"account"},
 {k:["publish","host","share my project","project link","share"],t:"You need a free account with a verified email to host projects - sign up, click the verification link we email you, then log in. Then publish from ★ Projects, Files, Playground, or any lesson. Your project gets its own link like #/project/your-id — Copy link shares it, and the logo badge bottom-left in the player goes back to the homepage.",nav:"projects"},
 {k:["fullscreen","full screen"],t:"Fullscreen is only on projects: open a project and tap ⛶ Fullscreen in the project player. Esc exits. There is no fullscreen button on the homepage, lessons, Playground or Files. On iPhone Safari Apple blocks true fullscreen for webpages: Share → Add to Home Screen, then open it from your home screen for real fullscreen.",nav:null},
 {k:["files","file manager","vs code","download my code","export","zip"],t:"Files is a VS Code-style workspace: Explorer tree, tabs, line numbers, Ctrl+P quick open, Ctrl+S save. You can create, upload, rename, duplicate, download single files, or export everything as a .zip.",nav:"files"},
 {k:["xp","level 100","level up","how many lessons","glitch"],t:"Each lesson is 80 XP (40 if you peek at the solution first) and each level is 30,000 XP. There are 400 lessons plus 200 Glitch lessons after Level 100. Level 100 needs 2,970,000 XP, so replay finished lessons for practice XP (+80 each) to keep leveling. Every level up shows an animation.",nav:"lessons"},
 {k:["goal","what should i learn","make a site","my path","form"],t:"Use the goal form on the homepage: tell it what you want to create (website, game, Python, chess or 3D), your experience, and your goal. It builds your personal lesson path toward publishing your project.",nav:"home"},
 {k:["status","server down","how many people","users online"],t:"Add /status to the site link (or tap Status in the footer) to see server status, registered users, hosted projects and lesson count — real numbers only.",nav:"status"},
 {k:["discord","human","real person","talk to someone","community","codequest"],t:"For human help, join the CodeQuest Discord — the Coding Platform community. Post your question (and your code + error message) in the help channel for your track.",nav:null,discord:true},
 {k:["privacy","terms","policy","data","tracking","ads"],t:"Plain language: no ads, no tracking, nothing sold. Progress saves in your browser, and to your account if you log in. Published projects are public. Full details: Privacy Policy and Terms links in the footer.",nav:"privacy"},
 {k:["free","cost","price","pay","money"],t:"Coding Platform is free for everyone — all 400 lessons, projects, files and accounts. Nothing to pay.",nav:null},
 {k:["hello","hi ","hey","yo "],t:"Hi! I can help with coding questions, explain errors, find lessons, and help with your account or publishing projects. What are you working on?",nav:null},
 {k:["thank","thanks","cool","awesome","great"],t:"Anytime — keep building! If you finish something cool, publish it from ★ Projects and share its link.",nav:"projects"}
];
function supportLessonSearch(question,lessons){
  const stop={the:1,and:1,you:1,can:1,for:1,are:1,all:1,any:1,its:1,was:1,has:1,had:1,not:1,but:1,what:1,how:1,why:1,when:1,where:1,which:1,does:1,with:1,this:1,that:1,have:1,from:1,your:1,about:1,there:1,their:1};
  const words=String(question||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(function(w){return w.length>2&&!stop[w];});
  if(!words.length||!Array.isArray(lessons))return null;
  let best=null,bestScore=0;
  lessons.forEach(function(l){
    const titleWords=String(l.title||"").toLowerCase().split(/[^a-z0-9]+/);
    const teachWords=String(l.teach||"").toLowerCase().split(/[^a-z0-9]+/);
    let score=0;
    words.forEach(function(w){ if(titleWords.indexOf(w)>=0)score+=3; else if(teachWords.indexOf(w)>=0)score+=1; });
    if(score>bestScore){bestScore=score;best=l;}
  });
  return bestScore>=3?best:null;
}
function supportAnswer(question,lessons){
  const q=" "+String(question||"").toLowerCase().trim()+" ";
  if(q.trim().length<2)return {text:"Ask me about code, a lesson, an error message, your account, or publishing a project.",topic:"empty"};
  for(let i=0;i<SUPPORT_KB.length;i++){
    const item=SUPPORT_KB[i];
    for(let j=0;j<item.k.length;j++){
      if(q.indexOf(item.k[j])>=0){
        const out={text:item.t,topic:item.k[0],nav:item.nav||null,discord:!!item.discord};
        if(item.lesson&&Array.isArray(lessons)){
          const found=lessons.filter(function(l){return l.title===item.lesson;})[0];
          if(found){out.lessonId=found.id;out.lessonTitle=found.title;}
        }
        return out;
      }
    }
  }
  const lesson=supportLessonSearch(question,lessons);
  if(lesson)return {text:"That sounds like the lesson \""+lesson.title+"\" ("+lesson.xp+" XP). "+String(lesson.teach||"").slice(0,280),topic:"lesson-search",lessonId:lesson.id,lessonTitle:lesson.title};
  return {text:"I am the built-in helper, so I only know the lessons and site help built into this page — I do not know that one yet. Try asking about a coding topic (loops, flexbox, gravity...), paste an error message, or ask a human in the CodeQuest Discord. You can also add your own free AI key in the gear settings for smarter answers.",topic:"fallback",discord:true};
}

function fsManifest(startUrl){
  return {name:"Coding Platform",short_name:"Coding",start_url:startUrl||".",scope:".",
    display:"standalone",display_override:["standalone"],orientation:"any",
    background_color:"#0b1220",theme_color:"#0b1220",
    icons:[{src:"data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%20100%20100%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20role%3D%22img%22%20aria-label%3D%22Coding%20Platform%20logo%22%3E%3Crect%20x%3D%224%22%20y%3D%224%22%20width%3D%2292%22%20height%3D%2292%22%20rx%3D%2222%22%20fill%3D%22%230b1220%22%20stroke%3D%22%2324365c%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M37%2029%20L20%2050%20L37%2071%22%20fill%3D%22none%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%2210%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3Cpath%20d%3D%22M57%2025%20L43%2075%22%20fill%3D%22none%22%20stroke%3D%22%23facc15%22%20stroke-width%3D%2210%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M63%2029%20L80%2050%20L63%2071%22%20fill%3D%22none%22%20stroke%3D%22%2334d399%22%20stroke-width%3D%2210%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E",sizes:"512x512",type:"image/svg+xml",purpose:"any"}]};
}
