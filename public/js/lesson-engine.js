"use strict";
const XP_PER_LESSON=1000,XP_PER_LEVEL=30000;
function levelForXp(xp){const l=Math.floor(Math.max(0,xp||0)/XP_PER_LEVEL)+1;return typeof MAX_LEVEL!=="undefined"?Math.min(MAX_LEVEL,l):l;}
function xpIntoLevel(xp){return Math.max(0,xp||0)%XP_PER_LEVEL;}
function levelUpInfo(oldXp,newXp){const a=levelForXp(oldXp),b=levelForXp(newXp);const wa=Math.floor(a/100)+1,wb=Math.floor(b/100)+1;return {leveledUp:b>a,from:a,to:b,glitch:wb>wa,world2:a<100&&b>=100,newWorld:wb>wa?wb:0};}
function checkLesson(lesson,code,output){
  return lesson.checks.map(function(ch){
    var target=ch.kind==="output"?(output||""):code;
    var ok=false;
    try{ok=new RegExp(ch.pattern,"i").test(target);}catch(e){ok=false;}
    return{label:ch.label,kind:ch.kind,ok:ok};
  });
}
/* ---- v2.13.0 chess pieces: inline SVG paths, NO unicode chess glyphs.
   iPhone renders chess glyphs as black emoji no matter the fill color
   (Jeffery screenshot: all pieces black). White = white fill + dark
   stroke; Black = black fill + light stroke. Original simple paths,
   viewBox 0 0 45 45. ---- */
