"use strict";
/* Coding Platform worlds.js - generated lessons per world (v2.33.0).
   Math (honest): a level is 30,000 XP. World N lessons pay 1,000*N XP
   (peek at solution first = half, replay/practice = 0 XP).
   A new world unlocks every 100 levels: World 2 at Level 100,
   World 3 at Level 200, and so on. Each world holds about 10% more
   lessons than the exact number needed to cross its 100 levels, so
   nobody has to replay lessons to keep leveling:
     World 1: 3,300 lessons x 1,000 XP (400 core + 2,900 generated)
     World 2: 1,650 lessons x 2,000 XP
     World 3: 1,100 lessons x 3,000 XP
     World 4:   825 lessons x 4,000 XP  (formula below for later worlds)
   Generated lessons are labelled generated variants, not hand-written.
   Future worlds stay secret: nothing lists a world before it unlocks. */
const WORLD_THEMES=["Quest","Glitch","Neon","Crystal","Void","Solar","Frost","Ember","Storm","Astral"];
function worldTheme(world){world=Math.max(1,Math.floor(Number(world))||1);
  if(world===3)return "Anime"; /* v2.46.0: World 3 is the anime world */
  if(world===4)return "Game"; /* v2.46.0: World 4 is the game world */
  return WORLD_THEMES[(world-1)%WORLD_THEMES.length];}
function xpForWorld(world){return 1000*Math.max(1,Math.floor(world)||1);}
function worldUnlockLevel(world){return world<=1?1:(world-1)*100;}
const MAX_LEVEL=10000;
const MAX_WORLD=100; /* World 100 unlocks at Level 9,900; Level 10,000 is the cap */
function ownerMaxActive(username){
  if(username!==undefined&&username!==null&&username!=="")
    return typeof isOwnerUsername==="function"&&isOwnerUsername(username);
  try{ /* current logged-in user (app scope); any exact-Codequest source counts,
       guests (no auth) never do */
    if(typeof auth!=="undefined"&&auth&&auth.uid)
      return typeof isOwnerUsername==="function"
        &&isOwnerUsername([(typeof cloudUser!=="undefined"&&cloudUser&&cloudUser.username),
          auth.username,auth.displayName,
          (typeof state!=="undefined"&&state&&state.authorName)]);
  }catch(e){}
  return false;
}
function displayLevelFor(username,xp){
  if(ownerMaxActive(username))return MAX_LEVEL;
  const lvl=(typeof levelForXp==="function")?levelForXp(xp)
    :Math.floor(Math.max(0,xp||0)/30000)+1;
  return Math.min(MAX_LEVEL,lvl);
}
function highestUnlockedWorld(xp,username){
  if(ownerMaxActive(username))return MAX_WORLD;
  const lvl=(typeof levelForXp==="function")?levelForXp(xp)
    :Math.floor(Math.max(0,xp||0)/30000)+1;
  return Math.min(MAX_WORLD,Math.floor(Math.min(MAX_LEVEL,lvl)/100)+1);
}
function normalizeWorldFor(username,world,xp){
  const w=Math.floor(Number(world))||1;
  return Math.min(Math.max(1,w),highestUnlockedWorld(xp,username));
}
function worldLessonCount(world){
  world=Math.max(1,Math.floor(world)||1);
  return Math.ceil(3300/world/5)*5;
}
function worldXpTotal(world){return worldLessonCount(world)*xpForWorld(world);}
const _worldCache={};
function worldLessons(world){
  world=Math.max(1,Math.floor(world)||1);
  if(_worldCache[world])return _worldCache[world];
  const total=worldLessonCount(world),perTrack=total/5,out=[];
  Object.keys(GLITCH_TOPICS).forEach(function(track){
    const topics=GLITCH_TOPICS[track];
    const core=(world===1)?LESSONS.filter(function(l){return l.track===track;}):[];
    core.forEach(function(l){l.world=1;out.push(l);});
    for(let i=core.length;i<perTrack;i++){
      const cycle=Math.floor(i/topics.length),topic=topics[i%topics.length];
      const title=topic+(cycle?" "+(cycle+1):"");
      out.push(makeWorldLesson(track,title,i,world));
    }
  });
  _worldCache[world]=out;
  return out;
}
function makeWorldLesson(track,title,i,world){
  const lesson=makeGlitchLesson(track,title,i,world);
  return lesson;
}
function findWorldLesson(id){
  const m=/^w(\d+)-([a-z0-9]+)-(\d+)$/.exec(String(id||""));
  if(m)return worldLessons(Number(m[1])).find(function(l){return l.id===id;})||null;
  const g=/^glitch-([a-z0-9]+)-(\d+)$/.exec(String(id||""));
  if(g)return worldLessons(2).find(function(l){return l.id===id;})||null;
  return LESSONS.find(function(l){return l.id===id;})||null;
}

