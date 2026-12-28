"use strict";
/* Coding Platform worlds.js - generated lessons per world (v2.28.0).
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
function worldTheme(world){return WORLD_THEMES[(Math.max(1,world)-1)%WORLD_THEMES.length];}
function xpForWorld(world){return 1000*Math.max(1,Math.floor(world)||1);}
function worldUnlockLevel(world){return world<=1?1:(world-1)*100;}
const MAX_LEVEL=1000;
const MAX_WORLD=11; /* World 11 unlocks exactly at Level 1,000 */
function ownerMaxActive(username){
  if(username!==undefined&&username!==null&&username!=="")
    return typeof isOwnerUsername==="function"&&isOwnerUsername(username);
  try{ /* current logged-in user (app scope); guests/authorName do not count */
    if(typeof auth!=="undefined"&&auth&&auth.uid)
      return typeof isOwnerUsername==="function"
        &&isOwnerUsername((typeof cloudUser!=="undefined"&&cloudUser&&cloudUser.username)||auth.username);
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
