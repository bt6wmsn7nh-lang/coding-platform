"use strict";
/* Coding Platform app/world-header.js - classic script, shared scope, load order matters (see public/index.html) */
  function currentWorld(){return normalizeWorld(state.world,state.xp);}
  let worldTransforming=false;
  function playWorldTransform(done,world){
    world=Math.max(2,Math.floor(world)||highestUnlockedWorld(state.xp));
    if(worldTransforming)return;
    worldTransforming=true;
    const overlay=document.getElementById("world-transform");
    const reduced=(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      ||(typeof loadSettings==="function"&&loadSettings().reduceMotion);
    if(document.body&&document.body.classList)document.body.classList.add("world-transforming");
    const wt=document.getElementById("wt-title"),ws2=document.getElementById("wt-sub");
    if(wt)wt.textContent="WORLD "+world;
    if(ws2)ws2.textContent=(world===3?"ANIME WORLD \u00b7 ":world===4?"GAME WORLD \u00b7 ":"")+worldLessonCount(world).toLocaleString()+" NEW LESSONS \u00b7 "+xpForWorld(world).toLocaleString()+" XP EACH \u00b7 EVENT: "+worldEvent(world).name.toUpperCase();
    if(overlay){overlay.hidden=false;overlay.setAttribute("aria-label","World "+world+" unlocked");}
    playUiSound("levelup");
    setTimeout(function(){
      state.world=world;if(world===2)state.world2Seen=true;state.worldsSeen=Array.from(new Set([].concat(state.worldsSeen||[1],world)));save();
      if(document.body&&document.body.classList)document.body.classList.remove("world-transforming");
      if(overlay)overlay.hidden=true;
      worldTransforming=false;
      showHome();
      if(done)done();
    },reduced?350:2400);
  }
  function maybeTransformWorld(){
    if(ownerMaxActive())return;
    const top=highestUnlockedWorld(state.xp);
    const seen=state.worldsSeen||(state.world2Seen?[1,2]:[1]);
    if(top>=2&&seen.indexOf(top)<0&&!worldTransforming)playWorldTransform(null,top);
  }
  function setWorld(world){
    if(Number(world)>highestUnlockedWorld(state.xp))return;
    state.world=normalizeWorld(world,state.xp);save();
    pushHash("#/world/"+state.world);
    showHome();window.scrollTo(0,0);
  }
  function renderHeader(){
    document.getElementById("xp-label").textContent=state.xp.toLocaleString()+" / 30,000 XP";
    const ownerMax=ownerMaxActive();
    document.getElementById("level-label").textContent="Level "
      +displayLevelFor(null,state.xp).toLocaleString()+(ownerMax?" MAX":"")
      +(highestUnlockedWorld(state.xp)>=2?" \u00b7 "+worldName(currentWorld()):"");
    const into=xpIntoLevel(state.xp);
    document.getElementById("xp-bar").style.width=(ownerMax?100:into/XP_PER_LEVEL*100)+"%";
    if(document.body&&document.body.classList){
      document.body.classList.toggle("glitch-mode",currentWorld()>=2);
      document.body.classList.toggle("world-2",currentWorld()>=2);
      document.body.classList.toggle("world-anime",currentWorld()===3);
      document.body.classList.toggle("world-game",currentWorld()===4);
      document.body.setAttribute("data-world",String(currentWorld()));}
    const ws=document.getElementById("world-switcher");
    if(ws){const top=highestUnlockedWorld(state.xp);
      ws.hidden=top<2;
      if(top>=2&&ws.getAttribute("data-built")!==String(top)){
        ws.setAttribute("data-built",String(top));
        if(top>12){ /* many worlds: tidy dropdown instead of 100 buttons */
          let opts="";
          for(let w=1;w<=top;w++)opts+='<option value="'+w+'">World '+w+'</option>';
          ws.innerHTML='<label>World <select id="world-select" aria-label="World">'+opts+'</select></label>';
          const sel=document.getElementById("world-select");
          if(sel)sel.addEventListener("change",function(){setWorld(Number(sel.value));});
        }else{
          let btns="";
          for(let w=1;w<=top;w++)btns+='<button type="button" data-world="'+w+'">World '+w+'</button>';
          ws.innerHTML=btns;
          (ws.querySelectorAll?ws.querySelectorAll("[data-world]"):[]).forEach(function(b){
            b.addEventListener("click",function(){setWorld(Number(b.getAttribute("data-world")));});});
        }
      }
      const selNow=document.getElementById("world-select");
      if(selNow)selNow.value=String(currentWorld());
      (ws.querySelectorAll?ws.querySelectorAll("[data-world]"):[]).forEach(function(b){
        const on=Number(b.getAttribute("data-world"))===currentWorld();
        b.classList.toggle("world-active",on);b.setAttribute("aria-pressed",on?"true":"false");});}
    document.getElementById("xp-bar-wrap").setAttribute("aria-valuenow",into);
    document.getElementById("version-label").textContent=VERSION;
    const hv=document.getElementById("header-version");if(hv)hv.textContent=VERSION;
    syncFsButtons();
  }
  function setActiveNav(name){
    if(name==="home"||name==="goal")name="lessons";
    if(document.body&&document.body.setAttribute)
      document.body.setAttribute("data-page",name||"");
    ["lessons","projects","files","playground","cheats","account"].forEach(function(n){
      const el=document.getElementById("nav-"+n);
      if(el&&el.classList){el.classList.toggle("nav-active",n===name);
        el.setAttribute("aria-current",n===name?"page":"false");}
      const bn=document.getElementById("bn-"+n);
      if(bn&&bn.classList){bn.classList.toggle("nav-active",n===name);bn.setAttribute("aria-current",n===name?"page":"false");}
    });
    /* the same current page is marked inside the hamburger menu */
    const menuFor={account:"profile",profile:"profile",settings:"settings",
      members:"members",status:"status",terms:"terms",privacy:"privacy"};
    if(document.querySelectorAll)
      document.querySelectorAll("[data-menu-item]").forEach(function(item){
        const on=item.getAttribute("data-menu-item")===(menuFor[name]||"");
        if(item.classList)item.classList.toggle("menu-active",on);
        item.setAttribute("aria-current",on?"page":"false");
      });
  }
