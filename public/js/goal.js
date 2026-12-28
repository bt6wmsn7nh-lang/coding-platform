"use strict";
/* v2.35.0 required goal/skill form: you fill the form first (what you want
   to make, your experience, topics you already know), then your lesson
   path only contains NEW concepts - lessons you finished, topics you
   marked known, and lessons you skipped as "already know this" never
   appear in the path, and no concept repeats inside one path. */
const GOAL_TYPES=[
 {id:"website",name:"A website",track:"web",build:"your website"},
 {id:"game",name:"A 2D game",track:"game",build:"your game"},
 {id:"python",name:"A Python tool / app",track:"python",build:"your Python tool"},
 {id:"chess",name:"A chess game",track:"chess",build:"your chess game"},
 {id:"3d",name:"A 3D game",track:"3d",build:"your 3D game"}];
const GOAL_PURPOSES=["Portfolio about me","Fan page","Game site","Shop / showcase","Blog / news","Club / team page","Just for fun"];
/* Topics a learner can tick as "I already know this". match = words looked
   for in the lesson title (lowercase), so core + generated lessons in any
   world are recognised. */
const GOAL_KNOWN_TOPICS=[
 {id:"html-basics",track:"web",label:"HTML basics (headings, text, images)",match:["first webpage","semantic html","images, alt"]},
 {id:"links-buttons",track:"web",label:"Links, lists & buttons",match:["links, lists"]},
 {id:"css-style",track:"web",label:"CSS colors & styling",match:["css color","css box model","css selectors","pseudo-classes"]},
 {id:"css-layout",track:"web",label:"CSS layout (Flexbox / Grid / responsive)",match:["flexbox","css grid","layout with","responsive design","positioning:"]},
 {id:"js-basics",track:"web",label:"JavaScript variables, arrays & objects",match:["javascript variables","arrays in javascript","objects in javascript","array methods","string & number"]},
 {id:"js-events-dom",track:"web",label:"Clicks, events & changing the page (DOM)",match:["clicks & events","dom:","creating & removing","events deep dive","drag, drop"]},
 {id:"js-logic",track:"web",label:"Decisions, loops & functions in JavaScript",match:["decisions & loops","functions: parameters","arrow functions"]},
 {id:"forms-data",track:"web",label:"Forms & saving data (localStorage / JSON)",match:["forms:","form validation","forms in javascript","localstorage","json:"]},
 {id:"py-basics",track:"python",label:"Python basics (print, variables, strings)",match:["hello python","variables & numbers","strings & f-strings","string methods","split and join"]},
 {id:"py-logic",track:"python",label:"Python decisions (if / else, AND / OR)",match:["decisions: if","boolean logic","modulo"]},
 {id:"py-loops",track:"python",label:"Python loops (for / while)",match:["loops: for","nested loops","while loops"]},
 {id:"py-lists",track:"python",label:"Python lists",match:["lists: your","list slicing","growing lists","searching lists","nested lists"]},
 {id:"py-functions",track:"python",label:"Python functions",match:["functions: reusable","functions that return","scope: local"]},
 {id:"py-dicts",track:"python",label:"Python dictionaries",match:["dictionaries & project","counting with dictionaries","safe dictionary","frequency maps"]},
 {id:"py-algorithms",track:"python",label:"Algorithms (sorting, searching, recursion)",match:["sorting basics","selection sort","insertion sort","binary search","recursion","graph basics","dijkstra","merge sort","quick sort"]},
 {id:"game-drawing",track:"game",label:"Drawing scenes & sprites",match:["drawing your first","drawing sprites","sprite animation","characters from variables"]},
 {id:"game-loop",track:"game",label:"Game loop & keyboard / mouse controls",match:["the game loop","keyboard controls","mouse aim"]},
 {id:"game-physics",track:"game",label:"Gravity, jumping & platforms",match:["gravity & jumping","platforms you can","velocity, acceleration","bouncing and restitution","double jump"]},
 {id:"game-enemies",track:"game",label:"Enemies, collisions & boss fights",match:["enemies","enemy","boss fights","circle collision","bullets and projectiles"]},
 {id:"game-score",track:"game",label:"Score, health, pickups & game over",match:["score, timer","health, lives","walls & pickups","collecting power-ups","checkpoints"]},
 {id:"chess-board",track:"chess",label:"Chess board & moving pieces",match:["draw the 8","place the pieces","select & move"]},
 {id:"chess-moves",track:"chess",label:"Legal chess moves & captures",match:["legal moves","turns & captures","castling","en passant"]},
 {id:"chess-tactics",track:"chess",label:"Check, checkmate & tactics",match:["check & checkmate","forks","pins:","skewers","mate patterns","mate puzzles"]},
 {id:"chess-engine",track:"chess",label:"Chess engine thinking (evaluation / minimax)",match:["evaluation function","piece-square","minimax","alpha-beta","negamax"]},
 {id:"3d-scene",track:"3d",label:"3D scenes, boxes & lighting",match:["first 3d scene","boxes, balls","materials, color"]},
 {id:"3d-move",track:"3d",label:"Moving & jumping in 3D",match:["move in 3d","jumping & gravity in 3d","smooth movement","velocity and acceleration"]},
 {id:"3d-camera",track:"3d",label:"3D cameras",match:["camera"]},
 {id:"3d-world",track:"3d",label:"Building 3D worlds (terrain, cities, dungeons)",match:["terrain","buildings and a city","city block","dungeon generation","procedural city","ramps, bridges"]},
 {id:"3d-enemies",track:"3d",label:"3D enemies, coins & collecting",match:["enemies & chasing","enemy ai","coins, score","boss fight","boss arena"]}
];
function knownTopicIds(list){
  const valid={};GOAL_KNOWN_TOPICS.forEach(function(t){valid[t.id]=true;});
  const out=[];
  (Array.isArray(list)?list:[]).forEach(function(id){
    id=String(id||"");if(valid[id]&&out.indexOf(id)<0)out.push(id);});
  return out;
}
function validateGoal(g){
  g=g||{};
  const type=GOAL_TYPES.some(function(t){return t.id===g.type;})?g.type:"website";
  const exp=["beginner","some","advanced"].indexOf(g.experience)>=0?g.experience:"beginner";
  return {ok:true,goal:{type:type,purpose:String(g.purpose||"Just for fun").slice(0,60),
    experience:exp,text:String(g.text||"").trim().slice(0,200),
    features:Array.isArray(g.features)?g.features.slice(0,8).map(String):[],
    knownTopics:knownTopicIds(g.knownTopics),
    knownNone:g.knownNone===true,
    formVersion:Math.max(0,Math.floor(Number(g.formVersion)||0))}};
}
/* The form is REQUIRED before personalised lessons: what to make +
   experience + the known-topics question answered (ticked topics, or
   "I don't know any of these yet"). Old goals from before v2.35 have no
   known-topics answer, so they must fill the form once more. */
