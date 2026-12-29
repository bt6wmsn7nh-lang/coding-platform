"use strict";
/* Coding Platform app/boot.js - classic script, shared scope, load order matters (see public/index.html) */
if(typeof document!=="undefined"&&app){
  if(typeof initEffects==="function")initEffects();
  initMenu();
  (document.querySelectorAll?document.querySelectorAll("[data-world]"):[]).forEach(function(b){
    b.addEventListener("click",function(){setWorld(Number(b.getAttribute("data-world")));});});
  (document.querySelectorAll?document.querySelectorAll("[data-world]"):[]).forEach(function(b){
    b.addEventListener("click",function(){setWorld(Number(b.getAttribute("data-world")));});});
  const luClose=document.getElementById("levelup-close");
  if(luClose)luClose.addEventListener("click",hideLevelUp);
  const luOverlay=document.getElementById("levelup-overlay");
  if(luOverlay)luOverlay.addEventListener("click",function(e){if(e.target===luOverlay)hideLevelUp();});
  initSupport();
  document.getElementById("brand-home").addEventListener("click",function(){goNav("lessons");});
  document.getElementById("nav-lessons").addEventListener("click",function(){goNav("lessons");});
  document.getElementById("nav-projects").addEventListener("click",function(){goNav("projects");});
  document.getElementById("nav-files").addEventListener("click",function(){goNav("files");});
  document.getElementById("nav-playground").addEventListener("click",function(){goNav("playground");});
  document.getElementById("nav-cheats").addEventListener("click",function(){goNav("cheats");});
  document.getElementById("nav-account").addEventListener("click",function(){openMyProfileOrAccount();});
  ["lessons","projects","playground","files","account"].forEach(function(n){
    const bn=document.getElementById("bn-"+n);
    if(bn)bn.addEventListener("click",function(){
      if(n==="account")openMyProfileOrAccount();else goNav(n);
      window.scrollTo(0,0);});
  });
  initAuth();
  if(window.addEventListener)window.addEventListener("hashchange",function(){
    if(suppressHashRoute)return;
    if(!routeFromHash())showNotFound();
  });
  if(!routeFromHash())showHome();
  maybeTransformWorld();
  maybeTransformWorld();
}
  /* v2.47.0: if this copy is old (stale cache), prompt a reload.
     Asset URLs carry ?v=2.47 so new JS/CSS never mix with old. */
  function versionNewer41(a,b){
    const pa=String(a||"").replace(/^v/,"").split(".").map(Number);
    const pb=String(b||"").replace(/^v/,"").split(".").map(Number);
    for(let i=0;i<3;i++){if((pa[i]||0)!==(pb[i]||0))return (pa[i]||0)>(pb[i]||0);}
    return false;
  }
  function showUpdatePrompt41(latest){
    if(document.getElementById("update-banner"))return;
    const bar=document.createElement("div");
    bar.id="update-banner";bar.className="update-banner";bar.setAttribute("role","alert");
    bar.innerHTML="<span>Update ready: "+latest+" - reload to get the newest lessons page.</span>"
      +'<button type="button" class="primary" id="update-reload">Reload now</button>'
      +'<button type="button" id="update-later">Later</button>';
    document.body.appendChild(bar);
    document.getElementById("update-reload").addEventListener("click",function(){
      const url=location.pathname+"?v=2.47&r="+Date.now()+location.hash;
      location.replace(url);});
    document.getElementById("update-later").addEventListener("click",function(){bar.remove();});
  }
  function checkForUpdate41(){
    try{
      const label=document.getElementById("version-label");
      const shellVersion=label?label.textContent.trim():"";
      if(shellVersion&&shellVersion!==VERSION){showUpdatePrompt41(VERSION);return;}
      if(!window.fetch||location.protocol==="file:")return;
      fetch(location.pathname+"?update-check="+Date.now(),{cache:"no-store"})
        .then(function(r){return r.ok?r.text():"";})
        .then(function(html){
          const m=/id="version-label">(v[0-9.]+)</.exec(html||"");
          if(m&&versionNewer41(m[1],VERSION))showUpdatePrompt41(m[1]);
        }).catch(function(){});
    }catch(e){}
  }
  if(typeof document!=="undefined"&&app){
    checkForUpdate41();
    /* v2.47.0: a stale tab left open still learns about updates */
    if(window.addEventListener){
      window.addEventListener("focus",checkForUpdate41);
      if(document.addEventListener)document.addEventListener("visibilitychange",function(){
        if(!document.hidden)checkForUpdate41();});
    }
    if(window.setInterval)window.setInterval(checkForUpdate41,300000);
  }
