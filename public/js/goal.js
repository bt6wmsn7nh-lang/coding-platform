"use strict";
const GOAL_TYPES=[
 {id:"website",name:"A website",track:"web",build:"your website"},
 {id:"game",name:"A 2D game",track:"game",build:"your game"},
 {id:"python",name:"A Python tool / app",track:"python",build:"your Python tool"},
 {id:"chess",name:"A chess game",track:"chess",build:"your chess game"},
 {id:"3d",name:"A 3D game",track:"3d",build:"your 3D game"}];
const GOAL_PURPOSES=["Portfolio about me","Fan page","Game site","Shop / showcase","Blog / news","Club / team page","Just for fun"];
function validateGoal(g){
  g=g||{};
  const type=GOAL_TYPES.some(function(t){return t.id===g.type;})?g.type:"website";
  const exp=["beginner","some","advanced"].indexOf(g.experience)>=0?g.experience:"beginner";
  return {ok:true,goal:{type:type,purpose:String(g.purpose||"Just for fun").slice(0,60),
    experience:exp,text:String(g.text||"").trim().slice(0,200),
    features:Array.isArray(g.features)?g.features.slice(0,8).map(String):[]}};
}
function buildGoalPath(goal,lessons){
  const g=validateGoal(goal).goal, all=lessons||LESSONS;
  const meta=GOAL_TYPES.find(function(t){return t.id===g.type;})||GOAL_TYPES[0];
  const words=(g.text+" "+g.purpose+" "+g.features.join(" ")).toLowerCase()
    .split(/[^a-z0-9]+/).filter(function(w){return w.length>3;});
  const startAt=g.experience==="advanced"?24:(g.experience==="some"?8:0);
  const main=all.filter(function(l){return l.track===meta.track;});
  const supportTrack=meta.track==="web"?"game":"web";
  const support=all.filter(function(l){return l.track===supportTrack;});
  function score(l,i){
    let sc=i; const hay=(l.title+" "+l.teach).toLowerCase();
    words.forEach(function(w){if(hay.indexOf(w)>=0)sc-=18;});
    if(/project|profile|page|site|leaderboard|coin|game/i.test(l.title))sc-=10;
    return sc;
  }
  const pickedMain=main.map(function(l,i){return {l:l,i:i,sc:score(l,i)};})
    .filter(function(x){return x.i>=startAt||x.i<4;})
    .sort(function(a,b){return a.sc-b.sc||a.i-b.i;}).slice(0,18)
    .sort(function(a,b){return a.i-b.i;}).map(function(x){return x.l;});
  const pickedSupport=support.slice(0,4);
  const path=[];
  pickedMain.forEach(function(l,i){
    path.push({lessonId:l.id,title:l.title,track:l.track,xp:1000,
      why:i===0?"Start here: the first building block for "+meta.build
        :(i===pickedMain.length-1?"Final build lesson before you publish "+meta.build
        :"Step "+(i+1)+" toward "+meta.build)});
    if(i===3)pickedSupport.forEach(function(sl){
      path.push({lessonId:sl.id,title:sl.title,track:sl.track,xp:1000,
        why:"Support skill that makes "+meta.build+" better"});});
  });
  path.push({lessonId:null,title:"Publish "+meta.build+" as a project",track:meta.track,xp:0,
    why:"Host it so everyone can open it - account + verified email needed",publish:true});
  return {goal:g,build:meta.build,steps:path,totalXp:path.reduce(function(a,x){return a+x.xp;},0)};
}
function goalPathProgress(path,done){
  const steps=(path&&path.steps||[]).filter(function(x){return x.lessonId;});
  const finished=steps.filter(function(x){return done&&done[x.lessonId];}).length;
  const next=steps.find(function(x){return !(done&&done[x.lessonId]);})||null;
  return {done:finished,total:steps.length,next:next,
    percent:steps.length?Math.round(finished/steps.length*100):0};
}
/* ---- v2.17.0 Glitch lessons: 200 advanced generated variants ---- */
