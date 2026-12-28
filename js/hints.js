"use strict";
function lessonHints(lesson){
  lesson=lesson||{};
  const checks=(lesson.checks||[]).map(function(c){return c.label;});
  const solLines=String(lesson.solution||"").split("\n").filter(function(l){return l.trim();});
  const skeleton=solLines.slice(0,3).join("\n")+(solLines.length>3?"\n... (keep going in this pattern)":"");
  return [
    {title:"Hint 1 - the idea",text:String(lesson.hint||"Re-read the lesson above, then change one thing at a time and Run it.")},
    {title:"Hint 2 - almost the code",text:"Your finished code needs: "+(checks.length?checks.join("; "):"the goal in the lesson")+".\nStart like this:\n"+skeleton}
  ];
}
function solutionExplanation(lesson){
  lesson=lesson||{};
  const teach=String(lesson.teach||"").replace(/\s+/g," ").trim();
  const first=teach.split(/(?<=[.!?])\s/)[0]||teach;
  const checks=(lesson.checks||[]).map(function(c){return c.label;});
  const quiz=lesson.quiz&&lesson.quiz.explain?String(lesson.quiz.explain):"";
  return "Why it works: "+first+(checks.length?" It passes every check ("+checks.join("; ")+") because each part the checks look for is really there and runs.":"")
    +(quiz?" Remember: "+quiz:"")+" Try changing one number or word in it, Run, and see what changes - that is how you learn it.";
}
function xpForLesson(lesson,help,alreadyDone){
  const xp=(lesson&&lesson.xp)||0;
  if(alreadyDone)return 0;
  if(help&&help.solution)return Math.ceil(xp/2);
  return xp;
}
function recordHelp(helpMap,lessonId,kind){
  const out=Object.assign({},helpMap||{});
  const cur=Object.assign({hints:0,solution:false},out[lessonId]||{});
  if(kind==="hint")cur.hints=Math.min(2,(cur.hints||0)+1);
  if(kind==="solution")cur.solution=true;
  out[lessonId]=cur;
  return out;
}
function mergeHelp(a,b){
  const out={};
  [a||{},b||{}].forEach(function(m){Object.keys(m).forEach(function(k){
    const cur=out[k]||{hints:0,solution:false},v=m[k]||{};
    out[k]={hints:Math.max(cur.hints||0,v.hints||0),solution:!!(cur.solution||v.solution)};
  });});
  return out;
}
function isCompactMobile(width){return typeof width==="number"&&width>0&&width<=700;}
