"use strict";
/* Coding Platform app/world-header.js - classic script, shared scope, load order matters (see public/index.html) */
  function currentWorld(){return normalizeWorld(state.world,state.xp);}
  let worldTransforming=false;
  function playWorldTransform(done){
    if(worldTransforming)return;
    worldTransforming=true;
    const overlay=document.getElementById("world-transform");
    const reduced=(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      ||(typeof loadSettings==="function"&&loadSettings().reduceMotion);
    if(document.body&&document.body.classList)document.body.classList.add("world-transforming");
    if(overlay)overlay.hidden=false;
    playUiSound("levelup");
    setTimeout(function(){
      state.world=2;state.world2Seen=true;save();
      if(document.body&&document.body.classList)document.body.classList.remove("world-transforming");
      if(overlay)overlay.hidden=true;
      worldTransforming=false;
      showHome();
      if(done)done();
    },reduced?350:2400);
  }
  function maybeTransformWorld(){
    if(worldUnlocked(state.xp)&&!state.world2Seen&&!worldTransforming)playWorldTransform();
  }
  function setWorld(world){
    if(!worldUnlocked(state.xp))return;
    state.world=normalizeWorld(world,state.xp);save();
    pushHash("#/world/"+state.world);
    showHome();window.scrollTo(0,0);
  }
  function renderHeader(){
    document.getElementById("xp-label").textContent=state.xp.toLocaleString()+" / 30,000 XP";
    document.getElementById("level-label").textContent="Level "+levelForXp(state.xp)
      +(worldUnlocked(state.xp)?" \u00b7 "+worldName(currentWorld()):"");
    const into=xpIntoLevel(state.xp);
    document.getElementById("xp-bar").style.width=(into/XP_PER_LEVEL*100)+"%";
    if(document.body&&document.body.classList){
      document.body.classList.toggle("glitch-mode",currentWorld()===2);
      document.body.classList.toggle("world-2",currentWorld()===2);}
    const ws=document.getElementById("world-switcher");
    if(ws){ws.hidden=!worldUnlocked(state.xp);
      (ws.querySelectorAll?ws.querySelectorAll("[data-world]"):[]).forEach(function(b){
        const on=Number(b.getAttribute("data-world"))===currentWorld();
        b.classList.toggle("world-active",on);b.setAttribute("aria-pressed",on?"true":"false");});}
    document.getElementById("xp-bar-wrap").setAttribute("aria-valuenow",into);
    document.getElementById("version-label").textContent=VERSION;
    syncFsButtons();
  }
  function setActiveNav(name){
    ["home","lessons","projects","files","playground","cheats","account"].forEach(function(n){
      const el=document.getElementById("nav-"+n);
      if(el&&el.classList)el.classList.toggle("nav-active",n===name);
      const bn=document.getElementById("bn-"+n);
      if(bn&&bn.classList){bn.classList.toggle("nav-active",n===name);bn.setAttribute("aria-current",n===name?"page":"false");}
    });
  }