/* ---- per-world events (v2.33.0): 10 realms x 10 event types = 100
   unique generated events, one per world. Only the current world's
   event is ever shown; future worlds/events stay secret. Completing
   the challenge pays a one-time bonus of 1,000 x world XP. Goals
   scale down in later worlds (fewer, higher-XP lessons) so every
   event is actually finishable inside its world. ---- */
const WORLD_EVENT_REALMS=["Quest","Glitch","Neon","Crystal","Void","Solar","Frost","Ember","Storm","Astral"];
const WORLD_EVENT_TYPES=[
 {name:"Sprint",metric:"total",goal:10,challenge:"Finish {goal} new lessons in this world."},
 {name:"Marathon",metric:"total",goal:25,challenge:"Finish {goal} new lessons in this world."},
 {name:"Explorer",metric:"eachTrack",goal:2,challenge:"Finish {goal} lessons in every track (Websites, Python, Game Dev, Chess, 3D Games)."},
 {name:"No-Peek Run",metric:"noPeek",goal:8,challenge:"Finish {goal} lessons without peeking at the solution first (hints are fine)."},
 {name:"Track Master",metric:"singleTrack",goal:12,challenge:"Finish {goal} lessons in any one track."},
 {name:"Grand Tour",metric:"eachTrack",goal:4,challenge:"Finish {goal} lessons in every track (Websites, Python, Game Dev, Chess, 3D Games)."},
 {name:"Pure Coder",metric:"noPeek",goal:15,challenge:"Finish {goal} lessons without peeking at the solution first (hints are fine)."},
 {name:"Endurance",metric:"total",goal:40,challenge:"Finish {goal} new lessons in this world."},
 {name:"Specialist",metric:"singleTrack",goal:20,challenge:"Finish {goal} lessons in any one track."},
 {name:"Legend",metric:"total",goal:60,challenge:"Finish {goal} new lessons in this world."}];
function worldEvent(world){
  world=Math.min(MAX_WORLD,Math.max(1,Math.floor(Number(world))||1));
  const realm=(world===3?"Anime":world===4?"Game":WORLD_EVENT_REALMS[(world-1)%10]);
  const type=WORLD_EVENT_TYPES[Math.floor((world-1)/10)%10];
  const count=worldLessonCount(world),perTrack=count/5;
  let goal=type.goal;
  if(type.metric==="eachTrack")goal=Math.min(goal,perTrack);
  else if(type.metric==="singleTrack")goal=Math.min(goal,perTrack);
  else goal=Math.min(goal,Math.max(5,Math.floor(count/2)));
  return {world:world,name:realm+" "+type.name,realm:realm,type:type.name,theme:realm,
    metric:type.metric,goal:goal,bonusXp:1000*world,generated:true,
    challenge:type.challenge.replace("{goal}",String(goal))};
}
/* entries: [{track,peeked}] for lessons finished in this world */
function worldEventProgress(event,entries){
  entries=Array.isArray(entries)?entries:[];
  const byTrack={};let noPeek=0;
  entries.forEach(function(e){if(!e)return;
    byTrack[e.track]=(byTrack[e.track]||0)+1;if(!e.peeked)noPeek++;});
  const tracks=["web","python","game","chess","3d"];
  let done=0,goal=event.goal;
  if(event.metric==="eachTrack"){
    done=tracks.reduce(function(a,t){return a+Math.min(byTrack[t]||0,goal);},0);
    goal=goal*tracks.length;
  }else if(event.metric==="singleTrack"){
    done=Math.max.apply(null,[0].concat(tracks.map(function(t){return byTrack[t]||0;})));
  }else if(event.metric==="noPeek"){done=noPeek;}
  else{done=entries.length;}
  done=Math.min(done,goal);
  return {done:done,goal:goal,complete:done>=goal};
}