function goalFormComplete(g){
  if(!g||typeof g!=="object")return false;
  const v=validateGoal(g).goal;
  return v.formVersion>=2
    &&GOAL_TYPES.some(function(t){return t.id===g.type;})
    &&["beginner","some","advanced"].indexOf(g.experience)>=0
    &&(v.knownTopics.length>0||v.knownNone);
}
function lessonKnownTopicIds(lesson){
  const title=String((lesson&&lesson.title)||"").toLowerCase();
  return GOAL_KNOWN_TOPICS.filter(function(t){
    return t.track===(lesson&&lesson.track)
      &&t.match.some(function(m){return title.indexOf(m)>=0;});
  }).map(function(t){return t.id;});
}
/* One concept key per lesson idea: generated variants ("Topic 2",
   "Topic 3"...) share the base concept, so a path never repeats it. */
function lessonConcept(lesson){
  const base=String((lesson&&lesson.title)||"").toLowerCase()
    .replace(/^(project|capstone|final project|capstone project):\s*/,"")
    .replace(/\s+\d+$/,"").replace(/[^a-z0-9]+/g," ").trim();
  return String((lesson&&lesson.track)||"")+"|"+base;
}
function isLessonLearned(lesson,done,knownTopics,skipped){
  if(!lesson)return true;
  if(done&&done[lesson.id])return true;
  if(skipped&&skipped[lesson.id])return true;
  const known=knownTopicIds(knownTopics);
  if(!known.length)return false;
  return lessonKnownTopicIds(lesson).some(function(id){return known.indexOf(id)>=0;});
}
function filterNewLessons(lessons,done,knownTopics,skipped){
  const seen={},out=[];
  (lessons||[]).forEach(function(l){
    if(isLessonLearned(l,done,knownTopics,skipped))return;
    const c=lessonConcept(l);if(seen[c])return;seen[c]=true;out.push(l);});
  return out;
}
function buildGoalPath(goal,lessons,done,skipped){
  const g=validateGoal(goal).goal, all=lessons||LESSONS;
  const meta=GOAL_TYPES.find(function(t){return t.id===g.type;})||GOAL_TYPES[0];
  const words=(g.text+" "+g.purpose+" "+g.features.join(" ")).toLowerCase()
    .split(/[^a-z0-9]+/).filter(function(w){return w.length>3;});
  const startAt=g.experience==="advanced"?24:(g.experience==="some"?8:0);
  /* ONLY new concepts: finished, known-topic and skipped lessons are
     removed before picking, and each concept can appear once. */
  const fresh=filterNewLessons(all,done,g.knownTopics,skipped);
  const main=fresh.filter(function(l){return l.track===meta.track;});
  const supportTrack=meta.track==="web"?"game":"web";
  const support=fresh.filter(function(l){return l.track===supportTrack;});
  const order={};all.forEach(function(l,i){order[l.id]=i;});
  function score(l){
    let sc=order[l.id]||0; const hay=(l.title+" "+l.teach).toLowerCase();
    words.forEach(function(w){if(hay.indexOf(w)>=0)sc-=18;});
    if(/project|profile|page|site|leaderboard|coin|game/i.test(l.title))sc-=10;
    return sc;
  }
  const mainIndex={};all.filter(function(l){return l.track===meta.track;})
    .forEach(function(l,i){mainIndex[l.id]=i;});
  let pool=main.filter(function(l){const i=mainIndex[l.id]||0;return i>=startAt||i<4;});
  if(pool.length<6)pool=main; /* lots already known: use every new lesson left */
  const pickedMain=pool.map(function(l){return {l:l,sc:score(l)};})
    .sort(function(a,b){return a.sc-b.sc||(order[a.l.id]-order[b.l.id]);}).slice(0,18)
    .sort(function(a,b){return order[a.l.id]-order[b.l.id];}).map(function(x){return x.l;});
  const pickedSupport=support.slice(0,4);
  const path=[];
  pickedMain.forEach(function(l,i){
    path.push({lessonId:l.id,title:l.title,track:l.track,xp:l.xp||1000,
      concept:lessonConcept(l),
      why:i===0?"Start here: a new concept for "+meta.build
        :(i===pickedMain.length-1?"Final build lesson before you publish "+meta.build
        :"New concept "+(i+1)+" toward "+meta.build)});
    if(i===3)pickedSupport.forEach(function(sl){
      path.push({lessonId:sl.id,title:sl.title,track:sl.track,xp:sl.xp||1000,
        concept:lessonConcept(sl),
        why:"Support skill that makes "+meta.build+" better"});});
  });
  path.push({lessonId:null,title:"Publish "+meta.build+" as a project",track:meta.track,xp:0,
    why:"Host it so everyone can open it - account + verified email needed",publish:true});
  return {goal:g,build:meta.build,steps:path,
    newLessons:path.filter(function(x){return x.lessonId;}).length,
    totalXp:path.reduce(function(a,x){return a+x.xp;},0)};
}
function goalPathProgress(path,done){
  const steps=(path&&path.steps||[]).filter(function(x){return x.lessonId;});
  const finished=steps.filter(function(x){return done&&done[x.lessonId];}).length;
  const next=steps.find(function(x){return !(done&&done[x.lessonId]);})||null;
  return {done:finished,total:steps.length,next:next,
    percent:steps.length?Math.round(finished/steps.length*100):0};
}
/* ---- v2.17.0 Glitch lessons: 200 advanced generated variants ---- */
